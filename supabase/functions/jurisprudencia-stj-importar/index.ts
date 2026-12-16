import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import {
  agruparRecursosStj, escolherLoteStj, extrairTextosStjEmFluxo, LoteStj, metadadoStjParaDocumento,
  RecursoStj, STJ_CATALOGO_API, STJ_INICIO_ACERVO,
} from "./catalogo.ts";

const Body = z.object({
  modo: z.enum(["diario", "backfill", "data"]).default("diario"),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  reprocessar: z.boolean().default(false),
}).strict();

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function papelJwt(token: string): string {
  try {
    const parte = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
    return String(JSON.parse(atob(parte)).role || "");
  } catch { return ""; }
}

async function chamadaAutorizada(req: Request, admin: ReturnType<typeof createClient>): Promise<boolean> {
  // verify_jwt = true valida a assinatura na entrada; aqui separamos a rotina pública agendada de um usuário administrador.
  const apikey = req.headers.get("apikey") || "";
  const bearer = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") || "";
  const papel = papelJwt(bearer);
  if (apikey && (papel === "anon" || papel === "service_role")) return true;
  if (!bearer) return false;
  const { data, error } = await admin.auth.getUser(bearer);
  if (error || !data.user) return false;
  const { data: papelAdmin } = await admin.from("user_roles").select("id").eq("user_id", data.user.id).eq("role", "admin").maybeSingle();
  return !!papelAdmin;
}

async function baixar(url: string): Promise<Uint8Array> {
  const resposta = await fetch(url, {
    headers: { Accept: "*/*", "User-Agent": "JurisControl/1.0 (importacao de dados abertos STJ)" },
    signal: AbortSignal.timeout(120_000),
  });
  if (!resposta.ok) throw new Error(`STJ respondeu ${resposta.status} ao baixar o arquivo oficial.`);
  return new Uint8Array(await resposta.arrayBuffer());
}

async function sha256(conteudo: Uint8Array): Promise<string> {
  const bytes = new Uint8Array(conteudo.byteLength);
  bytes.set(conteudo);
  const hash = await crypto.subtle.digest("SHA-256", bytes.buffer);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST para esta rotina." }, 405);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  if (!await chamadaAutorizada(req, admin)) return json({ error: "Chamada não autorizada." }, 401);

  let lote: LoteStj | undefined;
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Os parâmetros da importação são inválidos.", campos: parsed.error.flatten() }, 400);
    if (parsed.data.modo === "data" && !parsed.data.data) return json({ error: "Informe a data que deseja importar." }, 400);
    if (parsed.data.data && parsed.data.data < STJ_INICIO_ACERVO) {
      return json({ error: `O acervo escolhido começa em ${STJ_INICIO_ACERVO}.` }, 400);
    }

    const bruto = await baixar(STJ_CATALOGO_API).catch((e) => { throw new Error(`Falha ao baixar o catálogo: ${e?.message || e}`); });
    const catalogo = JSON.parse(new TextDecoder().decode(bruto));
    const recursos = catalogo?.result?.resources;
    if (!Array.isArray(recursos)) throw new Error("O catálogo oficial do STJ não trouxe a lista de arquivos.");
    const lotes = agruparRecursosStj(recursos as RecursoStj[]).filter((l) => l.data >= STJ_INICIO_ACERVO);
    const { data: importados, error: erroImportados } = await admin.from("jurisprudencia_stj_importacoes")
      .select("data_publicacao,status,fonte_textos_url").gte("data_publicacao", STJ_INICIO_ACERVO);
    if (erroImportados) throw new Error(`Falha ao ler o controle das cargas: ${erroImportados.message}`);
    lote = escolherLoteStj(lotes, parsed.data.modo, importados || [], parsed.data.data);
    if (!lote) return json({ ok: true, sem_trabalho: true, mensagem: "Nenhum arquivo pendente nesta execução." });

    const { data: reivindicado, error: erroReivindicacao } = await admin.rpc("reivindicar_jurisprudencia_stj_lote", { _data: lote.data });
    if (erroReivindicacao) throw new Error(`Falha ao reservar o lote: ${erroReivindicacao.message}`);
    if (!reivindicado) return json({ ok: false, em_andamento: true, data: lote.data, mensagem: "Este dia já está sendo importado." }, 409);

    try {
      const brutoMetadados = await baixar(lote.metadados.url).catch((e) => { throw new Error(`Falha ao baixar metadados: ${e?.message || e}`); });
      const brutoTextos = lote.textos ? await baixar(lote.textos.url).catch((e) => { throw new Error(`Falha ao baixar íntegras: ${e?.message || e}`); }) : undefined;
      const [hashMetadados, hashTextos] = await Promise.all([
        sha256(brutoMetadados), brutoTextos ? sha256(brutoTextos) : Promise.resolve(null),
      ]);
      const metadados = JSON.parse(new TextDecoder().decode(brutoMetadados));
      if (!Array.isArray(metadados)) throw new Error("O arquivo de metadados do STJ não contém uma lista.");

      const agora = new Date().toISOString();
      let ignorados = 0;
      const documentos = metadados.map((m) => {
        if (!m || typeof m !== "object") { ignorados++; return null; }
        const documento = metadadoStjParaDocumento(m as Record<string, unknown>, lote!);
        if (!documento) { ignorados++; return null; }
        return { ...documento, importado_em: agora };
      }).filter(Boolean);

      // Na primeira etapa, conflitos são ignorados para nunca apagar uma íntegra já recuperada.
      for (let i = 0; i < documentos.length; i += 250) {
        const { error } = await admin.from("jurisprudencia_stj_documentos")
          .upsert(documentos.slice(i, i + 250), { onConflict: "seq_documento", ignoreDuplicates: true });
        if (error) throw new Error(`Falha ao gravar os metadados, grupo ${i / 250 + 1}: ${error.message}`);
      }

      const porSeq = new Map(documentos.map((d) => [String(d.seq_documento), d]));
      let textosPendentes: Record<string, unknown>[] = [];
      const gravarTextos = async () => {
        if (!textosPendentes.length) return;
        const grupo = textosPendentes;
        textosPendentes = [];
        const { error } = await admin.from("jurisprudencia_stj_documentos").upsert(grupo, { onConflict: "seq_documento" });
        if (error) throw new Error(`Falha ao gravar um grupo de íntegras: ${error.message}`);
      };
      let totalTextos = 0;
      if (brutoTextos) {
        totalTextos = await extrairTextosStjEmFluxo(brutoTextos, async (seq, texto) => {
          const base = porSeq.get(seq);
          if (!base) return;
          textosPendentes.push({ ...base, inteiro_teor: texto });
          if (textosPendentes.length >= 100) await gravarTextos();
        });
      }
      await gravarTextos();
      const { count: comInteiroTeor, error: erroContagem } = await admin.from("jurisprudencia_stj_documentos")
        .select("seq_documento", { count: "exact", head: true }).eq("data_publicacao", lote.data).not("inteiro_teor", "is", null);
      if (erroContagem) throw new Error(`Falha ao conferir as íntegras gravadas: ${erroContagem.message}`);

      const { error: erroConclusao } = await admin.from("jurisprudencia_stj_importacoes").update({
        status: "concluido", total_metadados: metadados.length, total_textos: totalTextos,
        total_documentos: documentos.length, hash_metadados: hashMetadados, hash_textos: hashTextos,
        fonte_metadados_url: lote.metadados.url, fonte_textos_url: lote.textos?.url || null,
        concluido_em: new Date().toISOString(), ultimo_erro: null,
      }).eq("data_publicacao", lote.data);
      if (erroConclusao) throw new Error(`A carga foi gravada, mas o controle não foi concluído: ${erroConclusao.message}`);

      return json({
        ok: true, data: lote.data, total_metadados: metadados.length,
        total_documentos: documentos.length, total_textos: totalTextos, ignorados,
        sem_inteiro_teor: documentos.length - (comInteiroTeor || 0),
      });
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message : String(erro);
      await admin.from("jurisprudencia_stj_importacoes").update({ status: "erro", ultimo_erro: mensagem.slice(0, 1000) })
        .eq("data_publicacao", lote.data);
      throw erro;
    }
  } catch (erro) {
    console.error("jurisprudencia-stj-importar", lote?.data || "sem lote", erro);
    return json({ error: "Não foi possível concluir a importação do STJ. O lote ficou registrado para nova tentativa.", data: lote?.data }, 502);
  }
});
