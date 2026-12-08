import { useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";

interface Props<T> {
  opcoes: T[];
  valor: T | null;
  chave: (o: T) => string;
  rotulo: (o: T) => string;
  placeholder: string;
  onChange: (v: T | null) => void;
}

export function SeletorBusca<T>({ opcoes, valor, chave, rotulo, placeholder, onChange }: Props<T>) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="flex gap-1">
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <Button variant="outline" role="combobox" className="w-full justify-between font-normal">
            <span className="truncate">{valor ? rotulo(valor) : placeholder}</span>
            <ChevronsUpDown className="h-4 w-4 opacity-50 shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="p-0 w-[320px]" align="start">
          <Command>
            <CommandInput placeholder="Procurar..." />
            <CommandList>
              <CommandEmpty>Nada encontrado.</CommandEmpty>
              <CommandGroup>
                {opcoes.map((o) => (
                  <CommandItem key={chave(o)} value={rotulo(o)} onSelect={() => { onChange(o); setAberto(false); }}>
                    <Check className={cn("mr-2 h-4 w-4", valor && chave(valor) === chave(o) ? "opacity-100" : "opacity-0")} />
                    {rotulo(o)}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {valor && (
        <Button variant="ghost" size="icon" onClick={() => onChange(null)} aria-label="Limpar"><X className="h-4 w-4" /></Button>
      )}
    </div>
  );
}
