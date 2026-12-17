import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Newspaper, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TRIBUNAIS_DISPONIVEIS } from "@/components/djen/MonitoramentoDialog";
import { chaveBuscasDjenProcesso, useBuscasDjenProcesso } from "@/hooks/useBuscasDjenProcesso";
import {
  DESCRICAO_BUSCA_FICHA,
  buscaEstaLigada,
  indicadorBuscaLigado,
  numeroCnjParaBusca,
  planejarCadastroBusca,
  tribunalSugeridoDoCnj,
} from "@/lib/buscaDjenProcesso";

interface Props {
  processoId: string;
  numero: string | null | undefined;
  coordenacaoId?: string | null;
}

const TRIBUNAIS = TRIBUNAIS_DISPONIVEIS.filter((t) => !t.id.startsWith("TODOS_"));
const CATEGORIAS = ["Trabalhista", "Estadual", "Federal", "Superior"];

export function MonitoramentoDjenTermosProcesso({ processoId, numero, coordenacaoId }: Props) {
  const { user } = useAuth();
  const { isAdmin } = useUserRole();
  const queryClient = useQueryClient();
  const termo = numeroCnjParaBusca(numero);
  const { data: buscas = [], isLoading } = useBuscasDjenProcesso(numero);
  const ligado = indicadorBuscaLigado(buscas);

  const [aberto, setAberto] = useState(false);
  const [coordEscolhida, setCoordEscolhida] = useState("");
  const [tribunais, setTribunais] = useState<string[]>([]);
  const [filtro, setFiltro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const { data: coordenacoes = [], isLoading: carregandoCoords } = useQuery({
    queryKey: ["coordenacoes-busca-djen-processo", user?.id, isAdmin],
    enabled: !!user?.id && aberto,
    queryFn: async () => {
      if (isAdmin) {
        const { data, error } = await supabase.from("coordenacoes").select("id, nome").order("nome");
        if (error) throw error;
        return (data || []) as { id: string; nome: string }[];
      }
      const { data, error } = await supabase
        .from("membros_coordenacao")
        .select("coordenacao:coordenacoes(id, nome)")
        .eq("usuario_id", user!.id);
      if (error) throw error;
      const mapa = new Map<string, string>();
      (data || []).forEach((m: any) => m.coordenacao?.id && mapa.set(m.coordenacao.id, m.coordenacao.nome));
      return Array.from(mapa, ([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome));
    },
  });

  const { data: nomesCoord = {} } = useQuery({
    queryKey: ["nomes-coordenacoes-buscas-djen", JSON.stringify(buscas.map((b) => b.coordenacao_id).sort())],
    enabled: buscas.length > 0,
    queryFn: async () => {
      const ids = Array.from(new Set(buscas.map((b) => b.coordenacao_id).filter(Boolean))) as string[];
      if (ids.length === 0) return {};
      const { data } = await supabase.from("coordenacoes").select("id, nome").in("id", ids);
      return Object.fromEntries((data || []).map((c: any) => [c.id, c.nome])) as Record<string, string>;
    },
  });

  const idsCoords = JSON.stringify(coordenacoes.map((c) => c.id));
  useEffect(() => {
    if (!aberto || coordenacoes.length === 0) return;
    setCoordEscolhida((atual) => {
      if (atual && coordenacoes.some((c) => c.id === atual)) return atual;
      if (coordenacoes.length === 1) return coordenacoes[0].id;
      return coordenacaoId && coordenacoes.some((c) => c.id === coordenacaoId) ? coordenacaoId : "";
    });
  }, [aberto, idsCoords, coordenacaoId]);

  const buscaDaCoord = useMemo(
    () => buscas.find((b) => b.coordenacao_id === coordEscolhida && !b.arquivado),
    [JSON.stringify(buscas), coordEscolhida],
  );

  // Ao abrir ou trocar de coordenação: mostra os tribunais já cadastrados nela
  // ou, se ainda não houver busca, o tribunal de origem do próprio número.
  useEffect(() => {
    if (!aberto) return;
    if (buscaDaCoord?.tribunais?.length) setTribunais(buscaDaCoord.tribunais);
    // Busca existente sem tribunal vale para todos: não pré-marca nada para não restringir.
    else if (buscaDaCoord) setTribunais([]);
    else {
      const sugerido = tribunalSugeridoDoCnj(numero);
      setTribunais(sugerido && TRIBUNAIS.some((t) => t.id === sugerido) ? [sugerido] : []);
    }
  }, [aberto, buscaDaCoord?.id, numero]);

  const alternar = (id: string) =>
    setTribunais((atual) => (atual.includes(id) ? atual.filter((t) => t !== id) : [...atual, id]));

  const visiveis = useMemo(() => {
    const f = filtro.trim().toLowerCase();
    return f ? TRIBUNAIS.filter((t) => t.nome.toLowerCase().includes(f)) : TRIBUNAIS;
  }, [filtro]);

  const salvar = async () => {
    if (!termo || !user?.id) return;
    if (!coordEscolhida) return void toast.error("Escolha a coordenação da busca.");
    const mantemTodos = !!buscaDaCoord && !(buscaDaCoord.tribunais?.length) && tribunais.length === 0;
    if (tribunais.length === 0 && !mantemTodos) return void toast.error("Escolha pelo menos um tribunal.");
    setSalvando(true);
    try {
      const plano = planejarCadastroBusca(buscas, coordEscolhida, tribunais);
      if (plano.acao === "arquivada") {
        toast.error("Esta coordenação já tem a busca deste processo, mas ela está arquivada. Só um administrador pode reabri-la.");
        return;
      }
      if (plano.acao === "criar") {
        const { error } = await supabase.from("monitoramentos_djen").insert({
          tipo: "processo",
          termo_busca: termo,
          coordenacao_id: coordEscolhida,
          tribunais: plano.tribunais,
          descricao: DESCRICAO_BUSCA_FICHA,
          criado_por: user.id,
          ativo: true,
        } as any);
        if (error) throw error;
      } else {
        // Aqui a lista da tela substitui a gravada: a pessoa vê e pode desmarcar.
        const { data, error } = await supabase
          .from("monitoramentos_djen")
          .update((mantemTodos ? { ativo: true } : { tribunais, ativo: true }) as any)
          .eq("id", plano.id)
          .select("id");
        if (error) throw error;
        if (!data || data.length === 0) throw new Error("Você não tem permissão para alterar a busca desta coordenação.");
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: chaveBuscasDjenProcesso(numero) }),
        queryClient.invalidateQueries({ queryKey: ["monitoramentos-djen"] }),
        queryClient.invalidateQueries({ queryKey: ["publicacoes-djen-processo", processoId] }),
      ]);
      toast.success(
        plano.acao === "criar"
          ? "Busca cadastrada no DJEN Termos. As publicações aparecerão na aba Pub. DJEN."
          : "Busca do DJEN Termos atualizada.",
      );
      setAberto(false);
    } catch (e: any) {
      toast.error(`Não foi possível salvar a busca: ${e?.message || "erro desconhecido"}`);
    } finally {
      setSalvando(false);
    }
  };

  const resumo = buscas
    .filter(buscaEstaLigada)
    .map((b) => `${nomesCoord[b.coordenacao_id || ""] || "Coordenação"}: ${(b.tribunais || []).join(", ") || "todos os tribunais"}`)
    .join(" · ");

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Switch
        checked={ligado}
        disabled={isLoading}
        onCheckedChange={() => setAberto(true)}
        aria-label="Busca por processo no DJEN Termos"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 font-medium">
          <Newspaper className="h-4 w-4 text-primary" />
          Busca por processo no DJEN Termos
        </div>
        <p className="text-xs text-muted-foreground break-words">
          {!termo
            ? "Disponível só para processos com número CNJ completo."
            : ligado
            ? resumo
            : "Nenhuma busca ativa para este processo nas suas coordenações."}
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" disabled={!termo} onClick={() => setAberto(true)}>
        {ligado ? "Ver ou alterar busca" : "Monitorar no DJEN Termos"}
      </Button>

      <Sheet open={aberto} onOpenChange={setAberto}>
        <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-0">
          <SheetHeader className="px-6 pt-6 pb-3 border-b">
            <SheetTitle>Monitorar no DJEN Termos</SheetTitle>
            <SheetDescription>
              Cadastra uma busca por processo. As publicações encontradas ficam na aba Pub. DJEN deste processo.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="busca-djen-numero">Processo</Label>
              <Input id="busca-djen-numero" value={termo || String(numero || "")} readOnly className="font-mono" />
              <p className="text-xs text-muted-foreground">Tipo da busca: por processo.</p>
            </div>

            <div className="space-y-1.5">
              <Label>Coordenação</Label>
              {carregandoCoords ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
                </div>
              ) : coordenacoes.length === 0 ? (
                <p className="text-sm text-destructive">Você não participa de nenhuma coordenação.</p>
              ) : coordenacoes.length === 1 ? (
                <p className="text-sm font-medium">{coordenacoes[0].nome}</p>
              ) : (
                <Select value={coordEscolhida} onValueChange={setCoordEscolhida}>
                  <SelectTrigger aria-label="Coordenação">
                    <SelectValue placeholder="Escolha a coordenação" />
                  </SelectTrigger>
                  <SelectContent>
                    {coordenacoes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {buscaDaCoord && (
                <p className="text-xs text-muted-foreground">
                  Esta coordenação já tem a busca deste processo{buscaDaCoord.ativo ? "" : " (pausada)"}. Salvar atualiza os
                  tribunais{buscaDaCoord.ativo ? "" : " e religa a busca"}, sem criar outra.
                  {!buscaDaCoord.tribunais?.length && " Hoje ela vale para todos os tribunais; marcar algum restringe a busca a eles."}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Tribunais</Label>
                <span className="text-xs text-muted-foreground">{tribunais.length} escolhido(s)</span>
              </div>
              {tribunais.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {tribunais.map((t) => (
                    <Badge key={t} variant="secondary" className="cursor-pointer" onClick={() => alternar(t)}>
                      {t} ×
                    </Badge>
                  ))}
                </div>
              )}
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={filtro}
                  onChange={(e) => setFiltro(e.target.value)}
                  placeholder="Filtrar tribunais"
                  aria-label="Filtrar tribunais"
                  className="pl-8"
                />
              </div>
              {CATEGORIAS.map((cat) => {
                const itens = visiveis.filter((t) => t.categoria === cat);
                if (itens.length === 0) return null;
                return (
                  <div key={cat} className="space-y-1">
                    <p className="text-xs font-semibold uppercase text-muted-foreground">{cat}</p>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                      {itens.map((t) => (
                        <label key={t.id} className="flex items-center gap-2 text-sm cursor-pointer" title={t.nome}>
                          <Checkbox checked={tribunais.includes(t.id)} onCheckedChange={() => alternar(t.id)} />
                          <span className="truncate">{t.id}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {buscas.length > 0 && (
              <div className="space-y-1 border-t pt-3">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Buscas já cadastradas deste processo</p>
                {buscas.map((b) => (
                  <div key={b.id} className="flex items-start justify-between gap-2 text-sm">
                    <span className="min-w-0 break-words">
                      {nomesCoord[b.coordenacao_id || ""] || "Coordenação"} — {(b.tribunais || []).join(", ") || "todos os tribunais"}
                    </span>
                    <Badge variant={buscaEstaLigada(b) ? "default" : "secondary"} className="shrink-0">
                      {b.arquivado ? "Arquivada" : b.ativo ? "Ativa" : "Pausada"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t px-6 py-3">
            <Button type="button" variant="outline" onClick={() => setAberto(false)} disabled={salvando}>
              Cancelar
            </Button>
            <Button type="button" onClick={salvar} disabled={salvando || !termo || coordenacoes.length === 0}>
              {salvando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {buscaDaCoord ? "Salvar busca" : "Cadastrar busca"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
