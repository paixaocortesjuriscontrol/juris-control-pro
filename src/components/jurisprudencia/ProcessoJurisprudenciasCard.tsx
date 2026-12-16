import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Landmark, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { dataBr, tituloCaso } from "@/lib/jurisprudenciaTst";
import { DecisaoTribunal } from "@/lib/jurisprudenciaTribunais";

/** Decisões do TST e dos demais tribunais vinculadas a este processo, mantidas em origens independentes. */
export function ProcessoJurisprudenciasCard({ processoId }: { processoId: string }) {
  const qc = useQueryClient();
  const { data: tst = [] } = useQuery({
    queryKey: ["processo-jurisprudencias", processoId],
    queryFn: async () => {
      const { data, error } = await (supabase.from as any)("processo_jurisprudencias")
        .select("id,numero_formatado,orgao_judicante,relator,dta_julgamento,dta_publicacao,ementa,observacao,created_at")
        .eq("processo_id", processoId).order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });
  const { data: outras = [] } = useQuery({
    queryKey: ["processo-jurisprudencias-tribunais", processoId],
    queryFn: async () => {
      const { data, error } = await supabase.from("processo_jurisprudencias_tribunais")
        .select("id,tribunal,decisao,link_oficial,observacao,created_at")
        .eq("processo_id", processoId).order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
  const removerTst = async (id: string) => {
    const { error } = await (supabase.from as any)("processo_jurisprudencias").delete().eq("id", id);
    if (error) { toast.error("Não foi possível remover: " + error.message); return; }
    await qc.invalidateQueries({ queryKey: ["processo-jurisprudencias", processoId] });
    toast.success("Jurisprudência removida do processo");
  };
  const removerTribunal = async (id: string) => {
    const { error } = await supabase.from("processo_jurisprudencias_tribunais").delete().eq("id", id);
    if (error) { toast.error("Não foi possível remover: " + error.message); return; }
    await qc.invalidateQueries({ queryKey: ["processo-jurisprudencias-tribunais", processoId] });
    toast.success("Jurisprudência removida do processo");
  };
  return (
    <Card className="mt-4">
      <CardHeader className="pb-2 flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-base flex items-center gap-2"><Landmark className="h-4 w-4" />Jurisprudências vinculadas ({tst.length + outras.length})</CardTitle>
        <div className="flex gap-2"><Button asChild size="sm" variant="outline"><Link to="/jurisprudencia-tst">Pesquisar TST</Link></Button><Button asChild size="sm" variant="outline"><Link to="/jurisprudencia-tribunais">Outros tribunais</Link></Button></div>
      </CardHeader>
      <CardContent className="space-y-5">
        <section className="space-y-3" aria-label="Jurisprudência do TST">
          <h3 className="text-sm font-semibold">TST ({tst.length})</h3>
          {tst.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma decisão do TST vinculada.</p>}
          {tst.map((j) => <div key={j.id} className="rounded border p-3 text-sm space-y-1">
            <div className="flex items-start justify-between gap-2"><div>
              <div className="font-medium">{j.numero_formatado}</div>
              <div className="text-xs text-muted-foreground">{[j.orgao_judicante, j.relator ? `Min. ${tituloCaso(j.relator)}` : null, j.dta_publicacao ? `publicado em ${dataBr(j.dta_publicacao)}` : null].filter(Boolean).join(" · ")}</div>
            </div><Button size="icon" variant="ghost" aria-label="Remover jurisprudência do TST" onClick={() => removerTst(j.id)}><Trash2 className="h-4 w-4" /></Button></div>
            {j.observacao && <p className="italic">{j.observacao}</p>}<p className="line-clamp-4 text-muted-foreground whitespace-pre-line">{j.ementa}</p>
          </div>)}
        </section>
        <section className="space-y-3" aria-label="Jurisprudência dos demais tribunais">
          <h3 className="text-sm font-semibold">Demais tribunais ({outras.length})</h3>
          {outras.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma decisão de outros tribunais vinculada.</p>}
          {outras.map((j) => {
            const d = j.decisao as unknown as DecisaoTribunal;
            return <div key={j.id} className="rounded border p-3 text-sm space-y-1">
              <div className="flex items-start justify-between gap-2"><div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2"><Badge>{j.tribunal}</Badge><span className="font-medium">{d.numero_formatado}</span></div>
                <div className="text-xs text-muted-foreground">{[d.orgao_judicante, d.relator ? `Rel. ${tituloCaso(d.relator)}` : null, d.dta_publicacao ? `publicado em ${dataBr(d.dta_publicacao)}` : null].filter(Boolean).join(" · ")}</div>
                {(j.link_oficial || d.link_oficial) && <a href={j.link_oficial || d.link_oficial} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">Fonte oficial<ExternalLink className="h-3 w-3" /></a>}
              </div><Button size="icon" variant="ghost" aria-label={`Remover jurisprudência do ${j.tribunal}`} onClick={() => removerTribunal(j.id)}><Trash2 className="h-4 w-4" /></Button></div>
              {j.observacao && <p className="italic">{j.observacao}</p>}<p className="line-clamp-4 text-muted-foreground whitespace-pre-line">{d.ementa}</p>
            </div>;
          })}
        </section>
      </CardContent>
    </Card>
  );
}
