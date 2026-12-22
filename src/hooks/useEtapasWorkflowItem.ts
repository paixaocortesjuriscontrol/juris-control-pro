import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { getItemRawId } from "@/hooks/useItensComAtividades";
import { comporEtapasWorkflow } from "@/lib/etapasWorkflowItem";

/** Agrupa vínculos e execuções das linhas montadas juntas, sem cache global de dados. */
function leitorEmLotes<T>(consultar: (ids: string[]) => Promise<Map<string, T>>) {
  let pendentes: { id: string; resolve: (value: T | null) => void; reject: (error: unknown) => void }[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (id: string): Promise<T | null> => new Promise((resolve, reject) => {
    pendentes.push({ id, resolve, reject });
    if (timer) return;
    timer = setTimeout(async () => {
      const pedidos = pendentes;
      pendentes = [];
      timer = undefined;
      const ids = [...new Set(pedidos.map((p) => p.id))];
      for (let i = 0; i < ids.length; i += 100) {
        const lote = ids.slice(i, i + 100);
        const interessados = pedidos.filter((p) => lote.includes(p.id));
        try {
          const dados = await consultar(lote);
          interessados.forEach((p) => p.resolve(dados.get(p.id) ?? null));
        } catch (error) {
          interessados.forEach((p) => p.reject(error));
        }
      }
    }, 20);
  });
}

const buscarVinculo = leitorEmLotes<string>(async (ids) => {
  const { data, error } = await supabase.from("workflow_execucao_etapas")
    .select("item_id, execucao_id, created_at").in("item_id", ids).order("created_at", { ascending: false });
  if (error) throw error;
  const mapa = new Map<string, string>();
  for (const etapa of data ?? []) {
    if (etapa.item_id && !mapa.has(etapa.item_id)) mapa.set(etapa.item_id, etapa.execucao_id);
  }
  return mapa;
});

const buscarResumo = leitorEmLotes(async (ids) => {
  const { data: execucoes, error } = await supabase.from("workflow_execucoes")
    .select("id, status, workflow_id, workflows(nome)").in("id", ids);
  if (error) throw error;
  const workflows = [...new Set((execucoes ?? []).map((exec) => exec.workflow_id))];
  const resumo = new Map<string, { nome: string; status: string; linhas: ReturnType<typeof comporEtapasWorkflow> }>();
  if (!workflows.length) return resumo;
  // Pagina etapas: vários fluxos podem somar mais que o limite de linhas do banco.
  async function lerEtapas<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
    const linhas: T[] = [];
    for (let from = 0; ; from += 1000) {
      const res = await query(from, from + 999);
      if (res.error) throw res.error;
      linhas.push(...(res.data ?? []));
      if ((res.data?.length ?? 0) < 1000) return linhas;
    }
  }
  const [modelo, realizadas] = await Promise.all([
    lerEtapas((from, to) => supabase.from("workflow_etapas").select("id, titulo, ordem, workflow_id").in("workflow_id", workflows).order("id").range(from, to)),
    lerEtapas((from, to) => supabase.from("workflow_execucao_etapas").select("id, etapa_id, item_id, status, sucesso, ordem, execucao_id").in("execucao_id", ids).order("id").range(from, to)),
  ]);
  for (const exec of execucoes ?? []) {
    resumo.set(exec.id, { nome: exec.workflows?.nome ?? "Workflow", status: exec.status,
      linhas: comporEtapasWorkflow(modelo.filter((e) => e.workflow_id === exec.workflow_id), realizadas.filter((e) => e.execucao_id === exec.id)) });
  }
  return resumo;
});

export function useEtapasWorkflowItem(itemId: string) {
  const { user } = useAuth();
  const id = getItemRawId(itemId);
  const vinculo = useQuery({
    queryKey: ["workflow-etapas-do-item", user?.id, id],
    enabled: !!id,
    staleTime: 30_000,
    queryFn: () => buscarVinculo(id),
  });
  const etapas = useQuery({
    queryKey: ["workflow-execucao-etapas", "resumo-item", user?.id, vinculo.data],
    enabled: !!vinculo.data,
    staleTime: 30_000,
    queryFn: async () => {
      if (!vinculo.data) return null;
      return buscarResumo(vinculo.data);
    },
  });
  return { data: etapas.data, isLoading: vinculo.isLoading || (!!vinculo.data && etapas.isLoading), error: vinculo.error || etapas.error };
}

/** Etapas de uma execução conhecida (somente leitura, não avança o fluxo). */
export function useEtapasWorkflowExecucao(execucaoId?: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["workflow-execucao-etapas", "resumo-item", user?.id, execucaoId],
    enabled: !!execucaoId,
    staleTime: 30_000,
    queryFn: () => buscarResumo(execucaoId!),
  });
}
