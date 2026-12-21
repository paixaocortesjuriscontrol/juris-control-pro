import { supabase } from "@/integrations/supabase/client";
import { buscarBaixaOcorrencia, removerBaixaOcorrencia, salvarBaixaOcorrencia } from "@/lib/baixaOcorrencia";
import { isItemTratado } from "@/components/shared/TratadoCheck";
import type { GravadorDesfazer } from "@/lib/desfazerConclusaoLote";

const TABELA = { tarefa: "tarefas", evento: "eventos_agenda", audiencia: "audiencias_detectadas" } as const;

/** Restauração real: só altera a linha que ainda tem a situação e o carimbo gravados pelo lote. */
export const gravadorDesfazerBanco: GravadorDesfazer = {
  async restaurar(alvo, ids, anterior, carimbo) {
    const agora = new Date().toISOString();
    if (alvo === "audiencia") {
      // Audiência não guarda data de conclusão: a conferência é só pela situação.
      return await (supabase.from("audiencias_detectadas") as any)
        .update({ status: anterior.status, updated_at: agora })
        .in("id", ids).eq("status", "concluido").select("id");
    }
    const ehTarefa = alvo === "tarefa";
    const campoData = ehTarefa ? "data_cumprimento" : "concluido_em";
    return await (supabase.from(TABELA[alvo]) as any)
      .update({ status: anterior.status, [campoData]: anterior.data, updated_at: agora })
      .in("id", ids)
      .eq("status", ehTarefa ? "cumprido" : "concluido")
      .eq(campoData, carimbo)
      .select("id");
  },
  async restaurarOcorrencia(item) {
    if (!item.origem || !item.dataOcorrencia) return false;
    const params = { origem: item.origem, itemId: item.id, dataOcorrencia: item.dataOcorrencia };
    const atual: any = await buscarBaixaOcorrencia(params);
    if (!atual || !isItemTratado({ status: atual.status } as any)) return false;
    if (item.baixaAnterior) {
      const { data: auth } = await supabase.auth.getUser();
      await salvarBaixaOcorrencia({ ...params, status: item.baixaAnterior.status, observacao: item.baixaAnterior.observacao, userId: auth.user?.id ?? null });
    } else {
      await removerBaixaOcorrencia(params);
    }
    return true;
  },
};
