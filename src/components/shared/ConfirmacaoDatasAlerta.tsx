import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Quadro "Confirme as datas" do rodapé das fichas; fica vermelho quando tentam fechar sem gravar. */
export function ConfirmacaoDatasAlerta({ texto, tentouFechar, onVoltar, onConfirmar, onFecharSemSalvar }: {
  texto: string;
  tentouFechar: boolean;
  onVoltar: () => void;
  onConfirmar: () => void;
  onFecharSemSalvar: () => void;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "mx-4 my-2 shrink-0 rounded-md border p-3 flex flex-col sm:flex-row sm:items-center gap-3",
        tentouFechar ? "border-destructive bg-destructive/10" : "border-primary/40 bg-primary/5",
      )}
    >
      <div className="flex-1 text-sm">
        <p className={cn("font-semibold", tentouFechar && "text-destructive")}>
          {tentouFechar ? "As datas novas ainda não foram salvas" : "Confirme as datas"}
        </p>
        <p className="whitespace-pre-line text-muted-foreground">{texto}</p>
        <p className="mt-1 text-xs text-muted-foreground">Nada é gravado até clicar em Confirmar e salvar.</p>
      </div>
      <div className="flex flex-wrap gap-2 justify-end">
        {tentouFechar && <Button type="button" variant="ghost" size="sm" onClick={onFecharSemSalvar}>Fechar sem salvar</Button>}
        <Button type="button" variant="outline" size="sm" onClick={onVoltar}>Voltar e corrigir</Button>
        <Button type="button" size="sm" onClick={onConfirmar}>Confirmar e salvar</Button>
      </div>
    </div>
  );
}
