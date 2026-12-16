import { ordenarMaisRecentes } from "./ia.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { filtrarMarkdown, SCHEMA_PLANO } from "./ia.ts";
import { montarPrompt, COMPLEMENTO_TELA } from "./prompt_pesquisa.ts";
import { baseUrlDaConfig, BASE_URL_RESERVA, montarCorpoPesquisa, limparHtml, limparTexto } from "./tst.ts";
import { geminiChatCompletionsFetch, mensagemErroIa } from "../_shared/gemini-openai-compat.ts";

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
  z.object({
    acao: z.literal("consulta_ia"), pergunta: z.string().trim().min(5).max(2000),
    tipos: z.array(z.enum(["ACORDAO", "DESPACHO", "SUM", "OJ", "PN"])).max(5).optional(),
    orgaosJudicantes: z.array(z.object({ codigo: z.number().int(), descricao: z.string().max(200) })).max(30).optional(),
    julgamentoInicial: Datas, julgamentoFinal: Datas,
    anterior: z.string().max(8000).optional(), cliente_polo: z.string().max(200).optional(),
  }),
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

    if (b.acao === "consulta_ia") return json(await consultaIa(b, claims.claims.sub as string, admin, auth));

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
    const pessoal = String(e).match(/((?:Sua IA pessoal|Não foi possível abrir a chave da sua IA pessoal)[\s\S]*)/);
    if (pessoal) return json({ error: pessoal[1], ia_pessoal: true }, 502);
    if (String(e).includes("gemini")) return json({ error: "A IA não respondeu agora. Tente de novo em alguns minutos." }, 502);
    return json({ error: "O TST não respondeu, tente em alguns minutos." }, 502);
  }
});

const MODELO_GEMINI = () => Deno.env.get("GEMINI_MODEL") || "gemini-flash-latest";

async function gemini(instrucoes: string, entrada: string, nome: string, schema: unknown, authHeader?: string) {
  const r = await geminiChatCompletionsFetch({
    _ai_usage: { edgeFunction: "jurisprudencia-tst", authHeader },
    model: MODELO_GEMINI(), temperature: 0.2,
    messages: [{ role: "system", content: instrucoes }, { role: "user", content: entrada }],
    response_format: { type: "json_schema", json_schema: { name: nome, schema, strict: true } },
  });
  if (!r.ok) throw new Error("gemini " + r.status + " " + (await mensagemErroIa(r)).slice(0, 600));
  const d = await r.json();
  return JSON.parse(d.choices[0].message.content);
}

async function geminiTexto(instrucoes: string, entrada: string, authHeader?: string): Promise<string> {
  const r = await geminiChatCompletionsFetch({
    _ai_usage: { edgeFunction: "jurisprudencia-tst", authHeader },
    model: MODELO_GEMINI(), temperature: 0.2,
    messages: [{ role: "system", content: instrucoes }, { role: "user", content: entrada }],
  });
  if (!r.ok) throw new Error("gemini " + r.status + " " + (await mensagemErroIa(r)).slice(0, 600));
  const d = await r.json();
  return String(d.choices[0].message.content || "").trim();
}

async function pesquisaBruta(filtros: any, tamanho = 10) {
  const r = await chamarTst(`/rest/pesquisa-textual/1/${tamanho}?a=${Math.random()}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(montarCorpoPesquisa(filtros)),
  });
  if (!r.ok) return [];
  const d = await r.json();
  return (d.registros || []).map((x: any) => x.registro || x);
}

async function teor(admin: any, id: string): Promise<string> {
  const { data: c } = await admin.from("jurisprudencia_tst_cache").select("inteiro_teor_html,buscado_em").eq("id_tst", id).maybeSingle();
  let html = c?.inteiro_teor_html && Date.now() - new Date(c.buscado_em).getTime() < CACHE_DIAS * 86400_000 ? c.inteiro_teor_html : null;
  if (!html) {
    const r = await chamarTst(`/rest/documentos/${id}`);
    if (!r.ok) return "";
    html = limparHtml(await r.text());
    await admin.from("jurisprudencia_tst_cache").upsert({ id_tst: id, inteiro_teor_html: html, buscado_em: new Date().toISOString() });
  }
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

async function consultaIa(b: any, userId: string, admin: any, authHeader: string) {
  const plano = await gemini(
    "Você planeja pesquisas no buscador de jurisprudência do TST. Identifique órgão, tema, parcela/instituto, partes ou categoria e período. Gere de 2 a 4 buscas curtas e diferentes, com variações e o vocabulário do tribunal (sinônimos, nomes de bancos, súmulas, OJs, IRR, siglas como PLR). 'todas' = palavras obrigatórias (2 a 4 palavras), 'qualquer' = alternativas, 'exata' = expressão exata ou vazio.",
    (b.anterior ? "Contexto anterior:\n" + b.anterior + "\n\n" : "") + "Pergunta: " + b.pergunta, "plano", SCHEMA_PLANO, authHeader);
  const buscas = (plano.buscas || []).slice(0, 4);
  const base = { tipos: b.tipos?.length ? b.tipos : ["ACORDAO"], orgaosJudicantes: b.orgaosJudicantes || [], julgamentoInicial: b.julgamentoInicial || null, julgamentoFinal: b.julgamentoFinal || null, ordenacao: "relevancia" };
  // Cada busca roda por relevância e por data, para trazer os principais e os mais recentes.
  const listas = await Promise.all(buscas.flatMap((q: any) => [
    pesquisaBruta({ ...base, ...q }, 10).catch(() => []),
    pesquisaBruta({ ...base, ...q, ordenacao: "data" }, 10).catch(() => []),
  ]));
  const mapa = new Map<string, any>();
  for (const l of listas) for (const g of l) if (g?.id && !mapa.has(g.id)) mapa.set(g.id, g);
  const achados = ordenarMaisRecentes([...mapa.values()], (g) => g.dtaJulgamento).slice(0, 20);
  if (!achados.length) return { resposta: null, precedentes: [], buscas, aviso: "Nenhuma decisão encontrada no TST para essa pergunta. Tente outras palavras ou tire os filtros." };

  const textos = await Promise.all(achados.slice(0, 8).map((g) => teor(admin, g.id).catch(() => "")));
  const fichasLista = achados.map((g, i) => {
    const corpo = textos[i] ? "TRECHO DO INTEIRO TEOR: " + textos[i].slice(0, 9000) : "EMENTA: " + (limparTexto(g.ementa) || "").slice(0, 2500);
    return `### ID=${g.id}\nNúmero: ${g.numFormatado || ""}\nÓrgão: ${g.orgaoJudicante?.descricao || g.orgaoJudicante || ""}\nRelator: ${g.nomRelatorSemTratamento || g.nomRelator || ""}\nJulgamento: ${g.dtaJulgamento || ""}\nPublicação: ${g.dtaPublicacao || ""}\nDispositivo: ${(limparTexto(g.dispositivo) || "").slice(0, 600)}\nLINK: #tst-${g.id}\n${corpo}`;
  });

  const lidas = textos.filter(Boolean).length;
  const registroBuscas = buscas.map((q: any, i: number) => {
    const rel = listas[i * 2]?.length || 0, dat = listas[i * 2 + 1]?.length || 0;
    return `- Busca ${i + 1} (todas: "${q.todas}"; qualquer: "${q.qualquer}"; exata: "${q.exata}"): ${rel} por relevância, ${dat} por data${rel + dat === 0 ? " (vazia ou falhou)" : ""}`;
  }).join("\n") + `\nFiltros: órgãos ${(base.orgaosJudicantes || []).map((o: any) => o.descricao).join(", ") || "todos"}; período ${base.julgamentoInicial || "sem início"} a ${base.julgamentoFinal || "sem fim"}.\nTotal: ${mapa.size} decisões distintas; ${achados.length} enviadas; ${lidas} lidas na íntegra; ${Math.min(8, achados.length) - lidas} íntegras que não abriram.`;
  const hoje = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const { data: perfil } = await admin.from("profiles").select("nome").eq("id", userId).maybeSingle();
  const instrucoes = montarPrompt({ dataAtual: hoje, dataCorte: `consulta direta ao TST em ${hoje}`, advogado: perfil?.nome || "", clientePolo: String(b.cliente_polo || "").slice(0, 200) }) + COMPLEMENTO_TELA;
  const fichasComLink = fichasLista.join("\n\n");
  const bruto = await geminiTexto(instrucoes,
    (b.anterior ? "Conversa anterior:\n" + b.anterior + "\n\n" : "") + "PERGUNTA: " + b.pergunta + "\n\nREGISTRO DAS BUSCAS:\n" + registroBuscas + "\n\nDECISÕES ENCONTRADAS NO TST:\n" + fichasComLink, authHeader);
  const material = (fichasComLink + " " + (b.anterior || "")).replace(/\D/g, "");
  const { markdown, removidos } = filtrarMarkdown(bruto, new Set(achados.map((g) => g.id)), material);
  const citados = new Set([...markdown.matchAll(/#tst-([^)\s]+)/g)].map((m) => m[1]));
  const resposta = { markdown, removidos, resumo: "", tese: [], precedentes: [], citados_nos_votos: [], pendencias: [], divergencias: [], ressalvas: [] };
  const precedentes = ordenarMaisRecentes(achados.filter((g) => citados.has(String(g.id))), (g) => g.dtaJulgamento).map((g) => {
    return { id: g.id, tipo: g.tipo?.nome || null, numero_formatado: g.numFormatado || null, numero: g.numero || null,
      orgao_judicante: g.orgaoJudicante?.descricao || null, relator: g.nomRelatorSemTratamento || g.nomRelator || null,
      dta_julgamento: g.dtaJulgamento || null, dta_publicacao: g.dtaPublicacao || null,
      ementa: limparTexto(g.ementa) || "", ementa_html: "", dispositivo: limparTexto(g.dispositivo) || "", termos_destaque: "" };
  });
  const { data: salvo } = await admin.from("jurisprudencia_tst_consultas_ia").insert({
    user_id: userId, pergunta: b.pergunta, filtros: { tipos: b.tipos, orgaosJudicantes: b.orgaosJudicantes, julgamentoInicial: b.julgamentoInicial, julgamentoFinal: b.julgamentoFinal },
    resposta, precedentes,
  }).select("id").maybeSingle();
  return { id: salvo?.id || null, resposta, precedentes, buscas };
}
