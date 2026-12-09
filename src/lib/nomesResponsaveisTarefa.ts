type TarefaComResponsavel = {
  id: string;
  responsavel_id?: string | null;
  responsavel?: { nome?: string | null } | null;
};

/** Mantém todos os responsáveis cadastrados, sem confundi-los com envolvidos. */
export function nomesResponsaveisTarefas<T extends TarefaComResponsavel>(
  tarefas: T[],
  vinculos: { tarefa_id: string; usuario_id: string }[],
  perfis: { id: string; nome: string }[],
): (T & { responsaveis_nomes: string })[] {
  const nomes = new Map(perfis.map(p => [p.id, p.nome]));
  const porTarefa = new Map<string, Set<string>>();
  for (const v of vinculos) {
    if (!porTarefa.has(v.tarefa_id)) porTarefa.set(v.tarefa_id, new Set());
    porTarefa.get(v.tarefa_id)!.add(v.usuario_id);
  }
  return tarefas.map(t => {
    const ids = new Set(porTarefa.get(t.id));
    if (t.responsavel_id) ids.add(t.responsavel_id);
    const lista = [...ids].map(id => nomes.get(id)).filter(Boolean) as string[];
    if (t.responsavel?.nome && (!t.responsavel_id || !nomes.has(t.responsavel_id))) {
      lista.push(t.responsavel.nome);
    }
    return { ...t, responsaveis_nomes: [...new Set(lista)].join(", ") };
  });
}

/**
 * Nomes de responsáveis de uma linha já carregada pela tela.
 * Prioriza a lista consolidada (responsaveis_nomes) e usa o campo legado
 * (responsavel.nome) apenas quando a lista consolidada não existe.
 */
export function nomesResponsaveisDeLinha(item: {
  responsaveis_nomes?: string | null;
  responsavel?: { nome?: string | null } | null;
}): string[] {
  const nomes = String(item.responsaveis_nomes || "")
    .split(",")
    .map(n => n.trim())
    .filter(Boolean);
  if (nomes.length) return [...new Set(nomes)];
  return item.responsavel?.nome ? [item.responsavel.nome] : [];
}