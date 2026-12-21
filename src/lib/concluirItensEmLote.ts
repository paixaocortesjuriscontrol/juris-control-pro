import { supabase } from "@/integrations/supabase/client";
import { getItemRawId } from "@/hooks/useItensComAtividades";
import { parseOcorrenciaId, salvarBaixaOcorrencia } from "@/lib/baixaOcorrencia";
import { gravarComRecuo, separarItensParaConclusao, type ItemConclusaoLote } from "@/lib/planoConclusaoLote";

export type { ItemConclusaoLote } from "@/lib/planoConclusaoLote";

const ENCERRADAS_SQL = "(cumprido,cancelado,cancelado_oculto,protocolado,baixado,tratado,verificado,concluido_sem_sucesso)";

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
  const eventos = new Map<string, ItemConclusaoLote>();
  const audiencias = new Map<string, ItemConclusaoLote>();
  const ocorrencias: { origem: "tarefa" | "evento"; itemId: string; dataOcorrencia: string; item: ItemConclusaoLote }[] = [];

  for (const item of abertos) {
    const { rawId, dataOcorrencia } = parseOcorrenciaId(String(item.id));
    if (dataOcorrencia && (item.origem === "tarefa" || item.tipo === "evento")) {
      ocorrencias.push({ origem: item.origem === "tarefa" ? "tarefa" : "evento", itemId: rawId, dataOcorrencia, item });
    } else if (item.tipo === "audiencia") {
      audiencias.set(getItemRawId(String(item.id)), item);
    } else if (item.tipo === "evento") {
      eventos.set(rawId, item);
    } else if (item.origem === "tarefa") {
      tarefas.set(rawId, item);
    }
  }

  let concluidos = 0;
  const semPermissao: ItemConclusaoLote[] = [];

  const dadosTarefa = { status: "cumprido" as const, data_cumprimento: agora, updated_at: agora };
  const rTarefas = await gravarComRecuo(
    [...tarefas.keys()],
    // Guarda no banco: mesmo que a tela mande um item já encerrado, ele não é alterado.
    async (ids) => await supabase.from("tarefas").update(dadosTarefa).in("id", ids).not("status", "in", ENCERRADAS_SQL),
    async (id) => await supabase.from("tarefas").update(dadosTarefa).eq("id", id).not("status", "in", ENCERRADAS_SQL),
  );
  concluidos += rTarefas.ok.length;
  for (const id of rTarefas.semPermissao) semPermissao.push(tarefas.get(id)!);

  const dadosEvento = { status: "concluido", concluido_em: agora, updated_at: agora };
  const rEventos = await gravarComRecuo(
    [...eventos.keys()],
    async (ids) => await supabase.from("eventos_agenda").update(dadosEvento).in("id", ids),
    async (id) => await supabase.from("eventos_agenda").update(dadosEvento).eq("id", id),
  );
  concluidos += rEventos.ok.length;
  for (const id of rEventos.semPermissao) semPermissao.push(eventos.get(id)!);

  const rAudiencias = await gravarComRecuo(
    [...audiencias.keys()],
    async (ids) => await supabase.from("audiencias_detectadas").update(dadosEvento).in("id", ids),
    async (id) => await supabase.from("audiencias_detectadas").update(dadosEvento).eq("id", id),
  );
  concluidos += rAudiencias.ok.length;
  for (const id of rAudiencias.semPermissao) semPermissao.push(audiencias.get(id)!);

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
