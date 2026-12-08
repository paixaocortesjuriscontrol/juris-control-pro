// Funções puras da pesquisa de jurisprudência do TST (sem rede).
export const BASE_URL_RESERVA = "https://jurisprudencia-backend.tst.jus.br";

export function baseUrlDaConfig(cfg: unknown): string {
  const u = (cfg as { base_url?: unknown } | null)?.base_url;
  if (typeof u === "string" && /^https:\/\/[a-z0-9.-]+\.tst\.jus\.br\/?$/i.test(u.trim())) {
    return u.trim().replace(/\/$/, "");
  }
  return BASE_URL_RESERVA;
}

export interface FiltrosTst {
  todas?: string; qualquer?: string; exata?: string; sem?: string;
  numero?: string;
  tipos?: string[];
  publicacaoInicial?: string | null; publicacaoFinal?: string | null;
  julgamentoInicial?: string | null; julgamentoFinal?: string | null;
  ministros?: { codMin: string; nomMin: string }[]; orgaosJudicantes?: { codigo: number; descricao: string }[];
  ordenacao?: "data" | "relevancia" | "numero";
}

/** Divide um CNJ (20 dígitos) nas partes que o TST espera. */
export function numeracaoUnica(numero?: string) {
  const d = (numero || "").replace(/\D/g, "");
  if (d.length !== 20) return { numero: "", ano: "", digito: "", orgao: "5", tribunal: "", vara: "" };
  return {
    numero: d.slice(0, 7), digito: d.slice(7, 9), ano: d.slice(9, 13),
    orgao: d.slice(13, 14), tribunal: d.slice(14, 16), vara: d.slice(16, 20),
  };
}

export function montarCorpoPesquisa(f: FiltrosTst) {
  const tipos = (f.tipos && f.tipos.length ? f.tipos : ["ACORDAO"]).slice(0, 8);
  return {
    ou: f.qualquer?.trim() || "", e: f.todas?.trim() || "",
    termoExato: f.exata?.trim() || "", naoContem: f.sem?.trim() || "",
    ementa: "", dispositivo: "",
    numeracaoUnica: numeracaoUnica(f.numero),
    orgaosJudicantes: f.orgaosJudicantes || [], ministros: f.ministros || [],
    convocados: [], classesProcessuais: [], indicadores: [], assuntos: [],
    tipos, orgao: "TST",
    publicacaoInicial: f.publicacaoInicial || null, publicacaoFinal: f.publicacaoFinal || null,
    julgamentoInicial: f.julgamentoInicial || null, julgamentoFinal: f.julgamentoFinal || null,
    ordenacao: f.ordenacao || "data",
  };
}

/** Remove scripts, estilos externos, eventos e links javascript do HTML do inteiro teor. */
export function limparHtml(html: string): string {
  let t = html || "";
  const body = t.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (body) t = body[1];
  t = t.replace(/<(script|iframe|object|style|form)\b[\s\S]*?<\/\1\s*>/gi, "");
  t = t.replace(/<(script|iframe|object|embed|link|meta|style|form|base)\b[^>]*>/gi, "");
  t = t.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  t = t.replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, "");
  return t.trim();
}

export function limparTexto(s: unknown): string {
  if (typeof s !== "string" || s === "removido no backend") return "";
  return s;
}
