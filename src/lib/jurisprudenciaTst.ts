// Tipos e utilitários da pesquisa de jurisprudência do TST (tela + exportações).
export const chaveHistoricoIaTst = (userId: string | undefined) => ["jurisprudencia-ia-historico", userId] as const;

export interface DecisaoTst {
  id: string;
  tipo: string | null;
  numero_formatado: string | null;
  numero: string | null;
  orgao_judicante: string | null;
  relator: string | null;
  dta_julgamento: string | null;
  dta_publicacao: string | null;
  ementa: string;
  ementa_html: string;
  dispositivo: string;
  termos_destaque: string;
}

export interface FiltrosTst {
  todas?: string; qualquer?: string; exata?: string; sem?: string; numero?: string;
  tipos?: string[];
  publicacaoInicial?: string | null; publicacaoFinal?: string | null;
  julgamentoInicial?: string | null; julgamentoFinal?: string | null;
  ministros?: { codMin: string; nomMin: string }[];
  orgaosJudicantes?: { codigo: number; descricao: string }[];
  ordenacao?: "data" | "relevancia" | "numero";
}

export const TIPOS_TST = [
  { valor: "ACORDAO", rotulo: "Acórdãos" },
  { valor: "DESPACHO", rotulo: "Decisões monocráticas" },
  { valor: "SUM", rotulo: "Súmulas" },
  { valor: "OJ", rotulo: "Orientações Jurisprudenciais" },
  { valor: "PN", rotulo: "Precedentes Normativos" },
];

/** "2026-12-09" → "09/12/2026" (sem fuso: é data de calendário). */
export function dataBr(iso?: string | null): string {
  const m = (iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

export function tituloCaso(nome?: string | null): string {
  return (nome || "").toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
    .replace(/\s(De|Da|Do|Das|Dos|E)\s/g, (s) => s.toLowerCase());
}

/** Referência no padrão usual de citação. */
export function referenciaDecisao(d: Pick<DecisaoTst, "numero_formatado" | "orgao_judicante" | "relator" | "dta_julgamento" | "dta_publicacao">): string {
  const partes = [
    `TST, ${d.numero_formatado || "processo sem número"}`,
    d.orgao_judicante,
    d.relator ? `Relator Min. ${tituloCaso(d.relator)}` : null,
    d.dta_julgamento ? `julgado em ${dataBr(d.dta_julgamento)}` : null,
    d.dta_publicacao ? `publicado em ${dataBr(d.dta_publicacao)}` : null,
  ].filter(Boolean);
  return partes.join(", ") + ".";
}

export function filtrosVazios(f: FiltrosTst): boolean {
  return ![f.todas, f.qualquer, f.exata, f.numero].some((v) => (v || "").trim())
    && !(f.ministros?.length) && !(f.orgaosJudicantes?.length)
    && !f.publicacaoInicial && !f.julgamentoInicial;
}

export function htmlParaTexto(html: string): string {
  if (typeof DOMParser === "undefined") return html.replace(/<[^>]+>/g, " ");
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("p,div,br,li,h1,h2,h3,h4,tr").forEach((el) => el.append("\n"));
  return (doc.body.textContent || "").replace(/[ \t\u00a0]+/g, " ").replace(/\n\s*\n+/g, "\n\n").trim();
}
