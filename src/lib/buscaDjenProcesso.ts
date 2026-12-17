/**
 * Busca por processo no DJEN Termos cadastrada pela ficha do processo.
 * O "indicador" da ficha é derivado das buscas existentes (tipo = processo com
 * o mesmo número), nunca gravado no processo, para não divergir do DJEN Termos.
 */
export interface BuscaDjenProcesso {
  id: string;
  coordenacao_id: string | null;
  ativo: boolean;
  arquivado: boolean;
  tribunais: string[] | null;
  descricao?: string | null;
}

export const DESCRICAO_BUSCA_FICHA = "FICHA DO PROCESSO";

const soDigitos = (v: unknown) => String(v ?? "").replace(/\D/g, "");

/** Número no formato usado pelo DJEN Termos; null quando não é CNJ completo. */
export function numeroCnjParaBusca(numero: unknown): string | null {
  const d = soDigitos(numero);
  if (d.length !== 20) return null;
  return `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16, 20)}`;
}

/** Formas em que o número pode ter sido gravado em `termo_busca`. */
export function variantesTermoBusca(numero: unknown): string[] {
  const mascarado = numeroCnjParaBusca(numero);
  if (!mascarado) return [];
  return [mascarado, soDigitos(numero)];
}

const UF_TJ = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DFT", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SE", "SP", "TO",
];

/** Tribunal de origem indicado pelo próprio número CNJ (J.TR), para pré-marcar. */
export function tribunalSugeridoDoCnj(numero: unknown): string | null {
  const d = soDigitos(numero);
  if (d.length !== 20) return null;
  const j = d[13];
  const tr = Number(d.slice(14, 16));
  if (j === "5") return tr === 0 ? "TST" : tr <= 24 ? `TRT${tr}` : null;
  if (j === "8") return tr >= 1 && tr <= 27 ? `TJ${UF_TJ[tr - 1]}` : null;
  if (j === "4") return tr >= 1 && tr <= 6 ? `TRF${tr}` : null;
  if (j === "1") return "STF";
  if (j === "3") return "STJ";
  return null;
}

export const buscaEstaLigada = (b: Pick<BuscaDjenProcesso, "ativo" | "arquivado">) =>
  !!b.ativo && !b.arquivado;

/** Indicador da ficha: ligado quando existe ao menos uma busca ativa do número. */
export const indicadorBuscaLigado = (buscas: BuscaDjenProcesso[]) => buscas.some(buscaEstaLigada);

export type PlanoCadastroBusca =
  | { acao: "criar"; tribunais: string[] }
  | { acao: "atualizar"; id: string; tribunais: string[]; religar: boolean }
  | { acao: "arquivada"; id: string };

/**
 * Nunca cria busca repetida do mesmo número na mesma coordenação: junta os
 * tribunais na existente e a religa; busca arquivada só o administrador reabre.
 */
export function planejarCadastroBusca(
  existentes: BuscaDjenProcesso[],
  coordenacaoId: string,
  tribunais: string[],
): PlanoCadastroBusca {
  const escolhidos = Array.from(new Set(tribunais.filter(Boolean)));
  const daCoord = existentes.filter((b) => b.coordenacao_id === coordenacaoId);
  const utilizavel = daCoord.find((b) => buscaEstaLigada(b)) || daCoord.find((b) => !b.arquivado);
  if (utilizavel) {
    return {
      acao: "atualizar",
      id: utilizavel.id,
      tribunais: Array.from(new Set([...(utilizavel.tribunais || []), ...escolhidos])),
      religar: !utilizavel.ativo,
    };
  }
  if (daCoord.length > 0) return { acao: "arquivada", id: daCoord[0].id };
  return { acao: "criar", tribunais: escolhidos };
}

interface PubBasica {
  id: string;
  id_djen?: string | null;
  dedup_key?: string | null;
  hash_conteudo?: string | null;
  data_publicacao?: string | null;
}

/** Junta as publicações antigas da ficha com as das buscas por processo, sem repetir. */
export function mesclarPublicacoesProcesso<A extends PubBasica, B extends PubBasica>(
  daFicha: A[],
  dasBuscas: B[],
): Array<(A & { origem_tabela: "processo" }) | (B & { origem_tabela: "termo" })> {
  const vistos = new Set<string>();
  const chaves = (p: PubBasica) =>
    [p.id_djen && `d:${p.id_djen}`, p.dedup_key && `k:${p.dedup_key}`, p.hash_conteudo && `h:${p.hash_conteudo}`].filter(
      Boolean,
    ) as string[];
  const saida: any[] = [];
  const incluir = (p: PubBasica, origem: "processo" | "termo") => {
    const ks = chaves(p);
    if (ks.some((k) => vistos.has(k))) return;
    ks.forEach((k) => vistos.add(k));
    saida.push({ ...p, origem_tabela: origem });
  };
  daFicha.forEach((p) => incluir(p, "processo"));
  dasBuscas.forEach((p) => incluir(p, "termo"));
  return saida.sort((a, b) => String(b.data_publicacao || "").localeCompare(String(a.data_publicacao || "")));
}
