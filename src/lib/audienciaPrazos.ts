export type ContextoAudienciaPrazo = { coordenacao_id?: string | null; processo_id?: string | null };
export type PrazoVinculavel = ContextoAudienciaPrazo & { id: string; tipo_registro?: string | null; tipo_tarefa?: string | null };
export function erroVinculoAudienciaPrazo(a: ContextoAudienciaPrazo, p: PrazoVinculavel): string | null {
  if ((p.tipo_registro || '').toUpperCase() !== 'PRAZO' && !(p.tipo_tarefa || '').toUpperCase().startsWith('PRAZO')) return 'Selecione uma atividade do tipo prazo.';
  if (!a.coordenacao_id || a.coordenacao_id !== p.coordenacao_id) return 'O prazo deve pertencer à mesma coordenação da audiência.';
  if (p.processo_id && p.processo_id !== a.processo_id) return 'O prazo pertence a outro processo.';
  return null;
}
export function adicionarPrazoUnico<T extends { id: string }>(lista: T[], prazo: T): T[] {
  return lista.some(p => p.id === prazo.id) ? lista : [...lista, prazo];
}
