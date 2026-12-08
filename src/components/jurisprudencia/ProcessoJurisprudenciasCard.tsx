import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Landmark, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { dataBr, tituloCaso } from "@/lib/jurisprudenciaTst";

/** Decisões do TST vinculadas a este processo (salvas na tela Jurisprudência TST). */
export function ProcessoJurisprudenciasCard({ processoId }: { processoId: string }) {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["processo-jurisprudencias", processoId],
    queryFn: async () => {
      const { data, error } = await (supabase.from as any)("processo_jurisprudencias")
        .select("id,numero_formatado,orgao_judicante,relator,dta_julgamento,dta_publicacao,ementa,observacao,created_at")
        .eq("processo_id", processoId).order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });
  const remover = async (id: string) => {
    const { error } = await (supabase.from as any)("processo_jurisprudencias").delete().eq("id", id);
    if (error) { toast.error("Não foi possível remover: " + error.message); return; }
    await qc.invalidateQueries({ queryKey: ["processo-jurisprudencias", processoId] });
    toast.success("Jurisprudência removida do processo");
  };
  return (
    <Card className="mt-4">
      <CardHeader className="pb-2 flex-row items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2"><Landmark className="h-4 w-4" />Jurisprudências do TST ({data.length})</CardTitle>
        <Button asChild size="sm" variant="outline"><Link to="/jurisprudencia-tst">Pesquisar</Link></Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {data.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma decisão vinculada. Use "Vincular a processo" na tela Jurisprudência TST.</p>}
        {data.map((j) => (
          <div key={j.id} className="rounded border p-3 text-sm space-y-1">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-medium">{j.numero_formatado}</div>
                <div className="text-xs text-muted-foreground">
                  {[j.orgao_judicante, j.relator ? `Min. ${tituloCaso(j.relator)}` : null, j.dta_publicacao ? `publicado em ${dataBr(j.dta_publicacao)}` : null].filter(Boolean).join(" · ")}
                </div>
              </div>
              <Button size="icon" variant="ghost" aria-label="Remover" onClick={() => remover(j.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
            {j.observacao && <p className="italic">{j.observacao}</p>}
            <p className="line-clamp-4 text-muted-foreground whitespace-pre-line">{j.ementa}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
