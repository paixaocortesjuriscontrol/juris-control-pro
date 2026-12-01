import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const CORES_SITUACAO_QUERY_KEY = ["cores-situacoes-coordenacoes"];

/** Mapa coordenacao_id → { status: corKey }. Uma leitura, guardada por 10 min. */
export function useCoresSituacaoCoordenacoes() {
  const { data } = useQuery({
    queryKey: CORES_SITUACAO_QUERY_KEY,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("coordenacoes").select("id, cores_situacoes" as any);
      if (error) throw error;
      const mapa: Record<string, Record<string, string>> = {};
      for (const r of (data as any[]) ?? []) mapa[r.id] = (r.cores_situacoes ?? {}) as Record<string, string>;
      return mapa;
    },
  });
  return data ?? {};
}
