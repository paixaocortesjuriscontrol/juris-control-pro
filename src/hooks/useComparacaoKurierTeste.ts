import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fatiarPeriodo, type DiaComparacao, type ItemComparacao } from "@/lib/comparacaoKurierTeste";

const CHAVE = "comparacao-kurier-teste";
const db = supabase as any;

const COLUNAS_ITEM =
  "id, data, lado, termo, tribunal, processo, id_djen, id_kurier, id_djen_candidato, categoria, motivo, acao_sugerida, logins, entregue_em, onde_termo, trecho, tipo_publicacao, termo_relacionado, conferencia_manual, observacao, conferido_em";

async function lerItens(lado: "kurier" | "teste", de: string, ate: string): Promise<ItemComparacao[]> {
  const todos: ItemComparacao[] = [];
  for (let ini = 0; ; ini += 1000) {
    const { data, error } = await db
      .from("comparacoes_kurier_teste_itens")
      .select(COLUNAS_ITEM)
      .eq("lado", lado)
      .gte("data", de)
      .lte("data", ate)
      .order("data")
      .order("termo")
      .order("id")
      .range(ini, ini + 999);
    if (error) throw error;
    todos.push(...((data ?? []) as ItemComparacao[]));
    if (!data || data.length < 1000) break;
  }
  return todos;
}

/** Resultado diário desde `desde` (inclui o histórico usado no veredito). */
export function useDiasComparacao(desde: string, ate: string) {
  return useQuery({
    queryKey: [CHAVE, "dias", desde, ate],
    queryFn: async () => {
      const { data, error } = await db
        .from("comparacoes_kurier_teste")
        .select("data, totais, por_termo, por_tribunal, outro_termo, sem_base, origem, atualizado_em")
        .gte("data", desde)
        .lte("data", ate)
        .order("data");
      if (error) throw error;
      return (data ?? []) as DiaComparacao[];
    },
  });
}

export function useItensComparacao(lado: "kurier" | "teste", de: string, ate: string) {
  return useQuery({
    queryKey: [CHAVE, "itens", lado, de, ate],
    queryFn: () => lerItens(lado, de, ate),
  });
}

export function useConfigComparacao() {
  return useQuery({
    queryKey: [CHAVE, "config"],
    queryFn: async () => {
      const { data, error } = await db.from("comparacao_kurier_teste_config").select("dias_para_liberar, minimo_publicacoes").maybeSingle();
      if (error) throw error;
      return { dias: Number(data?.dias_para_liberar ?? 10), minimo: Number(data?.minimo_publicacoes ?? 20) };
    },
  });
}

/** Refaz a comparação do período, em fatias de até 7 dias. */
export function useAtualizarComparacao(aoAvancar?: (feitas: number, total: number) => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ de, ate }: { de: string; ate: string }) => {
      const fatias = fatiarPeriodo(de, ate);
      for (let i = 0; i < fatias.length; i++) {
        aoAvancar?.(i, fatias.length);
        const { error } = await db.rpc("atualizar_comparacao_kurier_teste", { p_de: fatias[i].de, p_ate: fatias[i].ate });
        if (error) throw error;
      }
      aoAvancar?.(fatias.length, fatias.length);
      await qc.invalidateQueries({ queryKey: [CHAVE] });
    },
  });
}

export function useSalvarConferencia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: { id: string; conferencia_manual: string | null; observacao: string | null; userId: string | null }) => {
      const marcado = !!p.conferencia_manual || !!p.observacao;
      const { data, error } = await db
        .from("comparacoes_kurier_teste_itens")
        .update({
          conferencia_manual: p.conferencia_manual,
          observacao: p.observacao,
          conferido_por: marcado ? p.userId : null,
          conferido_em: marcado ? new Date().toISOString() : null,
        })
        .eq("id", p.id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("A conferência não foi gravada. Esta linha pode ter saído da lista na última atualização.");
      await qc.invalidateQueries({ queryKey: [CHAVE] });
    },
  });
}

export function useSalvarDiasParaLiberar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ dias, minimo, userId }: { dias: number; minimo: number; userId: string | null }) => {
      const { data, error } = await db
        .from("comparacao_kurier_teste_config")
        .update({ dias_para_liberar: dias, minimo_publicacoes: minimo, updated_at: new Date().toISOString(), updated_by: userId })
        .eq("id", true)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("A regra não foi gravada.");
      await qc.invalidateQueries({ queryKey: [CHAVE] });
    },
  });
}
