import { supabase } from "@/integrations/supabase/client";

export type TribunalCodigo = "STF" | "STJ" | "TRF4" | "TRF2";
export type BaseTribunal = "acordaos" | "decisoes" | "sumulas" | "informativos";
export const TAMANHO_JURISPRUDENCIA_TRIBUNAL = 20;
export const chaveHistoricoIaTribunal = (userId: string | undefined, tribunal: TribunalCodigo) =>
  ["jurisprudencia-tribunais-ia-historico", userId, tribunal] as const;

export interface FiltrosTribunal {
  termo?: string;
  expressaoExata?: string;
  qualquerTermo?: string;
  semTermos?: string;
  numeroProcesso?: string;
  relator?: string;
  orgaoJulgador?: string;
  base: BaseTribunal;
  julgamentoInicial?: string | null;
  julgamentoFinal?: string | null;
  publicacaoInicial?: string | null;
  publicacaoFinal?: string | null;
  ordenacao: "relevancia" | "data_desc" | "data_asc";
  pagina: number;
  tamanho: number;
}

export interface DecisaoTribunal {
  id: string;
  tribunal: TribunalCodigo;
  fonte: string;
  base: string;
  tipo: string;
  numero_formatado: string;
  classe?: string;
  orgao_judicante?: string;
  relator?: string;
  dta_julgamento?: string | null;
  dta_publicacao?: string | null;
  ementa?: string;
  dispositivo?: string;
  link_oficial: string;
  documento_url?: string;
  tem_inteiro_teor?: boolean;
}

export interface ResultadoPesquisaTribunal {
  tribunal: TribunalCodigo;
  decisoes: DecisaoTribunal[];
  total: number;
  pagina: number;
  tamanho: number;
  searchId?: string;
}

export interface PrecedenteIaTribunal {
  id: string;
  numero: string;
  orgao: string;
  relator: string;
  julgamento: string;
  resultado: string;
  tese: string;
}

export interface ParecerIaTribunal {
  markdown?: string;
  removidos?: number;
  resumo: string;
  tese: string[];
  precedentes: PrecedenteIaTribunal[];
  citados_nos_votos: { referencia: string; observacao: string }[];
  pendencias: string[];
  divergencias: string[];
  ressalvas: string[];
}

export const FILTROS_INICIAIS_TRIBUNAL: FiltrosTribunal = {
  base: "acordaos", ordenacao: "relevancia", pagina: 1, tamanho: TAMANHO_JURISPRUDENCIA_TRIBUNAL,
};

export function filtrosDataIaTribunal(tribunal: TribunalCodigo, base: BaseTribunal, inicio: string, fim: string) {
  if (tribunal === "STJ") return { base, publicacaoInicial: inicio || null, publicacaoFinal: fim || null };
  return { base, julgamentoInicial: inicio || null, julgamentoFinal: fim || null };
}

export function filtrosTribunalDaUrl(sp: URLSearchParams): FiltrosTribunal {
  const bruto = sp.get("f");
  if (bruto) {
    try {
      const f = JSON.parse(bruto);
      return {
        ...FILTROS_INICIAIS_TRIBUNAL, ...f,
        pagina: Math.max(1, Number(sp.get("p") || f.pagina || 1)),
        tamanho: TAMANHO_JURISPRUDENCIA_TRIBUNAL,
      };
    } catch { /* usa os filtros iniciais */ }
  }
  return { ...FILTROS_INICIAIS_TRIBUNAL, pagina: Math.max(1, Number(sp.get("p") || 1)) };
}

export function filtrosTribunalVazios(f: FiltrosTribunal): boolean {
  return ![f.termo, f.expressaoExata, f.qualquerTermo, f.numeroProcesso, f.relator, f.orgaoJulgador]
    .some((v) => !!v?.trim());
}

export function referenciaDecisaoTribunal(d: DecisaoTribunal): string {
  return [d.tribunal, d.numero_formatado, d.orgao_judicante, d.relator ? `Rel. ${d.relator}` : "", d.dta_julgamento || ""]
    .filter(Boolean).join(" · ");
}

export async function chamarJurisprudenciaTribunais(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("jurisprudencia-tribunais", { body });
  if (error || data?.error) throw new Error(typeof data?.error === "string" ? data.error : "A pesquisa não respondeu. Tente em alguns minutos.");
  return data;
}

export async function buscarInteiroTeorTribunal(tribunal: TribunalCodigo, id: string): Promise<{ html: string; cache: boolean; decisao: DecisaoTribunal }> {
  const data = await chamarJurisprudenciaTribunais({ acao: "inteiro_teor", tribunal, id });
  return { html: data.html as string, cache: !!data.cache, decisao: data.decisao as DecisaoTribunal };
}

export function htmlParaTextoTribunal(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
}
