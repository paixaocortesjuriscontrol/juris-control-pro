import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import type { AtividadeAgenda } from "@/lib/atividadesDaAgenda";

interface Props {
  opcoes: AtividadeAgenda[];
  selecionadas: string[];
  onChange: (v: string[]) => void;
  carregando?: boolean;
}

/** Lista de seleção com os títulos diferentes das atas que estão na agenda carregada. */
export function FiltroTitulosAtas({ opcoes, selecionadas, onChange, carregando }: Props) {
  const [open, setOpen] = useState(false);
  const ordenadas = opcoes.slice().sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR"));
  const toggle = (k: string) =>
    onChange(selecionadas.includes(k) ? selecionadas.filter((x) => x !== k) : [...selecionadas, k]);
  const rotulo =
    selecionadas.length === 0
      ? "Todos os títulos"
      : selecionadas.length === 1
        ? opcoes.find((o) => o.chave === selecionadas[0])?.nome ?? "1 título"
        : `${selecionadas.length} títulos`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          size="sm"
          variant={selecionadas.length > 0 ? "default" : "outline"}
          className="h-7 max-w-[240px] gap-1 px-2 text-[11px]"
          title="Filtrar as atas pelo título"
        >
          <span className="truncate">{rotulo}</span>
          <ChevronDown className="h-3 w-3 shrink-0 opacity-70" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[420px] max-w-[90vw] p-0">
        <Command
          filter={(valor, busca) => {
            const n = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
            return n(valor).includes(n(busca).trim()) ? 1 : 0;
          }}
        >
          <CommandInput placeholder="Buscar título…" className="h-8 text-xs" />
          <CommandList className="max-h-[320px]">
            <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">
              {carregando ? "Buscando atas…" : "Nenhuma ata com esse título neste período."}
            </CommandEmpty>
            <CommandGroup>
              {ordenadas.map((o) => {
                const ativo = selecionadas.includes(o.chave);
                return (
                  <CommandItem key={o.chave} value={o.nome} onSelect={() => toggle(o.chave)} className="gap-2 text-xs">
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-primary",
                        ativo ? "bg-primary text-primary-foreground" : "opacity-60",
                      )}
                    >
                      {ativo && <Check className="h-3 w-3" />}
                    </span>
                    <span className="flex-1 break-words">{o.nome}</span>
                    <span className="shrink-0 text-muted-foreground">{o.quantidade}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
          <div className="flex items-center justify-between border-t px-2 py-1.5 text-[11px] text-muted-foreground">
            <span>{opcoes.length} título(s) diferente(s)</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-[11px]"
              disabled={selecionadas.length === 0}
              onClick={() => onChange([])}
            >
              Limpar seleção
            </Button>
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
