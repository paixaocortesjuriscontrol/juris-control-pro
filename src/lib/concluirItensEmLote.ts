import { supabase } from "@/integrations/supabase/client";
import { getItemRawId } from "@/hooks/useItensComAtividades";
import { parseOcorrenciaId, salvarBaixaOcorrencia } from "@/lib/baixaOcorrencia";
import { gravarComRecuo, separarItensParaConclusao, type ItemConclusaoLote } from "@/lib/planoConclusaoLote";

export type { ItemConclusaoLote } from "@/lib/planoConclusaoLote";

export type ResultadoConclusaoLote = {
  concluidos: number;
  /** Já estavam concluídos, protocolados, baixados ou cancelados: não foram alterados. */
  ignorados: ItemConclusaoLote[];
  /** O banco recusou por falta de permissão: ficaram como estavam. */
  semPermissao: ItemConclusaoLote[];
};

/**
 * Conclui tarefas, eventos e audiências em aberto, respeitando a baixa individual
 * das recorrências. Item sem permissão não derruba o lote: os demais são concluídos.
 */
export async function concluirItensEmLote(itens: ItemConclusaoLote[]): Promise<ResultadoConclusaoLote> {
  const agora = new Date().toISOString();
  const { abertos, ignorados } = separarItensParaConclusao(itens);
  const tarefas = new Map<string, ItemConclusaoLote>();
  const eventoIds: string[] = [];
  const audienciaIds: string[] = [];
  const ocorrencias: { origem: "tarefa" | "evento"; itemId: string; dataOcorrencia: string; item: ItemConclusaoLote }[] = [];

  for (const item of abertos) {
    const { rawId, dataOcorrencia } = parseOcorrenciaId(String(item.id));
    if (dataOcorrencia && (item.origem === "tarefa" || item.tipo === "evento")) {
      ocorrencias.push({ origem: item.origem === "tarefa" ? "tarefa" : "evento", itemId: rawId, dataOcorrencia, item });
    } else if (item.tipo === "audiencia") {
      audienciaIds.push(getItemRawId(String(item.id)));
    } else if (item.tipo === "evento") {
      eventoIds.push(rawId);
    } else if (item.origem === "tarefa") {
      tarefas.set(rawId, item);
    }
  }

  let concluidos = 0;
  const semPermissao: ItemConclusaoLote[] = [];

  const dadosTarefa = { status: "cumprido" as const, data_cumprimento: agora, updated_at: agora };
  const rTarefas = await gravarComRecuo(
    [...tarefas.keys()],
    async (ids) => await supabase.from("tarefas").update(dadosTarefa).in("id", ids),
    async (id) => await supabase.from("tarefas").update(dadosTarefa).eq("id", id),
  );
  concluidos += rTarefas.ok.length;
  for (const id of rTarefas.semPermissao) semPermissao.push(tarefas.get(id)!);

  if (eventoIds.length) {
    const { error } = await supabase
      .from("eventos_agenda")
      .update({ status: "concluido", concluido_em: agora, updated_at: agora })
      .in("id", eventoIds);
    if (error) throw error;
    concluidos += eventoIds.length;
  }
  if (audienciaIds.length) {
    const { error } = await supabase
      .from("audiencias_detectadas")
      .update({ status: "concluido", concluido_em: agora, updated_at: agora })
      .in("id", audienciaIds);
    if (error) throw error;
    concluidos += audienciaIds.length;
  }

  if (ocorrencias.length) {
    const { data: auth } = await supabase.auth.getUser();
    const userId = auth.user?.id ?? null;
    for (const ocorrencia of ocorrencias) {
      // Mesma conferência da baixa individual: a ocorrência não passa pela trava da tabela de tarefas.
      if (ocorrencia.origem === "tarefa" && userId) {
        const { data: pode } = await (supabase.rpc as any)("pode_alterar_situacao_item", {
          _user: userId, _tarefa: ocorrencia.itemId, _status: "cumprido",
        });
        if (pode === false) { semPermissao.push(ocorrencia.item); continue; }
      }
      await salvarBaixaOcorrencia({
        origem: ocorrencia.origem,
        itemId: ocorrencia.itemId,
        dataOcorrencia: ocorrencia.dataOcorrencia,
        status: ocorrencia.origem === "tarefa" ? "cumprido" : "concluido",
        observacao: null,
        userId,
      });
      concluidos++;
    }
  }

  return { concluidos, ignorados, semPermissao };
}
