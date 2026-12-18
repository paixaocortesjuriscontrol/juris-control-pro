import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ListChecks } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  ROTULO_SITUACAO_ITEM, dataHoraBrasilia, resultadoDoItem, type ItemSaneamento,
} from "@/lib/saneamentoCarteira";

/** Linha da ficha do processo com o último saneamento em que ele entrou. */
export function UltimoSaneamentoProcesso({ processoId }: { processoId: string }) {
  const { data } = useQuery({
    queryKey: ["saneamento-carteira-ultimo", processoId],
    enabled: !!processoId,
    queryFn: async () => {
      const { data: item, error } = await (supabase as any)
        .from("saneamentos_carteira_itens")
        .select("*, saneamento:saneamentos_carteira(id, coordenacao_id, iniciado_por)")
        .eq("processo_id", processoId)
        .not("consultado_em", "is", null)
        .order("consultado_em", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!item) return null;
      let quem = "";
      if (item.saneamento?.iniciado_por) {
        const { data: p } = await (supabase as any).from("profiles_basic").select("nome").eq("id", item.saneamento.iniciado_por).maybeSingle();
        quem = p?.nome ?? "";
      }
      return { item: item as ItemSaneamento & { saneamento: { id: string; coordenacao_id: string } | null }, quem };
    },
  });
  if (!data?.item?.saneamento) return null;
  const { item, quem } = data;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <ListChecks className="h-3.5 w-3.5" />
      <span>
        Último saneamento: {dataHoraBrasilia(item.consultado_em)}{quem ? `, por ${quem}` : ""} — {ROTULO_SITUACAO_ITEM[item.situacao] ?? item.situacao}
        {" "}({resultadoDoItem(item)}{item.divergencias > 0 ? ` · ${item.divergencias} campo(s) divergente(s)` : ""}).
      </span>
      <Link className="text-primary underline-offset-2 hover:underline" to={`/processos/saneamento?coord=${item.saneamento.coordenacao_id}&id=${item.saneamento.id}`}>
        Ver relatório
      </Link>
    </p>
  );
}
