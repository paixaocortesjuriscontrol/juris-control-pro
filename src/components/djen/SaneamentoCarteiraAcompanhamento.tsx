import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ListChecks, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { motivoFalhaFuncao } from "@/lib/motivoFalhaFuncao";
import {
  dividirEmLotes, iaValeNoProcesso, montarRelatorioSaneamento, rotuloCategoria,
  type RelatorioSaneamento, type ResultadoSaneamento,
} from "@/lib/resumoIaAcompanhamento";

type Coord = { id: string; nome: string; acompanhamento_ia_modo: string | null };
type Proc = {
  id: string; numero: string | null; polo_ativo: string | null; polo_passivo: string | null;
  acompanhamento_tribunais_superiores: boolean | null; numeros_tribunais_superiores: any;
  acompanhamento_ia: boolean | null;
};

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Leitura pontual da carteira: consulta agora os processos escolhidos do Acompanhamento Especial. */
export function SaneamentoCarteiraAcompanhamento() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [coordId, setCoordId] = useState("");
  const [busca, setBusca] = useState("");
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [confirmar, setConfirmar] = useState(false);
  const [rodando, setRodando] = useState(false);
  const [feitos, setFeitos] = useState(0);
  const [total, setTotal] = useState(0);
  const [relatorio, setRelatorio] = useState<RelatorioSaneamento | null>(null);
  const [falhaGeral, setFalhaGeral] = useState<string | null>(null);
  const pararRef = useRef(false);

  const { data: coords } = useQuery({
    queryKey: ["saneamento-acomp-coordenacoes"],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("coordenacoes").select("id, nome, acompanhamento_ia_modo").order("nome");
      if (error) throw error;
      return (data ?? []) as Coord[];
    },
  });

  useEffect(() => {
    if (!coordId && coords?.length === 1) setCoordId(coords[0].id);
  }, [coords, coordId]);

  const { data: processos, isLoading } = useQuery({
    queryKey: ["saneamento-acomp-processos", coordId],
    enabled: open && !!coordId,
    queryFn: async () => {
      const todos: Proc[] = [];
      for (let de = 0; ; de += 1000) {
        const { data, error } = await (supabase as any)
          .from("processos")
          .select("id, numero, polo_ativo, polo_passivo, acompanhamento_tribunais_superiores, numeros_tribunais_superiores, acompanhamento_ia")
          .eq("acompanhamento_especial", true)
          .eq("coordenacao_id", coordId)
          .order("numero")
          .range(de, de + 999);
        if (error) throw error;
        todos.push(...((data ?? []) as Proc[]));
        if (!data || data.length < 1000) break;
      }
      return todos;
    },
  });

  const modoCoord = coords?.find((c) => c.id === coordId)?.acompanhamento_ia_modo ?? "por_processo";
  const filtrados = useMemo(() => {
    const t = norm(busca.trim());
    const lista = processos ?? [];
    if (!t) return lista;
    const dig = t.replace(/\D/g, "");
    return lista.filter((p) =>
      norm(`${p.numero ?? ""} ${p.polo_ativo ?? ""} ${p.polo_passivo ?? ""}`).includes(t) ||
      (dig.length >= 4 && String(p.numero ?? "").replace(/\D/g, "").includes(dig)),
    );
  }, [processos, busca]);

  const escolhidos = useMemo(() => (processos ?? []).filter((p) => selecionados.has(p.id)), [processos, selecionados]);
  const comSuperiores = escolhidos.filter((p) => p.acompanhamento_tribunais_superiores).length;
  const comIa = escolhidos.filter((p) => iaValeNoProcesso(modoCoord, p.acompanhamento_ia)).length;
  const todosFiltradosMarcados = filtrados.length > 0 && filtrados.every((p) => selecionados.has(p.id));

  const alternar = (id: string, marcado: boolean) => {
    setSelecionados((atual) => {
      const novo = new Set(atual);
      if (marcado) novo.add(id); else novo.delete(id);
      return novo;
    });
  };
  const alternarFiltrados = (marcado: boolean) => {
    setSelecionados((atual) => {
      const novo = new Set(atual);
      for (const p of filtrados) { if (marcado) novo.add(p.id); else novo.delete(p.id); }
      return novo;
    });
  };

  const iniciar = async () => {
    setConfirmar(false);
    const ids = escolhidos.map((p) => p.id);
    if (!ids.length) return;
    pararRef.current = false;
    setRodando(true);
    setRelatorio(null);
    setFalhaGeral(null);
    setFeitos(0);
    setTotal(ids.length);
    const acumulado: ResultadoSaneamento[] = [];
    try {
      for (const lote of dividirEmLotes(ids)) {
        if (pararRef.current) break;
        const { data, error } = await supabase.functions.invoke("judit-acompanhamento-especial", {
          body: { saneamento: true, manual: true, processo_ids: lote },
        });
        if (error) throw new Error(await motivoFalhaFuncao(error, "O servidor não concluiu a consulta."));
        const devolvidos: ResultadoSaneamento[] = Array.isArray((data as any)?.resultados) ? (data as any).resultados : [];
        const porId = new Map(devolvidos.map((r) => [r.processo_id, r]));
        // Processo pedido e não devolvido (deixou de estar em acompanhamento ou sem acesso) conta como falha.
        for (const id of lote) {
          acumulado.push(porId.get(id) ?? { processo_id: id, erro: "Processo não consultado", falha: "passageira" });
        }
        setFeitos(acumulado.length);
        setRelatorio(montarRelatorioSaneamento(acumulado));
        await new Promise((r) => requestAnimationFrame(() => r(null)));
      }
      await qc.invalidateQueries({ queryKey: ["execucoes-acompanhamento-especial"] });
      await qc.invalidateQueries({ queryKey: ["acompanhamento-eventos"] });
      toast.success(pararRef.current ? "Saneamento interrompido" : "Saneamento concluído", {
        description: `${acumulado.length} de ${ids.length} processo(s) verificados.`,
      });
    } catch (e: any) {
      setFalhaGeral(e?.message ?? String(e));
      setRelatorio(montarRelatorioSaneamento(acumulado));
      toast.error("O saneamento parou antes do fim", { description: e?.message ?? String(e) });
    } finally {
      setRodando(false);
    }
  };

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <ListChecks className="mr-2 h-4 w-4" /> Saneamento da carteira
      </Button>
      <Sheet open={open} onOpenChange={(v) => !rodando && setOpen(v)}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl">
          <SheetHeader className="border-b p-5">
            <SheetTitle className="flex items-center gap-2"><ListChecks className="h-4 w-4 text-primary" /> Saneamento da carteira</SheetTitle>
            <SheetDescription>
              Consulta agora os processos escolhidos do Acompanhamento Especial e mostra o que mudou. Cada processo consultado consome uma consulta da franquia.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <div className="space-y-1">
              <Label>Coordenação</Label>
              <Select value={coordId || undefined} onValueChange={(v) => { setCoordId(v); setSelecionados(new Set()); setRelatorio(null); }} disabled={rodando}>
                <SelectTrigger aria-label="Coordenação"><SelectValue placeholder="Escolha a coordenação" /></SelectTrigger>
                <SelectContent>
                  {(coords ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {coordId && (
              <>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por número ou parte" className="pl-8" aria-label="Buscar processo" />
                </div>
                <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                  <label className="flex items-center gap-2">
                    <Checkbox checked={todosFiltradosMarcados} onCheckedChange={(v) => alternarFiltrados(v === true)} disabled={rodando || filtrados.length === 0} aria-label="Selecionar todos da lista" />
                    Selecionar todos da lista ({filtrados.length})
                  </label>
                  <span>{selecionados.size} selecionado(s)</span>
                </div>
                <div className="max-h-[38vh] overflow-y-auto rounded-md border">
                  {isLoading ? (
                    <p className="p-4 text-sm text-muted-foreground">Carregando processos…</p>
                  ) : filtrados.length === 0 ? (
                    <p className="p-4 text-sm text-muted-foreground">Nenhum processo em Acompanhamento Especial nesta coordenação.</p>
                  ) : filtrados.map((p) => (
                    <label key={p.id} className="flex cursor-pointer items-start gap-3 border-b p-3 last:border-b-0 hover:bg-muted/40">
                      <Checkbox className="mt-0.5" checked={selecionados.has(p.id)} onCheckedChange={(v) => alternar(p.id, v === true)} disabled={rodando} aria-label={`Selecionar ${p.numero ?? "processo"}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm">{p.numero || "Sem número"}</span>
                          {p.acompanhamento_tribunais_superiores && <Badge variant="outline" className="h-4 text-[10px]">Tribunais superiores</Badge>}
                          {iaValeNoProcesso(modoCoord, p.acompanhamento_ia) && <Badge variant="outline" className="h-4 text-[10px]">Resumo com IA</Badge>}
                        </div>
                        <p className="truncate text-xs text-muted-foreground">{[p.polo_ativo, p.polo_passivo].filter(Boolean).join(" × ") || "Partes não informadas"}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </>
            )}

            {(rodando || relatorio) && (
              <div className="space-y-3 rounded-md border bg-muted/30 p-4" role="status" aria-live="polite">
                <div className="flex items-center justify-between text-sm font-medium">
                  <span className="flex items-center gap-2">
                    {rodando && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                    {rodando ? "Consultando…" : "Relatório da rodada"}
                  </span>
                  <span className="tabular-nums text-xs text-muted-foreground">{feitos} de {total}</span>
                </div>
                <Progress value={total ? (feitos / total) * 100 : 0} />
                {relatorio && (
                  <>
                    <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                      {[
                        ["Consultados", relatorio.consultados],
                        ["Com novidade", relatorio.comNovidade],
                        ["Movimentações novas", relatorio.novidades],
                        ["Sem dados", relatorio.semDados],
                        ["Falhas", relatorio.falhas],
                        ["Já em consulta", relatorio.aproveitados],
                        ["Não consultados", relatorio.naoConsultados],
                      ].map(([rotulo, valor]) => (
                        <div key={rotulo as string} className="rounded-md border bg-background p-2">
                          <dt className="text-xs text-muted-foreground">{rotulo}</dt>
                          <dd className="text-lg font-semibold tabular-nums">{valor}</dd>
                        </div>
                      ))}
                    </dl>
                    {relatorio.consultados > 0 && (
                      <p className="text-xs text-muted-foreground">
                        A Judit mostrou {relatorio.movimentacoesVistas} movimentação(ões) nos {relatorio.consultados} processo(s) consultado(s)
                        {relatorio.novidades === 0 ? ", e nenhuma delas era nova" : `, das quais ${relatorio.novidades} nova(s)`}.
                        {relatorio.partesAtualizadas > 0 && ` ${relatorio.partesAtualizadas} parte(s) atualizadas na aba Partes.`}
                        {relatorio.andamentosSincronizados > 0 && ` ${relatorio.andamentosSincronizados} andamento(s) registrados na aba Andamentos.`}
                        {relatorio.camposPreenchidos > 0 && ` ${relatorio.camposPreenchidos} campo(s) vazio(s) do cadastro foram preenchidos.`}
                      </p>
                    )}
                    {relatorio.divergencias > 0 && (
                      <p className="text-xs text-amber-700 dark:text-amber-400">
                        {relatorio.divergencias} campo(s) do cadastro divergem do que a Judit encontrou. Confira em “Divergências Judit × formulário” nesta tela — o valor digitado pelo advogado é preservado.
                      </p>
                    )}
                    {Object.keys(relatorio.categorias).length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(relatorio.categorias).map(([k, v]) => (
                          <Badge key={k} variant="secondary">{rotuloCategoria(k) ?? k}: {v}</Badge>
                        ))}
                      </div>
                    )}
                    {relatorio.resumosPendentes > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {relatorio.resumosPendentes} processo(s) ficaram com resumo de IA pendente; as movimentações foram gravadas e o resumo será refeito na próxima verificação.
                      </p>
                    )}
                    {relatorio.naoConsultados > 0 && (
                      <p className="text-xs text-muted-foreground">
                        “Não consultados”: processo sem número ou que não coube no tempo desta rodada. Selecione-os e consulte de novo.
                      </p>
                    )}
                    {relatorio.aproveitados > 0 && (
                      <p className="text-xs text-muted-foreground">
                        “Já em consulta”: outra pessoa ou a rotina consultou o processo há instantes, então ele não foi consultado de novo.
                      </p>
                    )}
                  </>
                )}
                {falhaGeral && <p className="text-xs text-destructive">{falhaGeral}</p>}
              </div>
            )}
          </div>

          <SheetFooter className="border-t p-4 sm:justify-between">
            {rodando ? (
              <Button variant="outline" onClick={() => { pararRef.current = true; }}>Parar depois deste lote</Button>
            ) : (
              <Button variant="outline" onClick={() => setOpen(false)}>Fechar</Button>
            )}
            <Button disabled={rodando || selecionados.size === 0} onClick={() => setConfirmar(true)}>
              {rodando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Consultar {selecionados.size || ""} processo(s)
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Consultar {escolhidos.length} processo(s) agora?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>Cada processo consome uma consulta da franquia mensal, mesmo sem novidade.</p>
                {comSuperiores > 0 && (
                  <p>{comSuperiores} deles verificam também os tribunais superiores: 30% a mais por consulta, e os números já encontrados no tribunal superior são consultados à parte.</p>
                )}
                <p>
                  {comIa > 0
                    ? `${comIa} terão as movimentações novas classificadas e resumidas com IA.`
                    : "Nenhum dos escolhidos usa o resumo com IA; o saneamento não liga essa opção."}
                </p>
                <p>As novidades seguem os avisos de sempre.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void iniciar()}>Consultar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
