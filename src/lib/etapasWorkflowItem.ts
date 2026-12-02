export interface EtapaModeloItem {
  id: string;
  titulo: string;
  ordem: number;
  dias_previsto?: number | null;
}

export interface EtapaExecucaoItem {
  id: string;
  etapa_id: string | null;
  item_id: string | null;
  status: string;
  sucesso?: boolean | null;
  ordem: number;
}

/** Mantém o histórico executado mesmo quando uma etapa saiu do modelo. */
export function comporEtapasWorkflow(modelo: EtapaModeloItem[], executadas: EtapaExecucaoItem[]) {
  const porEtapa = new Map(modelo.map((etapa) => [etapa.id, etapa]));
  const linhas: { id: string; titulo: string; ordem: number; exec: EtapaExecucaoItem | null }[] = executadas.map((exec) => ({
    id: exec.id,
    titulo: (exec.etapa_id && porEtapa.get(exec.etapa_id)?.titulo) || `Etapa ${exec.ordem}`,
    ordem: exec.ordem,
    exec,
  }));
  const realizadas = new Set(executadas.map((exec) => exec.etapa_id));
  for (const etapa of modelo) {
    if (!realizadas.has(etapa.id)) linhas.push({ id: etapa.id, titulo: etapa.titulo, ordem: etapa.ordem, exec: null });
  }
  return linhas.sort((a, b) => a.ordem - b.ordem);
}

export function situacaoEtapaWorkflow(exec?: EtapaExecucaoItem | null) {
  if (!exec) return "Não iniciada";
  if (exec.status === "concluida") return exec.sucesso === false ? "Concluída sem sucesso" : "Cumprida";
  return ({ pendente: "Aguardando", materializada: "Em andamento", cancelada: "Cancelada" } as Record<string, string>)[exec.status] ?? exec.status.replace(/_/g, " ");
}