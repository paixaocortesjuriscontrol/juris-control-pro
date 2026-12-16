import type { DecisaoTribunal, FiltrosTribunal, ResultadoPesquisaTribunal } from "./tipos.ts";

export const STF_API = "https://jurisprudencia.stf.jus.br/api/search";
export const STF_FONTE = "STF — Pesquisa de Jurisprudência";
export const BASES_STF = {
  acordaos: "Acórdãos",
  decisoes: "Decisões monocráticas",
  sumulas: "Súmulas",
  informativos: "Informativos",
} as const;

const CAMPOS_PESQUISA = [
  "ementa_texto^3", "acordao_ata^2", "decisao_texto^2", "sumula_texto^3",
  "processo_codigo_completo^4", "titulo^4", "documental_tese_texto^2",
  "documental_indexacao_texto", "relator_processo_nome", "orgao_julgador",
];
const FONTES = [
  "base", "id", "dg_unique", "titulo", "processo_codigo_completo",
  "processo_classe_processual_unificada_sigla", "relator_processo_nome",
  "relator_acordao_nome", "relator_decisao_nome", "orgao_julgador",
  "julgamento_data", "publicacao_data", "ementa_texto", "acordao_ata",
  "decisao_texto", "sumula_texto", "resumo_noticia", "conteudo_noticia",
  "inteiro_teor_url", "acompanhamento_processual_url",
];

export class FonteTribunalError extends Error {
  constructor(message: string, public readonly status = 502) {
    super(message);
    this.name = "FonteTribunalError";
  }
}

function escaparConsulta(valor: string): string {
  return valor.replace(/[\\"]/g, "\\$&").trim();
}

function consultaTexto(query: string, fields = CAMPOS_PESQUISA) {
  return { query_string: { default_operator: "AND", fields, query } };
}

function intervalo(campo: string, inicial?: string | null, final?: string | null) {
  if (!inicial && !final) return null;
  const range: Record<string, string> = {};
  if (inicial) range.gte = inicial;
  if (final) range.lte = final;
  return { range: { [campo]: range } };
}

/** Corpo aceito pelo mesmo serviço público que a página oficial do STF utiliza. */
export function montarConsultaStf(f: FiltrosTribunal) {
  const base = f.base || "acordaos";
  const baseNoIndice = base === "informativos" ? "novo_informativo" : base;
  const filter: unknown[] = [{ term: { base: baseNoIndice } }];
  const must: unknown[] = [];
  const mustNot: unknown[] = [];
  if (f.termo?.trim()) must.push(consultaTexto(f.termo.trim()));
  if (f.expressaoExata?.trim()) must.push(consultaTexto(`"${escaparConsulta(f.expressaoExata)}"`));
  if (f.qualquerTermo?.trim()) {
    const alternativas = f.qualquerTermo.trim().split(/\s+/).map(escaparConsulta).filter(Boolean).join(" OR ");
    if (alternativas) must.push(consultaTexto(`(${alternativas})`));
  }
  if (f.semTermos?.trim()) mustNot.push(consultaTexto(f.semTermos.trim()));
  if (f.numeroProcesso?.trim()) {
    must.push(consultaTexto(`"${escaparConsulta(f.numeroProcesso)}"`, ["processo_codigo_completo^6", "titulo^4"]));
  }
  if (f.relator?.trim()) {
    filter.push({ bool: { should: [
      { match_phrase: { relator_processo_nome: f.relator.trim() } },
      { match_phrase: { relator_acordao_nome: f.relator.trim() } },
      { match_phrase: { relator_decisao_nome: f.relator.trim() } },
    ], minimum_should_match: 1 } });
  }
  if (f.orgaoJulgador?.trim()) filter.push({ match_phrase: { orgao_julgador: f.orgaoJulgador.trim() } });
  const julgamento = intervalo("julgamento_data", f.julgamentoInicial, f.julgamentoFinal);
  const publicacao = intervalo("publicacao_data", f.publicacaoInicial, f.publicacaoFinal);
  if (julgamento) filter.push(julgamento);
  if (publicacao) filter.push(publicacao);
  if (!must.length) must.push({ match_all: {} });

  const tamanho = Math.min(50, Math.max(1, Math.trunc(f.tamanho || 20)));
  const pagina = Math.max(1, Math.trunc(f.pagina || 1));
  const ordenacao = f.ordenacao || "relevancia";
  const sort = ordenacao === "relevancia"
    ? [{ _score: "desc" }, { _id: "asc" }]
    : [{ julgamento_data: { order: ordenacao === "data_asc" ? "asc" : "desc", missing: "_last" } }, { _id: "asc" }];
  return {
    query: { bool: { filter, must, must_not: mustNot } },
    _source: FONTES,
    size: tamanho,
    from: (pagina - 1) * tamanho,
    sort,
    track_total_hits: true,
  };
}

function texto(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function data(v: unknown): string | null {
  const s = texto(v);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
}

export function linkPesquisaStf(numero: string, base = "acordaos"): string {
  const params = new URLSearchParams({ base, queryString: numero, page: "1", pageSize: "20" });
  return `https://jurisprudencia.stf.jus.br/pages/search?${params.toString()}`;
}

export function mapearDecisaoStf(origem: Record<string, unknown>, idFallback?: string): DecisaoTribunal {
  const id = texto(origem.id) || texto(origem.dg_unique) || idFallback || "";
  if (!id) throw new FonteTribunalError("O STF devolveu uma decisão sem identificador.");
  const numero = texto(origem.processo_codigo_completo) || texto(origem.titulo) || id;
  const base = texto(origem.base) || "acordaos";
  const baseApresentada = base === "novo_informativo" ? "informativos" : base;
  return {
    id,
    tribunal: "STF",
    fonte: STF_FONTE,
    base: baseApresentada,
    tipo: BASES_STF[baseApresentada as keyof typeof BASES_STF] || baseApresentada,
    numero_formatado: numero,
    classe: texto(origem.processo_classe_processual_unificada_sigla) || undefined,
    orgao_judicante: texto(origem.orgao_julgador) || undefined,
    relator: texto(origem.relator_acordao_nome) || texto(origem.relator_processo_nome) || texto(origem.relator_decisao_nome) || undefined,
    dta_julgamento: data(origem.julgamento_data),
    dta_publicacao: data(origem.publicacao_data),
    ementa: texto(origem.ementa_texto) || texto(origem.sumula_texto) || texto(origem.resumo_noticia) || undefined,
    dispositivo: texto(origem.acordao_ata) || texto(origem.decisao_texto) || texto(origem.conteudo_noticia) || undefined,
    link_oficial: linkPesquisaStf(numero, baseApresentada),
    documento_url: texto(origem.inteiro_teor_url) || texto(origem.acompanhamento_processual_url) || undefined,
  };
}

export function mapearPesquisaStf(payload: any, filtros: FiltrosTribunal): ResultadoPesquisaTribunal {
  const resultado = payload?.result;
  const hits = resultado?.hits;
  if (!hits || !Array.isArray(hits.hits)) throw new FonteTribunalError("O STF devolveu uma resposta que não pôde ser lida.");
  const vistos = new Set<string>();
  const decisoes: DecisaoTribunal[] = [];
  for (const hit of hits.hits) {
    const d = mapearDecisaoStf(hit?._source || {}, texto(hit?._id));
    if (vistos.has(d.id)) continue;
    vistos.add(d.id);
    decisoes.push(d);
  }
  const total = typeof hits.total === "number" ? hits.total : Number(hits.total?.value || 0);
  return {
    tribunal: "STF", decisoes, total,
    pagina: Math.max(1, Math.trunc(filtros.pagina || 1)),
    tamanho: Math.min(50, Math.max(1, Math.trunc(filtros.tamanho || 20))),
    searchId: texto(payload?.search_id) || undefined,
  };
}

async function buscarStf(caminho: string, init: RequestInit = {}): Promise<Response> {
  let resposta: Response;
  try {
    resposta = await fetch(`${STF_API}${caminho}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(init.headers || {}),
      },
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new FonteTribunalError("O STF não respondeu dentro do tempo previsto.");
  }
  if (!resposta.ok) throw new FonteTribunalError(`O STF não conseguiu atender a consulta agora (erro ${resposta.status}).`);
  return resposta;
}

export async function pesquisarStf(filtros: FiltrosTribunal): Promise<ResultadoPesquisaTribunal> {
  const resposta = await buscarStf("/search", { method: "POST", body: JSON.stringify(montarConsultaStf(filtros)) });
  return mapearPesquisaStf(await resposta.json(), filtros);
}

export function textoParaHtmlSeguro(valor: string): string {
  const limpo = valor.replace(/\u0000/g, "").replace(/\r\n?/g, "\n").trim();
  const escapar = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return limpo.split(/\n{2,}/).map((bloco) => `<p>${escapar(bloco).replace(/\n/g, "<br>")}</p>`).join("");
}

export async function buscarInteiroTeorStf(id: string): Promise<{ decisao: DecisaoTribunal; html: string }> {
  if (!/^[a-zA-Z0-9_.:-]{1,200}$/.test(id)) throw new FonteTribunalError("O identificador da decisão não é válido.");
  const resposta = await buscarStf(`/get/${encodeURIComponent(id)}`);
  const payload = await resposta.json();
  const origem = payload?.result?._source || payload?._source || payload;
  if (!origem || typeof origem !== "object") throw new FonteTribunalError("O STF devolveu uma íntegra que não pôde ser lida.");
  const decisao = mapearDecisaoStf(origem, id);
  const inteiro = texto(origem.inteiro_teor_texto);
  if (!inteiro) throw new FonteTribunalError("O STF não disponibilizou o inteiro teor desta decisão.");
  return { decisao, html: textoParaHtmlSeguro(inteiro) };
}
