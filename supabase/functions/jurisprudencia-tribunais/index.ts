import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { BASES_STF, buscarInteiroTeorStf, FonteTribunalError, pesquisarStf } from "./stf.ts";
import { BASES_STJ, buscarInteiroTeorStj, pesquisarStj } from "./stj.ts";
import { BASES_TRF4, buscarInteiroTeorTrf4, pesquisarTrf4 } from "./trf4.ts";
import { BASES_TRF2, buscarInteiroTeorTrf2, pesquisarTrf2 } from "./trf2.ts";
import { consultaIaTribunal, mesclarDecisaoRecuperada } from "./ia.ts";
import type { DecisaoTribunal, FiltrosTribunal, TribunalCodigo } from "./tipos.ts";

const Body = z.object({
  acao: z.enum(["pesquisar", "inteiro_teor", "listas", "consulta_ia"]),
  tribunal: z.enum(["STF", "STJ", "TRF4", "TRF2"]).default("STF"),
  filtros: z.record(z.unknown()).default({}),
  id: z.string().max(200).optional(),
  pergunta: z.string().max(12_000).optional(),
  anterior: z.string().max(8_000).optional(),
});
const Data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish();
const Filtros = z.object({
  termo: z.string().max(500).optional(),
  expressaoExata: z.string().max(300).optional(),
  qualquerTermo: z.string().max(300).optional(),
  semTermos: z.string().max(300).optional(),
  numeroProcesso: z.string().max(100).optional(),
  relator: z.string().max(150).optional(),
  orgaoJulgador: z.string().max(150).optional(),
  base: z.enum(["acordaos", "decisoes", "sumulas", "informativos"]).default("acordaos"),
  julgamentoInicial: Data,
  julgamentoFinal: Data,
  publicacaoInicial: Data,
  publicacaoFinal: Data,
  ordenacao: z.enum(["relevancia", "data_desc", "data_asc"]).default("relevancia"),
  pagina: z.number().int().min(1).max(10_000).default(1),
  tamanho: z.number().int().min(1).max(50).default(20),
}).strict();

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

function filtrosValidos(valor: unknown) {
  const r = Filtros.safeParse(valor);
  if (!r.success) throw new z.ZodError(r.error.issues);
  return r.data;
}

function temCriterio(f: z.infer<typeof Filtros>): boolean {
  return [f.termo, f.expressaoExata, f.qualquerTermo, f.numeroProcesso, f.relator, f.orgaoJulgador]
    .some((v) => !!v?.trim());
}

function pesquisarTribunal(tribunal: TribunalCodigo, filtros: FiltrosTribunal, admin: SupabaseClient) {
  if (tribunal === "STJ") return pesquisarStj(admin, filtros);
  if (tribunal === "TRF4") return pesquisarTrf4(filtros);
  if (tribunal === "TRF2") return pesquisarTrf2(filtros);
  return pesquisarStf(filtros);
}

function inteiroTeorNaFonte(tribunal: TribunalCodigo, id: string, admin: SupabaseClient, anterior?: DecisaoTribunal) {
  if (tribunal === "STJ") return buscarInteiroTeorStj(admin, id);
  if (tribunal === "TRF4") return buscarInteiroTeorTrf4(id, anterior);
  if (tribunal === "TRF2") return buscarInteiroTeorTrf2(id, anterior);
  return buscarInteiroTeorStf(id);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) return json({ error: "Sua sessão expirou. Entre novamente." }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: authData, error: authError } = await userClient.auth.getUser(auth.slice(7));
    if (authError || !authData.user) return json({ error: "Sua sessão expirou. Entre novamente." }, 401);
    const admin = createClient(url, service);

    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Os dados enviados não são válidos.", campos: parsed.error.flatten() }, 400);
    const body = parsed.data;

    const inteiroTeorComCache = async (id: string, recuperada?: DecisaoTribunal) => {
      if (body.tribunal === "STJ") {
        const r = await buscarInteiroTeorStj(admin, id);
        return { ...r, cache: true };
      }
      const { data: cache } = await admin.from("jurisprudencia_tribunais_cache")
        .select("decisao,inteiro_teor_html,buscado_em").eq("tribunal", body.tribunal).eq("id_externo", id).maybeSingle();
      const cacheDecisao = cache?.decisao as DecisaoTribunal | undefined;
      const decisao = mesclarDecisaoRecuperada(cacheDecisao, recuperada);
      const valido = cache?.buscado_em && Date.now() - new Date(cache.buscado_em).getTime() < 30 * 24 * 60 * 60 * 1000;
      if (valido && cache.inteiro_teor_html) {
        if (recuperada && decisao && JSON.stringify(decisao) !== JSON.stringify(cacheDecisao)) {
          const { error } = await admin.from("jurisprudencia_tribunais_cache").update({ decisao, link_oficial: decisao.link_oficial })
            .eq("tribunal", body.tribunal).eq("id_externo", id);
          if (error) console.error("metadados cache jurisprudencia", error.message);
        }
        return { decisao, html: cache.inteiro_teor_html, cache: true };
      }
      const r = await inteiroTeorNaFonte(body.tribunal, id, admin, decisao);
      const { error } = await admin.from("jurisprudencia_tribunais_cache").upsert({
        tribunal: body.tribunal, id_externo: id, decisao: r.decisao,
        inteiro_teor_html: r.html, link_oficial: r.decisao.link_oficial, buscado_em: new Date().toISOString(),
      }, { onConflict: "tribunal,id_externo" });
      if (error) console.error("cache jurisprudencia", error.message);
      return { ...r, cache: false };
    };

    if (body.acao === "listas") {
      const [{ data: stjPrimeira }, { data: stjUltima }, { data: stjCarga }] = await Promise.all([
        admin.from("jurisprudencia_stj_documentos").select("data_publicacao").order("data_publicacao", { ascending: true }).limit(1).maybeSingle(),
        admin.from("jurisprudencia_stj_documentos").select("data_publicacao").order("data_publicacao", { ascending: false }).limit(1).maybeSingle(),
        admin.from("jurisprudencia_stj_importacoes").select("concluido_em").eq("status", "concluido").order("data_publicacao", { ascending: false }).limit(1).maybeSingle(),
      ]);
      return json({
        tribunais: [{
          codigo: "STF", nome: "Supremo Tribunal Federal", fonte: "https://jurisprudencia.stf.jus.br/",
          bases: Object.entries(BASES_STF).map(([codigo, nome]) => ({ codigo, nome })),
          campos: ["termo", "expressaoExata", "qualquerTermo", "semTermos", "numeroProcesso", "relator", "orgaoJulgador", "datas"],
        }, {
          codigo: "STJ", nome: "Superior Tribunal de Justiça", fonte: "https://dadosabertos.web.stj.jus.br/dataset/integras-de-decisoes-terminativas-e-acordaos-do-diario-da-justica",
          bases: Object.entries(BASES_STJ).map(([codigo, nome]) => ({ codigo, nome })),
          campos: ["termo", "expressaoExata", "qualquerTermo", "semTermos", "numeroProcesso", "relator", "publicacao"],
          cobertura: { inicio: stjPrimeira?.data_publicacao || null, fim: stjUltima?.data_publicacao || null, atualizado_em: stjCarga?.concluido_em || null },
        }, {
          codigo: "TRF4", nome: "Tribunal Regional Federal da 4ª Região", fonte: "https://jurisprudencia.trf4.jus.br/",
          bases: Object.entries(BASES_TRF4).map(([codigo, nome]) => ({ codigo, nome })),
          campos: ["termo", "expressaoExata", "qualquerTermo", "semTermos", "numeroProcesso", "relator", "orgaoJulgador", "datas"],
        }, {
          codigo: "TRF2", nome: "Tribunal Regional Federal da 2ª Região", fonte: "https://eproc.jfes.jus.br/eproc/",
          bases: Object.entries(BASES_TRF2).map(([codigo, nome]) => ({ codigo, nome })),
          campos: ["termo", "expressaoExata", "qualquerTermo", "semTermos", "numeroProcesso", "relator", "orgaoJulgador", "datas"],
        }],
      });
    }

    if (body.acao === "pesquisar") {
      const filtros = filtrosValidos(body.filtros);
      if (!temCriterio(filtros)) return json({ error: "Informe um termo, número de processo, relator ou órgão julgador." }, 400);
      const resultado = await pesquisarTribunal(body.tribunal, filtros, admin);
      if (resultado.decisoes.length && body.tribunal !== "STJ") {
        const { error } = await admin.from("jurisprudencia_tribunais_cache").upsert(resultado.decisoes.map((d) => ({
          tribunal: body.tribunal, id_externo: d.id, decisao: d, link_oficial: d.link_oficial,
        })), { onConflict: "tribunal,id_externo" });
        if (error) console.error("metadados jurisprudencia", error.message);
      }
      return json(resultado);
    }

    if (body.acao === "inteiro_teor") {
      if (!body.id) return json({ error: "Informe a decisão que deseja abrir." }, 400);
      const r = await inteiroTeorComCache(body.id);
      return json(r);
    }

    if (!body.pergunta || body.pergunta.trim().length < 5) return json({ error: "Escreva a pergunta com um pouco mais de detalhe." }, 400);
    const filtros = filtrosValidos(body.filtros);
    const resultado = await consultaIaTribunal({
      tribunal: body.tribunal, pergunta: body.pergunta.trim(), filtros, authHeader: auth,
      anterior: body.anterior, pesquisar: (f) => pesquisarTribunal(body.tribunal, f, admin), lerInteiroTeor: async (id, recuperada) => {
        const r = await inteiroTeorComCache(id, recuperada);
        return { decisao: r.decisao, html: r.html };
      },
    });
    return json(resultado);
  } catch (e) {
    if (e instanceof z.ZodError) return json({ error: "Revise os filtros informados.", campos: e.flatten() }, 400);
    if (e instanceof FonteTribunalError) return json({ error: e.message }, e.status);
    const pessoal = String(e).match(/((?:Sua IA pessoal|Não foi possível abrir a chave da sua IA pessoal)[\s\S]*)/);
    if (pessoal) return json({ error: pessoal[1], ia_pessoal: true }, 502);
    if (String(e).includes("gemini")) return json({ error: "A IA não respondeu agora. Tente de novo em alguns minutos." }, 502);
    console.error("jurisprudencia-tribunais", e);
    return json({ error: "Não foi possível concluir a pesquisa agora." }, 500);
  }
});
