import { cn } from "@/lib/utils";
import type { PessoasItem } from "@/hooks/usePessoasItens";

/** Linha padrão "Responsáveis: … · Envolvidos: …" usada em todas as listas. */
export function PessoasDoItem({ pessoas, fallbackResp, className }: { pessoas?: PessoasItem; fallbackResp?: string | null; className?: string }) {
  const resp = pessoas?.resp?.length ? pessoas.resp : fallbackResp ? [fallbackResp] : [];
  const env = (pessoas?.env ?? []).filter((n) => !resp.includes(n));
  return (
    <div className={cn("text-[11px] text-muted-foreground leading-snug", className)}>
      <span className="font-semibold">Responsáveis:</span> {resp.length ? resp.join(", ") : "—"}
      {env.length > 0 && (
        <>
          {" · "}<span className="font-semibold">Envolvidos:</span> {env.join(", ")}
        </>
      )}
    </div>
  );
}
