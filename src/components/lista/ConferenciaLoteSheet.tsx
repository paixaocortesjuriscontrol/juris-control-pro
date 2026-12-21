import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export type LinhaConferenciaLote = { id: string; titulo: string; detalhes: string[] };

/** Conferência de ações em lote: painel lateral direito sobreposto, cabeçalho e botões fixos, lista rolável. */
export function ConferenciaLoteSheet(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titulo: string;
  descricao: ReactNode;
  linhas: LinhaConferenciaLote[];
  rotuloConfirmar?: string;
  onConfirmar?: () => void;
  carregando?: boolean;
}) {
  const { open, onOpenChange, titulo, descricao, linhas, rotuloConfirmar, onConfirmar, carregando } = props;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl p-0 flex flex-col gap-0">
        <SheetHeader className="border-b px-6 py-4 text-left">
          <SheetTitle>{titulo}</SheetTitle>
          <SheetDescription>{descricao}</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {linhas.length > 0 && (
            <div className="rounded-md border divide-y text-xs">
              {linhas.map((l) => (
                <div key={l.id} className="px-3 py-2">
                  <div className="font-semibold text-foreground break-words">{l.titulo || "(sem título)"}</div>
                  <div className="text-muted-foreground flex flex-wrap gap-x-3">
                    {l.detalhes.filter(Boolean).map((d, i) => <span key={i}>{d}</span>)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="border-t px-6 py-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={carregando}>
            {onConfirmar ? "Cancelar" : "Fechar"}
          </Button>
          {onConfirmar && (
            <Button onClick={onConfirmar} disabled={carregando}>
              {carregando && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {rotuloConfirmar}
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
