import { cn } from "@/lib/utils";
import { corSituacao, PALETA_SITUACAO, rotuloSituacao } from "@/lib/coresSituacao";
import { useCoresSituacaoCoordenacoes } from "@/hooks/useCoresSituacaoCoordenacoes";

interface Props {
  status: string | null | undefined;
  coordenacaoId?: string | null;
  rotulo?: string;
  className?: string;
}

export function SituacaoBadge({ status, coordenacaoId, rotulo, className }: Props) {
  const mapa = useCoresSituacaoCoordenacoes();
  const cor = corSituacao(status, coordenacaoId ? mapa[coordenacaoId] : null);
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        PALETA_SITUACAO[cor].classe,
        className,
      )}
    >
      {rotulo ?? rotuloSituacao(status)}
    </span>
  );
}
