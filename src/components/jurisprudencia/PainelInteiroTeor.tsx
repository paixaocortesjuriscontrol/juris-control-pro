import { useQuery } from "@tanstack/react-query";
import DOMPurify from "dompurify";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { FileDown, Link2, Loader2 } from "lucide-react";
import { DecisaoTst, dataBr, tituloCaso } from "@/lib/jurisprudenciaTst";
import { buscarInteiroTeorTst } from "./useInteiroTeorTst";

interface Props {
  decisao: DecisaoTst | null;
  onClose: () => void;
  onWord: (d: DecisaoTst, html?: string) => void;
  onVincular: (d: DecisaoTst) => void;
}

export function PainelInteiroTeor({ decisao, onClose, onWord, onVincular }: Props) {
  const q = useQuery({
    queryKey: ["jurisprudencia-tst-teor", decisao?.id],
    queryFn: () => buscarInteiroTeorTst(decisao!.id, decisao!.termos_destaque),
    enabled: !!decisao,
    staleTime: 30 * 60_000,
    retry: false,
  });
  return (
    <Sheet open={!!decisao} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-3xl flex flex-col p-0">
        <SheetHeader className="p-4 border-b">
          <SheetTitle>{decisao?.numero_formatado}</SheetTitle>
          <SheetDescription>
            {[decisao?.orgao_judicante, decisao?.relator ? `Min. ${tituloCaso(decisao.relator)}` : null, decisao?.dta_publicacao ? `publicado em ${dataBr(decisao.dta_publicacao)}` : null].filter(Boolean).join(" · ")}
          </SheetDescription>
          {decisao && (
            <div className="flex gap-2 pt-2">
              <Button size="sm" variant="outline" disabled={!q.data} onClick={() => onWord(decisao, q.data)}><FileDown className="h-4 w-4 mr-1" />Word com inteiro teor</Button>
              <Button size="sm" variant="outline" onClick={() => onVincular(decisao)}><Link2 className="h-4 w-4 mr-1" />Vincular a processo</Button>
            </div>
          )}
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-6">
          {q.isLoading && <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Carregando o inteiro teor no TST...</div>}
          {q.error && <p className="text-destructive">{(q.error as Error).message}</p>}
          {q.data && (
            <div className="text-sm leading-relaxed text-justify [&_span.highlight]:bg-yellow-200 [&_mark]:bg-yellow-200 [&_p]:!ml-0 [&_p]:!indent-0 [&_*]:!font-[inherit]"
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(q.data) }} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
