import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Gavel } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { dataSegura } from "@/lib/dataSegura";

/** Audiências às quais esta execução foi vinculada; lida só quando a execução é aberta. */
export function AudienciasDaExecucao({ execucaoId }: { execucaoId: string }) {
  const { data = [], error } = useQuery({
    queryKey: ["audiencias-workflows", "execucao", execucaoId],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("audiencias_workflows")
        .select("audiencia:audiencias_detectadas(id, titulo, tipo_audiencia, data_audiencia)")
        .eq("execucao_id", execucaoId);
      if (error) throw error;
      return (data ?? []).map((x: any) => x.audiencia).filter(Boolean);
    },
  });
  if (error) return <p role="alert" className="text-xs text-destructive">Não foi possível carregar as audiências vinculadas.</p>;
  if (!data.length) return null;
  return (
    <div className="space-y-1" aria-label="Audiências vinculadas">
      <h4 className="text-sm font-medium">Audiências vinculadas</h4>
      {data.map((a: any) => {
        const quando = dataSegura(a.data_audiencia);
        return (
          <Link key={a.id} to={`/painel-controle?item=${a.id}`} className="flex flex-wrap items-center gap-2 text-sm text-primary underline-offset-2 hover:underline">
            <Gavel className="h-4 w-4 shrink-0" />
            <span className="min-w-0 break-words">{a.titulo || a.tipo_audiencia || "Audiência"}</span>
            <span className="text-xs text-muted-foreground">
              {quando ? quando.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "sem data"}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
