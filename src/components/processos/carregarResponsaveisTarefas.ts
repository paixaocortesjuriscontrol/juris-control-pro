import { supabase } from "@/integrations/supabase/client";
import { nomesResponsaveisTarefas } from "@/lib/nomesResponsaveisTarefa";

/** Lê somente nomes e vínculos dos registros já permitidos pela consulta da tela. */
export async function carregarResponsaveisTarefas<T extends { id: string; responsavel_id?: string | null }>(tarefas: T[]) {
  const lerLotes = async (ids: string[], buscar: (lote: string[]) => PromiseLike<{ data: any[] | null; error: any }>) => {
    const linhas: any[] = [];
    for (let i = 0; i < ids.length; i += 150) {
      const { data, error } = await buscar(ids.slice(i, i + 150));
      if (error) throw error;
      linhas.push(...(data || []));
    }
    return linhas;
  };
  const vinculos = await lerLotes([...new Set(tarefas.map(t => t.id))], ids =>
    supabase.from("tarefa_responsaveis").select("tarefa_id, usuario_id").in("tarefa_id", ids));
  const ids = [...new Set([
    ...tarefas.map(t => t.responsavel_id),
    ...vinculos.map(v => v.usuario_id),
  ].filter(Boolean))] as string[];
  const perfis = await lerLotes(ids, lote =>
    supabase.from("profiles_basic").select("id, nome").in("id", lote));
  return nomesResponsaveisTarefas(tarefas, vinculos, perfis);
}