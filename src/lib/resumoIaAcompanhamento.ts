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

function normalizarTextoMovimentacao(texto: string): string {
  return String(texto ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

const PALAVRAS_FORMAIS = new Set([
  "aos", "as", "ao", "com", "da", "das", "de", "do", "dos", "e", "em", "foi",
  "foram", "na", "nas", "no", "nos", "os", "ou", "para", "pela", "pelas", "pelo",
  "pelos", "por", "processo", "que", "se", "um", "uma",
]);

function palavrasChave(texto: string): Set<string> {
  return new Set(
    normalizarTextoMovimentacao(texto)
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter((p) => p.length > 2 && !PALAVRAS_FORMAIS.has(p)),
  );
}

/** Mesma regra do servidor: não exibir paráfrase de andamento já autoexplicativo. */
export function resumoAgregaInformacao(conteudoOriginal?: string | null, resumo?: string | null): boolean {
  const original = String(conteudoOriginal ?? "").trim();
  const textoResumo = String(resumo ?? "").trim();
  if (!original || textoResumo.length < 8) return false;

  const originalNormalizado = normalizarTextoMovimentacao(original).replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  const resumoNormalizado = normalizarTextoMovimentacao(textoResumo).replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  if (!originalNormalizado || !resumoNormalizado) return false;
  if (originalNormalizado === resumoNormalizado || resumoNormalizado.includes(originalNormalizado)) return false;

  const palavrasOriginal = palavrasChave(original);
  const palavrasResumo = palavrasChave(textoResumo);
  if (palavrasOriginal.size === 0) return false;
  const comuns = [...palavrasOriginal].filter((p) => palavrasResumo.has(p)).length;
  const cobertura = comuns / palavrasOriginal.size;
  if (original.length <= 180 && cobertura >= 0.6) return false;
  if (textoResumo.length >= original.length * 0.85 && cobertura >= 0.85) return false;
  return true;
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
