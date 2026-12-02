import { CheckCircle2, GitBranch, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useEtapasWorkflowItem } from "@/hooks/useEtapasWorkflowItem";
import { getItemRawId } from "@/hooks/useItensComAtividades";
import { situacaoEtapaWorkflow } from "@/lib/etapasWorkflowItem";
import { cn } from "@/lib/utils";

/** Leitura somente: abrir o resumo nunca sincroniza nem retoma o fluxo. */
export function WorkflowEtapasDoItem({ itemId, compact = false }: { itemId: string; compact?: boolean }) {
  const { data, isLoading, error } = useEtapasWorkflowItem(itemId);
  if (isLoading) return <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" /> Carregando etapas...</span>;
  if (error) return <span role="alert" className="text-xs text-destructive">Não foi possível carregar as etapas do workflow.</span>;
  if (!data) return null;
  return (
    <span className={cn("flex min-w-0 flex-col gap-2 text-foreground", compact ? "w-full py-1 text-xs" : "border-y border-border py-3 text-sm")}>
      <span className="flex flex-wrap items-center gap-2 font-medium">
        <GitBranch className="h-4 w-4 shrink-0 text-primary" />
        <span className="min-w-0 break-words">Workflow: {data.nome}</span>
        <Badge variant="outline">{data.linhas.length} etapas</Badge>
      </span>
      <span role="list" aria-label="Etapas do workflow" className="flex flex-col gap-1">
        {data.linhas.map((etapa, i) => {
          const atual = etapa.exec?.item_id === getItemRawId(itemId);
          const cumprida = etapa.exec?.status === "concluida" && etapa.exec.sucesso !== false;
          return (
            <span role="listitem" key={etapa.id} className={cn("flex flex-wrap items-start gap-x-2 gap-y-1 rounded px-2 py-1", atual && "bg-primary/10 font-semibold")}>
              <span className="w-4 shrink-0 text-muted-foreground">{cumprida ? <CheckCircle2 aria-label="Cumprida" className="h-4 w-4 text-primary" /> : `${i + 1}.`}</span>
              <span className="min-w-0 flex-1 break-words">{etapa.titulo}{atual && " (esta atividade)"}</span>
              <Badge variant={etapa.exec?.status === "cancelada" ? "destructive" : "outline"} className="whitespace-normal text-[10px]">{situacaoEtapaWorkflow(etapa.exec)}</Badge>
            </span>
          );
        })}
      </span>
    </span>
  );
}