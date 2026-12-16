import { useQuery } from "@tanstack/react-query";
import DOMPurify from "dompurify";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ExternalLink, FileDown, Link2, Loader2 } from "lucide-react";
import { dataBr, tituloCaso } from "@/lib/jurisprudenciaTst";
import { buscarInteiroTeorTribunal, DecisaoTribunal } from "@/lib/jurisprudenciaTribunais";

interface Props {
  decisao: DecisaoTribunal | null;
  onClose: () => void;
  onWord: (d: DecisaoTribunal, html?: string) => void;
  onVincular: (d: DecisaoTribunal) => void;
}

export function PainelInteiroTeorTribunal({ decisao, onClose, onWord, onVincular }: Props) {
  const q = useQuery({
    queryKey: ["jurisprudencia-tribunal-teor", decisao?.tribunal, decisao?.id],
    queryFn: () => buscarInteiroTeorTribunal(decisao!.tribunal, decisao!.id),
    enabled: !!decisao,
    staleTime: 30 * 60_000,
    retry: false,
  });
  return (
    <Sheet open={!!decisao} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-3xl flex flex-col p-0">
        <SheetHeader className="p-4 border-b bg-primary text-primary-foreground">
          <SheetTitle>{decisao?.tribunal} — {decisao?.numero_formatado}</SheetTitle>
          <SheetDescription className="text-primary-foreground/80">
            {[decisao?.orgao_judicante, decisao?.relator ? `Rel. ${tituloCaso(decisao.relator)}` : null, decisao?.dta_publicacao ? `publicado em ${dataBr(decisao.dta_publicacao)}` : null].filter(Boolean).join(" · ")}
          </SheetDescription>
          {decisao && <div className="flex flex-wrap gap-2 pt-2">
            <Button size="sm" variant="secondary" disabled={!q.data} onClick={() => onWord(decisao, q.data?.html)}><FileDown className="h-4 w-4 mr-1" />Word com inteiro teor</Button>
            <Button size="sm" variant="secondary" onClick={() => onVincular(decisao)}><Link2 className="h-4 w-4 mr-1" />Vincular a processo</Button>
            <Button size="sm" variant="secondary" asChild><a href={decisao.link_oficial} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4 mr-1" />Fonte oficial</a></Button>
          </div>}
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-6">
          {q.isLoading && <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Carregando o inteiro teor no {decisao?.tribunal}...</div>}
          {q.error && <p className="text-destructive">{(q.error as Error).message}</p>}
          {q.data && <>
            <p className="mb-4 text-xs text-muted-foreground">{decisao?.tribunal === "STJ" ? "Íntegra recuperada do acervo oficial de dados abertos do STJ." : q.data.cache ? "Íntegra recuperada do cache de 30 dias." : "Íntegra recuperada agora na fonte oficial e guardada no cache de 30 dias."}</p>
            <div className="text-sm leading-relaxed text-justify [&_p]:mb-4 [&_p]:!ml-0 [&_p]:!indent-0" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(q.data.html) }} />
          </>}
        </div>
      </SheetContent>
    </Sheet>
  );
}
