import { ItemCalendarioResponsabilidade } from "@/components/minhas-responsabilidades/ItemCalendarioResponsabilidade";

interface Props {
  tarefa: any | null;
  processo: any;
  onClose: () => void;
  onUpdate: () => void | Promise<void>;
  onItemChange: (item: any) => void;
}

/** A mesma ficha do Painel, preservando o registro/ocorrência clicado no processo. */
export function FichaTarefaProcesso({ tarefa, processo, onClose, onUpdate, onItemChange }: Props) {
  const item = tarefa ? {
    ...tarefa,
    origem: "tarefa",
    tipo: String(tarefa.tipo_tarefa ?? "").trim().toUpperCase() === "PRAZO" ? "prazo" : "tarefa",
    data_inicio: tarefa.data_inicio ?? tarefa.data_vencimento ?? tarefa.data_prevista ?? tarefa.data_fatal ?? tarefa.created_at,
    processo_id: tarefa.processo_id ?? processo?.id ?? null,
    processo: tarefa.processo ?? processo ?? null,
  } : null;
  return <ItemCalendarioResponsabilidade item={item} onClose={onClose} onUpdate={onUpdate} onItemChange={onItemChange} />;
}