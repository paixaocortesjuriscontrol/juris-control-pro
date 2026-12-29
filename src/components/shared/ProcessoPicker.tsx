import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Check, ChevronsUpDown, FileText, X } from "lucide-react";

interface ProcessoOpt {
  id: string;
  numero: string;
  polo_ativo: string | null;
  polo_passivo: string | null;
  coordenacao_id?: string | null;
}

interface CoordenacaoOpt {
  id: string;
  nome: string;
}

interface Props {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  coordenacoes: CoordenacaoOpt[];
  /** Coordenação usada na primeira abertura, sem impedir escolher outra. */
  coordenacaoInicialId?: string | null;
  /** Mostra somente os processos já vinculados, sem o botão de escolha. */
  apenasSelecionados?: boolean;
}

/**
 * Seletor múltiplo de processos: popover com busca no banco, filtro por
 * coordenação e etiquetas compactas dos processos escolhidos.
 */
export function ProcessoPicker({
  selectedIds,
  onChange,
  coordenacoes,
  coordenacaoInicialId,
  apenasSelecionados = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [busca, setBusca] = useState("");
  const [coordFiltro, setCoordFiltro] = useState(coordenacaoInicialId || "todas");
  const [coordFiltroTouched, setCoordFiltroTouched] = useState(false);

  useEffect(() => {
    if (coordFiltroTouched || !coordenacaoInicialId) return;
    setCoordFiltro(coordenacaoInicialId);
  }, [coordenacaoInicialId, coordFiltroTouched]);

  const { data: processos = [], isPending, isError, refetch } = useQuery({
    queryKey: ["processo-picker-processos", coordFiltro, busca],
    enabled: !apenasSelecionados,
    staleTime: 30_000,
    queryFn: async () => {
      let query = supabase
        .from("processos")
        .select("id, numero, polo_ativo, polo_passivo, coordenacao_id")
        .order("numero")
        .limit(50);

      if (coordFiltro && coordFiltro !== "todas") {
        query = query.eq("coordenacao_id", coordFiltro);
      }

      const termo = busca.trim();
      if (termo) {
        query = query.or(
          `numero.ilike.%${termo}%,polo_ativo.ilike.%${termo}%,polo_passivo.ilike.%${termo}%`,
        );
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as ProcessoOpt[];
    },
  });

  const selectedKey = [...selectedIds].sort().join(",");
  const { data: processosSelecionados = [] } = useQuery({
    queryKey: ["processo-picker-selecionados", selectedKey],
    enabled: selectedIds.length > 0,
    queryFn: async () => {
      if (selectedIds.length === 0) return [];
      const { data, error } = await supabase
        .from("processos")
        .select("id, numero, polo_ativo, polo_passivo")
        .in("id", selectedIds);
      if (error) return [];
      return (data || []) as ProcessoOpt[];
    },
  });

  const selecionados = selectedIds.map((id) => {
    const processo = processosSelecionados.find((p) => p.id === id);
    return processo || { id, numero: "Carregando...", polo_ativo: null, polo_passivo: null };
  });

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((selectedId) => selectedId !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const remover = (id: string) => {
    onChange(selectedIds.filter((selectedId) => selectedId !== id));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5 min-h-[40px] rounded-md border bg-background px-2 py-1.5">
        {selecionados.length === 0 && (
          <span className="text-xs text-muted-foreground px-1">Nenhum processo selecionado</span>
        )}
        {selecionados.map((processo) => (
          <Badge
            key={processo.id}
            variant="secondary"
            className="flex max-w-full items-center gap-1.5 py-1 pr-1"
            title={[processo.polo_ativo, processo.polo_passivo].filter(Boolean).join(" x ") || undefined}
          >
            <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="max-w-[230px] truncate text-xs">{processo.numero}</span>
            <button
              type="button"
              onClick={() => remover(processo.id)}
              className="rounded-full p-0.5 hover:bg-muted-foreground/20"
              aria-label={`Remover processo ${processo.numero}`}
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}

        {!apenasSelecionados && (
          <Popover
            open={open}
            onOpenChange={(nextOpen) => {
              setOpen(nextOpen);
              if (!nextOpen) setBusca("");
            }}
          >
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <FileText className="h-3.5 w-3.5" />
                Selecionar processos
                <ChevronsUpDown className="h-3 w-3 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-[420px] max-w-[calc(100vw-2rem)] p-0 z-[100] bg-popover"
              align="start"
              sideOffset={4}
            >
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder="Buscar por número ou partes..."
                  aria-label="Buscar processos"
                  value={busca}
                  onValueChange={setBusca}
                  className="h-9"
                />
                <div className="border-b px-2 py-1.5">
                  <Select
                    value={coordFiltro}
                    onValueChange={(value) => {
                      setCoordFiltroTouched(true);
                      setCoordFiltro(value);
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs" aria-label="Filtrar processos por coordenação">
                      <SelectValue placeholder="Filtrar por coordenação" />
                    </SelectTrigger>
                    <SelectContent className="z-[110]">
                      <SelectItem value="todas">Todas as coordenações</SelectItem>
                      {coordenacoes.map((coordenacao) => (
                        <SelectItem key={coordenacao.id} value={coordenacao.id}>
                          {coordenacao.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {isError && (
                  <div className="border-b bg-destructive/5 px-3 py-2 text-xs text-destructive" role="alert">
                    Não foi possível carregar os processos.{" "}
                    <button type="button" className="font-medium underline" onClick={() => void refetch()}>
                      Tentar novamente
                    </button>
                  </div>
                )}
                <CommandList className="max-h-[300px] overscroll-contain">
                  <CommandEmpty>{isPending ? "Buscando processos..." : "Nenhum processo encontrado"}</CommandEmpty>
                  <CommandGroup>
                    {processos.map((processo) => {
                      const checked = selectedIds.includes(processo.id);
                      const partes = [processo.polo_ativo, processo.polo_passivo]
                        .filter(Boolean)
                        .join(" x ");
                      return (
                        <CommandItem
                          key={processo.id}
                          value={processo.id}
                          onSelect={() => toggle(processo.id)}
                          className="flex cursor-pointer items-start gap-2"
                        >
                          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium">{processo.numero}</div>
                            {partes && (
                              <div className="truncate text-xs text-muted-foreground" title={partes}>
                                {partes}
                              </div>
                            )}
                          </div>
                          {checked && <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                  {selectedIds.length > 0 && (
                    <>
                      <CommandSeparator />
                      <div className="p-1">
                        <button
                          type="button"
                          onClick={() => onChange([])}
                          className="w-full rounded px-2 py-1.5 text-left text-xs text-muted-foreground hover:bg-muted hover:text-destructive"
                        >
                          Limpar seleção ({selectedIds.length})
                        </button>
                      </div>
                    </>
                  )}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  );
}
