/** Resumo das movimentações com IA no Acompanhamento Especial (regras da tela). */

export type ModoIaAcompanhamento = "por_processo" | "todos";

export const CATEGORIAS_MOVIMENTACAO = [
  "decisao", "intimacao", "transito_em_julgado", "baixa", "prazo", "outra",
] as const;
export type CategoriaMovimentacao = (typeof CATEGORIAS_MOVIMENTACAO)[number];

export const ROTULO_CATEGORIA_MOVIMENTACAO: Record<CategoriaMovimentacao, string> = {
  decisao: "Decisão",
  intimacao: "Intimação",
  transito_em_julgado: "Trânsito em julgado",
  baixa: "Baixa",
  prazo: "Prazo",
  outra: "Outra",
};

export function rotuloCategoria(categoria: string | null | undefined): string | null {
  return (ROTULO_CATEGORIA_MOVIMENTACAO as Record<string, string>)[String(categoria ?? "")] ?? null;
}

/** A IA vale quando a coordenação ligou para todos ou quando o processo foi escolhido. */
export function iaValeNoProcesso(modo: string | null | undefined, opcaoProcesso: unknown): boolean {
  return modo === "todos" || opcaoProcesso === true;
}

/** Na forma "todos" a opção do processo fica travada: quem decide é a coordenação. */
export function opcaoProcessoTravada(modo: string | null | undefined): boolean {
  return modo === "todos";
}

/** Lotes pequenos: o servidor consulta no máximo 4 processos por chamada. */
export const TAMANHO_LOTE_SANEAMENTO = 4;

export function dividirEmLotes<T>(itens: T[], tamanho = TAMANHO_LOTE_SANEAMENTO): T[][] {
  const lotes: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) lotes.push(itens.slice(i, i + tamanho));
  return lotes;
}
