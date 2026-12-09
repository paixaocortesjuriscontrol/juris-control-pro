/** Regras puras da consulta com IA. */
export interface PrecedenteIa { id: string; numero: string; orgao: string; relator: string; julgamento: string; resultado: string; tese: string }
export interface RespostaIa {
  resumo: string; tese: string[]; precedentes: PrecedenteIa[];
  citados_nos_votos: { referencia: string; observacao: string }[];
  pendencias: string[]; divergencias: string[]; ressalvas: string[];
}

/** Mantém só precedentes cujo id veio da busca real no TST (nada inventado). */
export function filtrarCitacoes(r: RespostaIa, idsValidos: Set<string>): RespostaIa {
  const vistos = new Set<string>();
  const precedentes = (r.precedentes || []).filter((p) => {
    if (!p?.id || !idsValidos.has(p.id) || vistos.has(p.id)) return false;
    vistos.add(p.id); return true;
  });
  return { ...r, precedentes };
}

const arr = { type: "array", items: { type: "string" } };
export const SCHEMA_PLANO = {
  type: "object", additionalProperties: false, required: ["buscas"],
  properties: { buscas: { type: "array", items: { type: "object", additionalProperties: false, required: ["todas", "qualquer", "exata"],
    properties: { todas: { type: "string" }, qualquer: { type: "string" }, exata: { type: "string" } } } } },
};
export const SCHEMA_RESPOSTA = {
  type: "object", additionalProperties: false,
  required: ["resumo", "tese", "precedentes", "citados_nos_votos", "pendencias", "divergencias", "ressalvas"],
  properties: {
    resumo: { type: "string" }, tese: arr,
    precedentes: { type: "array", items: { type: "object", additionalProperties: false,
      required: ["id", "numero", "orgao", "relator", "julgamento", "resultado", "tese"],
      properties: { id: { type: "string" }, numero: { type: "string" }, orgao: { type: "string" }, relator: { type: "string" }, julgamento: { type: "string" }, resultado: { type: "string" }, tese: { type: "string" } } } },
    citados_nos_votos: { type: "array", items: { type: "object", additionalProperties: false, required: ["referencia", "observacao"],
      properties: { referencia: { type: "string" }, observacao: { type: "string" } } } },
    pendencias: arr, divergencias: arr, ressalvas: arr,
  },
};

/** Ordena do julgamento mais recente para o mais antigo (sem data vai ao fim). */
export function ordenarMaisRecentes<T>(lista: T[], data: (x: T) => unknown): T[] {
  const t = (x: T) => { const v = data(x); const n = v ? new Date(String(v)).getTime() : NaN; return isNaN(n) ? -Infinity : n; };
  return [...lista].sort((a, b) => t(b) - t(a));
}

/**
 * Limpa a resposta em Markdown: retira links que não apontam para uma decisão da pesquisa
 * e marca números CNJ que não aparecem no material entregue à IA (nada inventado).
 */
export function filtrarMarkdown(md: string, idsValidos: Set<string>, materialDigitos: string): { markdown: string; removidos: number } {
  let removidos = 0;
  let out = md.replace(/\[([^\]]*)\]\(([^)\s]*)\)/g, (_m, txt: string, url: string) => {
    const id = url.startsWith("#tst-") ? url.slice(5) : null;
    if (id && idsValidos.has(id)) return `[${txt}](#tst-${id})`;
    removidos++; return txt;
  });
  out = out.replace(/\b\d{1,7}-?\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}\b/g, (n) => {
    const d = n.replace(/\D/g, "");
    const chave = d.slice(-13); // ano + justiça + tribunal + origem + parte do sequencial
    if (materialDigitos.includes(d) || materialDigitos.includes(chave)) return n;
    removidos++; return `${n} [número não conferido no acervo]`;
  });
  return { markdown: out, removidos };
}
