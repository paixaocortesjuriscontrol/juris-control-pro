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
