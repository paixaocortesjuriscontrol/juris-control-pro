// Teste geral do sistema (Administração): só leitura. Devolve os fatos conferidos;
// a classificação em ok/falhou/não conferido fica em src/lib/testeGeral.ts.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const BUCKET = "documentos_processos";
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

function caminhoDoDocumento(url: string | null | undefined): string | null {
  const m = (url || "").match(/\/object\/(?:sign|public)\/documentos_processos\/([^?]+)/);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return m[1]; }
}

async function statusDe(url: string, init?: RequestInit): Promise<number | null> {
  try {
    const r = await fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
    await r.body?.cancel();
    return r.status;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Não autorizado" }, 401);
    const { data: quem, error: erroQuem } = await admin.auth.getUser(authHeader.replace("Bearer ", ""));
    if (erroQuem || !quem?.user) return json({ error: "Não autorizado" }, 401);
    const { data: ehAdmin } = await admin
      .from("user_roles").select("id").eq("user_id", quem.user.id).eq("role", "admin").limit(1).maybeSingle();
    if (!ehAdmin) return json({ error: "Apenas administradores podem rodar o teste geral" }, 403);

    // Links são gerados com o login de quem testa, para exercitar as mesmas regras de acesso da tela.
    const comoUsuario = createClient(url, anon, {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const [docProcesso, docTarefa, anexoJudit] = await Promise.all([
      admin.from("documentos").select("url").is("tarefa_id", null).not("processo_id", "is", null)
        .like("url", `%/${BUCKET}/%`).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      admin.from("documentos").select("url").not("tarefa_id", "is", null)
        .like("url", `%/${BUCKET}/%`).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      admin.from("judit_anexos").select("storage_path").not("storage_path", "is", null)
        .order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);

    const amostras: Array<{ rotulo: string; caminho: string | null }> = [
      { rotulo: "Documento de processo", caminho: caminhoDoDocumento(docProcesso.data?.url) },
      { rotulo: "Anexo de tarefa", caminho: caminhoDoDocumento(docTarefa.data?.url) },
      { rotulo: "Anexo da Judit", caminho: anexoJudit.data?.storage_path ?? null },
    ];

    const documentos = await Promise.all(amostras.map(async (a) => {
      if (!a.caminho) return { rotulo: a.rotulo, abriu: null, motivo: "nenhum arquivo desse tipo encontrado" };
      const { data, error } = await comoUsuario.storage.from(BUCKET).createSignedUrl(a.caminho, 120);
      if (error || !data?.signedUrl) return { rotulo: a.rotulo, abriu: false, motivo: `não foi possível gerar o link (${error?.message ?? "sem resposta"})` };
      const st = await statusDe(data.signedUrl, { headers: { Range: "bytes=0-0" } });
      return { rotulo: a.rotulo, abriu: st === 200 || st === 206, motivo: st === 200 || st === 206 ? null : `o arquivo respondeu ${st ?? "sem resposta"}` };
    }));

    const caminhoPublico = amostras.find((a) => a.caminho)?.caminho ?? null;
    const [statusPublico, statusModelo, cadastro, banco, djen, kurier, dejt] = await Promise.all([
      caminhoPublico
        ? statusDe(`${url}/storage/v1/object/public/${BUCKET}/${caminhoPublico.split("/").map(encodeURIComponent).join("/")}`)
        : Promise.resolve(null),
      statusDe(`${url}/storage/v1/object/public/projuris_planilhas/MODELO_IMPORTACAO_PROCESSO_PADRAO.xlsx`, { headers: { Range: "bytes=0-0" } }),
      fetch(`${url}/auth/v1/settings`, { headers: { apikey: anon }, signal: AbortSignal.timeout(15000) })
        .then((r) => r.ok ? r.json() : null).catch(() => null),
      admin.rpc("teste_geral_sistema_banco"),
      admin.from("execucoes_servidor").select("status, iniciado_em, finalizado_em, created_at, erro")
        .eq("tipo", "djen_paralela_servidor").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      admin.from("execucoes_agendadas").select("status, iniciado_em, finalizado_em, created_at, ultimo_erro")
        .eq("tipo", "djen_kurier").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      admin.from("execucoes_servidor").select("status, iniciado_em, finalizado_em, created_at, erro")
        .eq("tipo", "djet_pautas_servidor").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);

    // deno-lint-ignore no-explicit-any
    const busca = (r: { data: any; error: unknown }, campoErro: string) =>
      r.error || !r.data ? null : {
        status: r.data.status as string,
        quando: (r.data.finalizado_em ?? r.data.iniciado_em ?? r.data.created_at) as string,
        finalizada: !!r.data.finalizado_em,
        erro: (r.data[campoErro] as string | null) ?? null,
      };

    return json({
      conferido_em: new Date().toISOString(),
      documentos,
      status_endereco_publico: statusPublico,
      status_modelo_importacao: statusModelo,
      cadastro_aberto_no_supabase: cadastro ? cadastro.disable_signup === false : null,
      banco: banco.error ? null : banco.data,
      buscas: {
        djen: busca(djen, "erro"),
        kurier: busca(kurier, "ultimo_erro"),
        dejt: busca(dejt, "erro"),
      },
    });
  } catch (e) {
    console.error("[teste-geral-sistema]", e);
    return json({ error: "Não foi possível concluir o teste geral" }, 500);
  }
});
