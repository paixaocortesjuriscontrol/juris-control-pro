import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { variantesTermoBusca, type BuscaDjenProcesso } from "@/lib/buscaDjenProcesso";

export const chaveBuscasDjenProcesso = (numero: unknown) => [
  "buscas-djen-processo",
  String(numero ?? "").replace(/\D/g, ""),
];

export async function carregarBuscasDjenProcesso(numero: unknown): Promise<BuscaDjenProcesso[]> {
  const variantes = variantesTermoBusca(numero);
  if (variantes.length === 0) return [];
  const { data, error } = await supabase
    .from("monitoramentos_djen")
    .select("id, coordenacao_id, ativo, arquivado, tribunais, descricao")
    .eq("tipo", "processo")
    .in("termo_busca", variantes)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data || []) as BuscaDjenProcesso[];
}

/** Buscas por processo do DJEN Termos que a pessoa pode ver para este número. */
export function useBuscasDjenProcesso(numero: unknown) {
  return useQuery({
    queryKey: chaveBuscasDjenProcesso(numero),
    enabled: variantesTermoBusca(numero).length > 0,
    queryFn: () => carregarBuscasDjenProcesso(numero),
  });
}
