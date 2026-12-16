import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useIaPessoal } from "@/hooks/useIaPessoal";
import { rotuloIaEmUso } from "@/lib/iaPessoal";

/** Aviso discreto de qual IA responde para quem está logado. */
export function SeloIaUsada({ className }: { className?: string }) {
  const { status } = useIaPessoal();
  if (!status.data) return null;
  return (
    <Badge variant="outline" className={`gap-1 font-normal text-muted-foreground ${className ?? ""}`} title="Altere em Minha conta > Inteligência artificial">
      <Sparkles className="h-3 w-3" />
      {rotuloIaEmUso(status.data)}
    </Badge>
  );
}
