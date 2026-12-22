/** Regras do vínculo opcional entre audiência e workflows (a validação final é do banco). */
export type ExecucaoVinculavel = { id: string; coordenacao_id?: string | null; status?: string | null };

export const SITUACAO_EXECUCAO: Record<string, string> = {
  em_andamento: "Em andamento",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export function situacaoExecucao(status?: string | null) {
  if (!status) return "—";
  return SITUACAO_EXECUCAO[status] ?? status.replace(/_/g, " ");
}

/** O mesmo workflow não entra duas vezes na mesma audiência. */
export function adicionarExecucaoUnica<T extends { id: string }>(lista: T[], execucao: T): T[] {
  return lista.some((e) => e.id === execucao.id) ? lista : [...lista, execucao];
}

/**
 * Só workflows em andamento podem ser vinculados pela busca, e de coordenações
 * que a pessoa acessa (a da audiência sempre conta).
 */
export function erroVinculoAudienciaWorkflow(
  audiencia: { coordenacao_id?: string | null },
  execucao: ExecucaoVinculavel,
  coordenacoesAcessiveis: string[] | "todas" = [],
): string | null {
  if (!audiencia.coordenacao_id) return "Selecione a coordenação da audiência antes de vincular workflows.";
  if (execucao.status && execucao.status !== "em_andamento") return "Só é possível vincular um workflow em andamento.";
  const mesma = execucao.coordenacao_id === audiencia.coordenacao_id;
  const acessivel = coordenacoesAcessiveis === "todas" || (!!execucao.coordenacao_id && coordenacoesAcessiveis.includes(execucao.coordenacao_id));
  if (!mesma && !acessivel) return "O workflow pertence a uma coordenação à qual você não tem acesso.";
  return null;
}

/** O que será gravado ao salvar: vínculos mantidos + iniciados agora, sem repetição. */
export function idsParaSincronizar(selecionados: { id: string }[], iniciados: string[]): string[] {
  return [...new Set([...selecionados.map((e) => e.id), ...iniciados])];
}
