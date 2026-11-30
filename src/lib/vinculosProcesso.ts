export const TIPOS_VINCULO_PROCESSO = [
  "Agravo de Instrumento",
  "Cumprimento de Sentença",
  "Apenso",
  "Recurso",
  "Incidente",
  "Execução",
  "Embargos",
  "Outro",
] as const;

export type DirecaoVinculo = "principal_de" | "vinculado_a";

/** Do ponto de vista do processo aberto: é o principal (origem) ou o vinculado. */
export function direcaoVinculo(processoAtualId: string, origemId: string): DirecaoVinculo {
  return processoAtualId === origemId ? "principal_de" : "vinculado_a";
}

/** O tipo "Outro" exige descrição; os demais aceitam descrição opcional. */
export function vinculoValido(tipo: string, descricao: string): boolean {
  if (!tipo) return false;
  if (tipo === "Outro") return descricao.trim().length > 0;
  return true;
}
