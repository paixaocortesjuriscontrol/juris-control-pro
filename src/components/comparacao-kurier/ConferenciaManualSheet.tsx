import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";
import { useSalvarConferencia } from "@/hooks/useComparacaoKurierTeste";
import { dataHoraBrasilia } from "@/lib/saneamentoCarteira";
import { dataBr, MARCAS_CONFERENCIA, rotuloCategoria, type ItemComparacao } from "@/lib/comparacaoKurierTeste";

const SEM_MARCA = "__sem__";

function Campo({ rotulo, valor }: { rotulo: string; valor: string | null | undefined }) {
  if (!valor) return null;
  return (
    <div>
      <div className="text-xs text-muted-foreground">{rotulo}</div>
      <div className="text-sm break-words">{valor}</div>
    </div>
  );
}

/** Detalhe de uma diferença e a conferência manual, em painel lateral direito. */
export function ConferenciaManualSheet({ item, onClose }: { item: ItemComparacao | null; onClose: () => void }) {
  const { user } = useAuth();
  const salvar = useSalvarConferencia();
  const [marca, setMarca] = useState(SEM_MARCA);
  const [obs, setObs] = useState("");

  useEffect(() => {
    setMarca(item?.conferencia_manual || SEM_MARCA);
    setObs(item?.observacao ?? "");
  }, [item?.id, item?.conferencia_manual, item?.observacao]);

  async function gravar() {
    if (!item) return;
    try {
      await salvar.mutateAsync({
        id: item.id,
        conferencia_manual: marca === SEM_MARCA ? null : marca,
        observacao: obs.trim() || null,
        userId: user?.id ?? null,
      });
      toast.success("Conferência gravada.");
      onClose();
    } catch (e: any) {
      toast.error(e?.message || "Não foi possível gravar a conferência.");
    }
  }

  return (
    <Sheet open={!!item} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="border-b p-5">
          <SheetTitle>Conferência da diferença</SheetTitle>
          <SheetDescription>
            {item ? `${item.termo ?? "Sem termo"} · ${dataBr(item.data)}` : ""}
          </SheetDescription>
        </SheetHeader>

        {item && (
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <Badge variant="outline">{rotuloCategoria(item.categoria)}</Badge>
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="Tribunal ou diário" valor={item.tribunal} />
              <Campo rotulo="Processo" valor={item.processo} />
              <Campo rotulo="ID do DJEN" valor={item.id_djen} />
              <Campo rotulo="ID do Kurier" valor={item.id_kurier} />
              <Campo rotulo="ID do DJEN candidato na Teste" valor={item.id_djen_candidato} />
              <Campo rotulo="Tipo" valor={item.tipo_publicacao} />
              <Campo rotulo="Onde o termo aparece" valor={item.onde_termo} />
              <Campo rotulo="Termo do Kurier no mesmo processo" valor={item.termo_relacionado} />
            </div>
            <Campo rotulo="O que foi verificado" valor={item.motivo} />
            <Campo rotulo="O que resolve" valor={item.acao_sugerida} />
            <Campo rotulo="Onde o Kurier entregou" valor={item.entregue_em} />
            <Campo rotulo="Logins do Kurier" valor={item.logins} />
            <Campo rotulo="Trecho da publicação" valor={item.trecho} />

            <div className="space-y-3 rounded-md border p-3">
              <div className="space-y-1">
                <Label htmlFor="marca-conferencia">Conferência manual</Label>
                <Select value={marca} onValueChange={setMarca}>
                  <SelectTrigger id="marca-conferencia"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={SEM_MARCA}>Sem marcação</SelectItem>
                    {MARCAS_CONFERENCIA.map((m) => (
                      <SelectItem key={m.valor} value={m.valor}>{m.rotulo}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Ruído, sem interesse e mesma publicação deixam de contar como perda. A marcação é mantida quando a comparação é refeita.
                </p>
              </div>
              <div className="space-y-1">
                <Label htmlFor="obs-conferencia">Observação</Label>
                <Textarea id="obs-conferencia" value={obs} onChange={(e) => setObs(e.target.value)} rows={3} />
              </div>
              {item.conferido_em && (
                <p className="text-xs text-muted-foreground">Última conferência: {dataHoraBrasilia(item.conferido_em)}</p>
              )}
            </div>
          </div>
        )}

        <SheetFooter className="border-t p-4">
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button onClick={gravar} disabled={salvar.isPending}>
            {salvar.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar conferência
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
