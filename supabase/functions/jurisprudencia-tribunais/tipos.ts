export type TribunalCodigo = "STF" | "STJ" | "TRF4" | "TRF2";

export interface FiltrosTribunal {
  termo?: string;
  expressaoExata?: string;
  qualquerTermo?: string;
  semTermos?: string;
  numeroProcesso?: string;
  relator?: string;
  orgaoJulgador?: string;
  base?: "acordaos" | "decisoes" | "sumulas" | "informativos";
  julgamentoInicial?: string | null;
  julgamentoFinal?: string | null;
  publicacaoInicial?: string | null;
  publicacaoFinal?: string | null;
  ordenacao?: "relevancia" | "data_desc" | "data_asc";
  pagina?: number;
  tamanho?: number;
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

export interface PrecedenteIa {
  id: string;
  numero: string;
  orgao: string;
  relator: string;
  julgamento: string;
  resultado: string;
  tese: string;
}

export interface RespostaIaTribunal {
  markdown?: string;
  removidos?: number;
  resumo: string;
  tese: string[];
  precedentes: PrecedenteIa[];
  citados_nos_votos: { referencia: string; observacao: string }[];
  pendencias: string[];
  divergencias: string[];
  ressalvas: string[];
}
