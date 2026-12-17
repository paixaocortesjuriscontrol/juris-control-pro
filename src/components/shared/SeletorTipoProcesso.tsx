import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  OPCOES_TIPO_PROCESSO,
  type TipoProcessoNumero,
} from "@/lib/tipoProcessoNumero";
import { cn } from "@/lib/utils";

interface SeletorTipoProcessoProps {
  value: TipoProcessoNumero;
  onChange: (tipo: TipoProcessoNumero) => void;
  disabled?: boolean;
  className?: string;
}

export function SeletorTipoProcesso({
  value,
  onChange,
  disabled = false,
  className,
}: SeletorTipoProcessoProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-sm">Tipo de Processo</Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger className="h-10" aria-label="Tipo de Processo">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {OPCOES_TIPO_PROCESSO.map((opcao) => (
            <SelectItem key={opcao.value} value={opcao.value}>
              {opcao.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
