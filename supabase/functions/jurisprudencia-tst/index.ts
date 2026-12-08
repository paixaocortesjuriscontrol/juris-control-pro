import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { baseUrlDaConfig, BASE_URL_RESERVA, montarCorpoPesquisa, limparHtml, limparTexto } from "./tst.ts";

const ORIGEM = "https://jurisprudencia.tst.jus.br";
const HEADERS_TST = {
  "Accept": "application/json, text/plain, */*",
  "Accept-Language": "pt-BR,pt;q=0.9",
  "Origin": ORIGEM, "Referer": ORIGEM + "/",
  "User-Agent": "Mozilla/5.0 (JurisControl; consulta de jurisprudencia)",
};
const CACHE_DIAS = 30;
let baseCache: { url: string; em: number } | null = null;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

async function comTempo(url: string, init: RequestInit = {}, ms = 25000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...init, signal: ctrl.signal }); } finally { clearTimeout(t); }
}

async function baseUrl(forcar = false): Promise<string> {
  if (!forcar && baseCache && Date.now() - baseCache.em < 3600_000) return baseCache.url;
  try {
    const r = await comTempo(ORIGEM + "/config.json", { headers: HEADERS_TST }, 10000);
    const url = baseUrlDaConfig(r.ok ? await r.json() : null);
    baseCache = { url, em: Date.now() };
    return url;
  } catch { return baseCache?.url || BASE_URL_RESERVA; }
}

async function chamarTst(caminho: string, init: RequestInit = {}) {
  let base = await baseUrl();
  let r = await comTempo(base + caminho, { ...init, headers: { ...HEADERS_TST, ...(init.headers || {}) } });
  if (r.status === 404 || r.status === 503) {
    base = await baseUrl(true);
    r = await comTempo(base + caminho, { ...init, headers: { ...HEADERS_TST, ...(init.headers || {}) } });
  }
  return r;
}

const Datas = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional();
const Body = z.discriminatedUnion("acao", [
  z.object({
    acao: z.literal("pesquisar"),
    pagina: z.number().int().min(0).max(500).default(0),
    tamanho: z.number().int().min(1).max(100).default(20),
    filtros: z.object({
      todas: z.string().max(500).optional(), qualquer: z.string().max(500).optional(),
      exata: z.string().max(500).optional(), sem: z.string().max(500).optional(),
      numero: z.string().max(40).optional(),
      tipos: z.array(z.enum(["ACORDAO", "DESPACHO", "SUM", "OJ", "PN"])).max(5).optional(),
      publicacaoInicial: Datas, publicacaoFinal: Datas, julgamentoInicial: Datas, julgamentoFinal: Datas,
      ministros: z.array(z.object({ codMin: z.string().max(20), nomMin: z.string().max(200) })).max(30).optional(),
      orgaosJudicantes: z.array(z.object({ codigo: z.number().int(), descricao: z.string().max(200) })).max(30).optional(),
      ordenacao: z.enum(["data", "relevancia", "numero"]).optional(),
    }),
  }),
  z.object({ acao: z.literal("inteiro_teor"), id: z.string().regex(/^[a-zA-Z0-9_-]{6,80}$/), destaque: z.string().max(1000).optional() }),
  z.object({ acao: z.literal("listas") }),
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json({ error: "Não autorizado" }, 401);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: claims, error: authErr } = await sb.auth.getClaims(auth.replace("Bearer ", ""));
  if (authErr || !claims?.claims) return json({ error: "Não autorizado" }, 401);

  let parsed;
  try { parsed = Body.safeParse(await req.json()); } catch { return json({ error: "Pedido inválido" }, 400); }
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const b = parsed.data;
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  try {
    if (b.acao === "listas") {
      const [m, o] = await Promise.all([chamarTst("/rest/ministros"), chamarTst("/rest/orgaos-judicantes")]);
      return json({ ministros: m.ok ? await m.json() : [], orgaos: o.ok ? await o.json() : [] });
    }

    if (b.acao === "pesquisar") {
      const inicio = b.pagina * b.tamanho + 1;
      const r = await chamarTst(`/rest/pesquisa-textual/${inicio}/${b.tamanho}?a=${Math.random()}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(montarCorpoPesquisa(b.filtros)),
      });
      if (!r.ok) return json({ error: "O TST não respondeu, tente em alguns minutos.", status_tst: r.status }, 502);
      const d = await r.json();
      const registros = (d.registros || []).map((x: any) => {
        const g = x.registro || x;
        return {
          id: g.id, tipo: g.tipo?.nome || (typeof g.tipo === "string" ? g.tipo : null), numero_formatado: g.numFormatado || null, numero: g.numero || null,
          orgao_judicante: g.orgaoJudicante?.descricao || (typeof g.orgaoJudicante === "string" ? g.orgaoJudicante : null),
          relator: g.nomRelatorSemTratamento || g.nomRelator || null,
          dta_julgamento: g.dtaJulgamento || null, dta_publicacao: g.dtaPublicacao || null,
          ementa: limparTexto(g.ementa) || limparTexto(g.txtConteudoDecisao)?.slice(0, 4000) || "",
          ementa_html: limparHtml(limparTexto(g.txtEmentaHighlight)),
          dispositivo: limparTexto(g.dispositivo),
          termos_destaque: g.termosDestaque || "",
          anoProcInt: g.anoProcInt, numProcInt: g.numProcInt, numInterno: g.numInterno,
        };
      });
      return json({ total: d.totalRegistros || 0, registros });
    }

    // inteiro_teor
    const { data: cache } = await admin.from("jurisprudencia_tst_cache").select("inteiro_teor_html,buscado_em").eq("id_tst", b.id).maybeSingle();
    if (cache?.inteiro_teor_html && Date.now() - new Date(cache.buscado_em).getTime() < CACHE_DIAS * 86400_000) {
      return json({ html: cache.inteiro_teor_html, cache: true });
    }
    const r = b.destaque
      ? await chamarTst(`/rest/documentos/${b.id}/destacado`, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: b.destaque })
      : await chamarTst(`/rest/documentos/${b.id}`);
    if (!r.ok) return json({ error: "O TST não respondeu, tente em alguns minutos.", status_tst: r.status }, 502);
    const html = limparHtml(await r.text());
    await admin.from("jurisprudencia_tst_cache").upsert({ id_tst: b.id, inteiro_teor_html: html, buscado_em: new Date().toISOString() });
    return json({ html, cache: false });
  } catch (e) {
    console.error("jurisprudencia-tst", e);
    return json({ error: "O TST não respondeu, tente em alguns minutos." }, 502);
  }
});
