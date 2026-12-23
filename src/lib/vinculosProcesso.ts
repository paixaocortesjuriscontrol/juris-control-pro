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

export type ResultadoBuscaVinculo<T> = { candidatos: T[]; aviso: string | null; podeCriar: boolean };

/**
 * Separa os processos que podem ser vinculados e explica por que a busca não trouxe opção:
 * o processo aberto nunca é candidato (um processo não se vincula a ele mesmo).
 */
export function resultadoBuscaVinculo<T extends { id: string }>(encontrados: T[], processoAtualId: string): ResultadoBuscaVinculo<T> {
  const candidatos = encontrados.filter((p) => p.id !== processoAtualId);
  if (candidatos.length) return { candidatos, aviso: null, podeCriar: false };
  if (encontrados.length) {
    return {
      candidatos,
      aviso: "Esse número é o do próprio processo aberto, e um processo não pode ser vinculado a ele mesmo. Busque o número do outro processo.",
      podeCriar: false,
    };
  }
  return {
    candidatos,
    aviso: "Nenhum processo cadastrado com esse número. Se ele ainda não existe no sistema, crie-o já vinculado.",
    podeCriar: true,
  };
}
