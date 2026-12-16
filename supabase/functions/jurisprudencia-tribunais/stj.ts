import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { FonteTribunalError, textoParaHtmlSeguro } from "./stf.ts";
import type { DecisaoTribunal, FiltrosTribunal, ResultadoPesquisaTribunal } from "./tipos.ts";

export const BASES_STJ = { acordaos: "Acórdãos", decisoes: "Decisões terminativas" } as const;
export const STJ_FONTE = "STJ — Dados Abertos do Diário da Justiça";

export interface DocumentoStj {
  seq_documento: number | string;
  data_publicacao: string;
  tipo_documento: string;
  numero_registro?: string | null;
  processo?: string | null;
  data_recebimento?: string | null;
  data_distribuicao?: string | null;
  ministro?: string | null;
  recurso?: string | null;
  teor?: string | null;
  descricao_monocratica?: string | null;
  assuntos?: string | null;
  tem_inteiro_teor?: boolean;
  inteiro_teor?: string | null;
  fonte_url: string;
  total?: number | string;
}

function semAcento(valor: string): string {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function mapearDocumentoStj(d: DocumentoStj): DecisaoTribunal {
  const id = String(d.seq_documento);
  const processo = String(d.processo || d.numero_registro || `Documento ${id}`);
  const base = semAcento(d.tipo_documento) === "acordao" ? "acordaos" : "decisoes";
  return {
    id,
    tribunal: "STJ",
    fonte: STJ_FONTE,
    base,
    tipo: d.tipo_documento,
    numero_formatado: processo,
    classe: processo.split(/\s+/)[0] || undefined,
    relator: d.ministro || undefined,
    dta_julgamento: null,
    dta_publicacao: d.data_publicacao || null,
    dispositivo: d.descricao_monocratica || d.teor || undefined,
    link_oficial: d.fonte_url,
    documento_url: d.tem_inteiro_teor || d.inteiro_teor ? d.fonte_url : undefined,
    tem_inteiro_teor: d.tem_inteiro_teor ?? !!d.inteiro_teor,
  };
}

export function mapearPesquisaStj(linhas: DocumentoStj[], filtros: FiltrosTribunal): ResultadoPesquisaTribunal {
  return {
    tribunal: "STJ",
    decisoes: linhas.map(mapearDocumentoStj),
    total: Number(linhas[0]?.total || 0),
    pagina: Math.max(1, Math.trunc(filtros.pagina || 1)),
    tamanho: Math.min(50, Math.max(1, Math.trunc(filtros.tamanho || 20))),
  };
}

export async function pesquisarStj(admin: SupabaseClient, filtros: FiltrosTribunal): Promise<ResultadoPesquisaTribunal> {
  if (filtros.orgaoJulgador?.trim()) throw new FonteTribunalError("O conjunto oficial do STJ não oferece filtro por órgão julgador.", 400);
  if (filtros.julgamentoInicial || filtros.julgamentoFinal) {
    throw new FonteTribunalError("O conjunto oficial do STJ informa a publicação, mas não oferece filtro por data de julgamento.", 400);
  }
  if (!["acordaos", "decisoes"].includes(filtros.base || "acordaos")) {
    throw new FonteTribunalError("Este tipo de documento não faz parte do conjunto oficial importado do STJ.", 400);
  }
  const { data, error } = await admin.rpc("pesquisar_jurisprudencia_stj", {
    _termo: filtros.termo || null,
    _expressao_exata: filtros.expressaoExata || null,
    _qualquer_termo: filtros.qualquerTermo || null,
    _sem_termos: filtros.semTermos || null,
    _numero_processo: filtros.numeroProcesso || null,
    _relator: filtros.relator || null,
    _base: filtros.base || "acordaos",
    _publicacao_inicial: filtros.publicacaoInicial || null,
    _publicacao_final: filtros.publicacaoFinal || null,
    _ordenacao: filtros.ordenacao || "relevancia",
    _pagina: filtros.pagina || 1,
    _tamanho: filtros.tamanho || 20,
  });
  if (error) {
    console.error("pesquisa STJ", error.message);
    throw new FonteTribunalError("Não foi possível pesquisar o acervo do STJ agora.");
  }
  return mapearPesquisaStj((data || []) as DocumentoStj[], filtros);
}

export async function buscarInteiroTeorStj(admin: SupabaseClient, id: string): Promise<{ decisao: DecisaoTribunal; html: string }> {
  if (!/^\d{1,20}$/.test(id)) throw new FonteTribunalError("O identificador da decisão do STJ não é válido.", 400);
  const { data, error } = await admin.from("jurisprudencia_stj_documentos").select("*")
    .eq("seq_documento", Number(id)).maybeSingle();
  if (error || !data) throw new FonteTribunalError("A decisão não foi localizada no acervo do STJ.", 404);
  if (!data.inteiro_teor) {
    throw new FonteTribunalError("O arquivo oficial de dados abertos do STJ não trouxe a íntegra desta decisão. Os metadados continuam disponíveis na pesquisa.", 404);
  }
  const documento = data as DocumentoStj;
  return { decisao: mapearDocumentoStj(documento), html: textoParaHtmlSeguro(data.inteiro_teor) };
}
