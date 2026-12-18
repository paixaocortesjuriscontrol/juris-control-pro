import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ListChecks, Loader2, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { useCoordenacaoPadrao } from "@/hooks/useCoordenacaoPadrao";
import { motivoFalhaFuncao } from "@/lib/motivoFalhaFuncao";
import { dividirEmLotes } from "@/lib/resumoIaAcompanhamento";
import {
  ROTULO_SITUACAO_SANEAMENTO, dataHoraBrasilia, idsParaContinuar, situacaoSaneamento,
  type ItemSaneamento, type Saneamento, type SituacaoSaneamento,
} from "@/lib/saneamentoCarteira";
import { NovoSaneamentoSheet } from "@/components/processos/saneamento/NovoSaneamentoSheet";
import { RelatorioSaneamento } from "@/components/processos/saneamento/RelatorioSaneamento";

type Coord = { id: string; nome: string; acompanhamento_ia_modo: string | null };

const COR_SITUACAO: Record<SituacaoSaneamento, string> = {
  em_andamento: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  interrompido: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  concluido: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  concluido_com_falhas: "border-destructive/40 bg-destructive/10 text-destructive",
};

export default function SaneamentoCarteira() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const { data: coordPadrao } = useCoordenacaoPadrao();
  const [novoAberto, setNovoAberto] = useState(false);
  const [continuar, setContinuar] = useState(false);
  const [rodando, setRodando] = useState<{ id: string; total: number; feitos: number } | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  const pararRef = useRef(false);

  const { data: coords, isLoading: carregandoCoords } = useQuery({
    queryKey: ["saneamento-carteira-coordenacoes"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("coordenacoes").select("id, nome, acompanhamento_ia_modo").order("nome");
      if (error) throw error;
      return (data ?? []) as Coord[];
    },
  });

  const coordParam = params.get("coord");
  const coordId = useMemo(() => {
    const lista = coords ?? [];
    if (coordParam && lista.some((c) => c.id === coordParam)) return coordParam;
    if (coordPadrao && lista.some((c) => c.id === coordPadrao)) return coordPadrao;
    return lista.length === 1 ? lista[0].id : "";
  }, [coords, coordParam, coordPadrao]);
  const coord = coords?.find((c) => c.id === coordId);
  const selecionadoId = params.get("id");
  const filtro = params.get("situacao") ?? "todas";

  const definir = (mudancas: Record<string, string | null>) => {
    setParams((atual) => {
      const novo = new URLSearchParams(atual);
      for (const [k, v] of Object.entries(mudancas)) { if (v) novo.set(k, v); else novo.delete(k); }
      return novo;
    }, { replace: true });
  };

  const { data: historico, isLoading: carregandoHistorico, isError: erroHistorico } = useQuery({
    queryKey: ["saneamento-carteira-historico", coordId],
    enabled: !!coordId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("saneamentos_carteira").select("*")
        .eq("coordenacao_id", coordId).order("iniciado_em", { ascending: false }).limit(200);
      if (error) throw error;
      const lista = (data ?? []) as Saneamento[];
      const ids = [...new Set(lista.map((s) => s.iniciado_por).filter(Boolean))] as string[];
      const nomes = new Map<string, string>();
      if (ids.length) {
        const { data: perfis } = await (supabase as any).from("profiles_basic").select("id, nome").in("id", ids);
        for (const p of (perfis ?? []) as any[]) nomes.set(p.id, p.nome);
      }
      return { lista, nomes };
    },
  });

  // Sem escolha na barra de endereço, abre o saneamento mais recente da coordenação.
  const atual = useMemo(() => {
    const lista = historico?.lista ?? [];
    return lista.find((s) => s.id === selecionadoId) ?? lista[0] ?? null;
  }, [historico, selecionadoId]);
  const nomeDe = (id: string | null) => (id ? historico?.nomes.get(id) ?? "Usuário" : "—");

  const { data: itens, isLoading: carregandoItens } = useQuery({
    queryKey: ["saneamento-carteira-itens", atual?.id],
    enabled: !!atual?.id,
    queryFn: async () => {
      const todos: ItemSaneamento[] = [];
      for (let de = 0; ; de += 1000) {
        const { data, error } = await (supabase as any)
          .from("saneamentos_carteira_itens").select("*")
          .eq("saneamento_id", atual!.id).order("numero").order("id").range(de, de + 999);
        if (error) throw error;
        todos.push(...((data ?? []) as ItemSaneamento[]));
        if (!data || data.length < 1000) break;
      }
      return todos;
    },
  });

  const atualizar = async (id: string) => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["saneamento-carteira-historico"] }),
      qc.invalidateQueries({ queryKey: ["saneamento-carteira-itens", id] }),
    ]);
  };

  // Enquanto consulta, avisa antes de fechar a aba: o que já foi consultado fica gravado, o resto para.
  useEffect(() => {
    if (!rodando) return;
    const avisar = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [rodando]);

  const executar = async (id: string, ids: string[]) => {
    pararRef.current = false;
    setFalha(null);
    setRodando({ id, total: ids.length, feitos: 0 });
    let feitos = 0;
    try {
      for (const lote of dividirEmLotes(ids)) {
        if (pararRef.current) break;
        const { error } = await supabase.functions.invoke("judit-acompanhamento-especial", {
          body: { saneamento: true, manual: true, saneamento_id: id, processo_ids: lote },
        });
        // 409: outra pessoa já consultou este lote neste saneamento; segue para o próximo sem repetir.
        if (error && (error as any)?.context?.status !== 409) throw new Error(await motivoFalhaFuncao(error, "O servidor não concluiu a consulta."));
        feitos += lote.length;
        setRodando({ id, total: ids.length, feitos });
        await atualizar(id);
      }
    } catch (e: any) {
      setFalha(e?.message ?? String(e));
      toast.error("O saneamento parou antes do fim", { description: e?.message ?? String(e) });
    } finally {
      const { data: situacao } = await (supabase as any).rpc("encerrar_saneamento_carteira", { _id: id });
      await atualizar(id);
      await qc.invalidateQueries({ queryKey: ["acompanhamento-eventos"] });
      await qc.invalidateQueries({ queryKey: ["saneamento-carteira-ultimo"] });
      setRodando(null);
      if (situacao === "concluido") toast.success("Saneamento concluído", { description: `${feitos} processo(s) verificados e gravados no histórico.` });
      else if (situacao) toast.message("Saneamento interrompido", { description: "O que foi consultado está gravado. Use Continuar para consultar o restante." });
    }
  };

  const iniciar = async (processoIds: string[]) => {
    if (!coordId || !processoIds.length) return;
    setNovoAberto(false);
    const { data: id, error } = await (supabase as any).rpc("iniciar_saneamento_carteira", {
      _coordenacao_id: coordId, _processo_ids: processoIds,
    });
    if (error || !id) {
      toast.error("Não foi possível abrir o saneamento", { description: error?.message ?? "Tente de novo." });
      return;
    }
    const { data: gravados, error: erroItens } = await (supabase as any)
      .from("saneamentos_carteira_itens").select("processo_id").eq("saneamento_id", id);
    await atualizar(id);
    definir({ coord: coordId, id, situacao: null });
    if (erroItens) { toast.error("Não foi possível ler os processos do saneamento", { description: erroItens.message }); return; }
    await executar(id, ((gravados ?? []) as any[]).map((g) => g.processo_id).filter(Boolean));
  };

  const pendentes = useMemo(() => idsParaContinuar(itens ?? []), [itens]);
  const situacaoAtual = atual ? situacaoSaneamento(atual) : null;
  const podeContinuar = !!atual && !rodando && pendentes.length > 0 && situacaoAtual !== "em_andamento";

  return (
    <MainLayout title="Saneamento da carteira">
      <div className="space-y-6 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button asChild variant="outline" size="sm">
              <Link to="/processos"><ArrowLeft className="mr-2 h-4 w-4" /> Voltar</Link>
            </Button>
            <div>
              <h1 className="flex items-center gap-2 text-xl font-semibold"><ListChecks className="h-5 w-5 text-primary" /> Saneamento da carteira</h1>
              <p className="text-sm text-muted-foreground">Consulta pontual dos processos em Acompanhamento Especial, com o resultado gravado por coordenação.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={coordId || undefined} onValueChange={(v) => definir({ coord: v, id: null, situacao: null })} disabled={!!rodando}>
              <SelectTrigger className="h-9 w-64" aria-label="Coordenação"><SelectValue placeholder={carregandoCoords ? "Carregando…" : "Escolha a coordenação"} /></SelectTrigger>
              <SelectContent>
                {(coords ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" className="h-9" disabled={!coordId || !!rodando} onClick={() => setNovoAberto(true)}>
              <Plus className="mr-2 h-4 w-4" /> Novo saneamento
            </Button>
          </div>
        </div>

        {rodando && (
          <div className="space-y-2 rounded-md border bg-muted/30 p-4" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
              <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin text-primary" /> Consultando… cada lote é gravado assim que termina.</span>
              <span className="flex items-center gap-3">
                <span className="tabular-nums text-xs text-muted-foreground">{rodando.feitos} de {rodando.total}</span>
                <Button variant="outline" size="sm" onClick={() => { pararRef.current = true; }}>Parar depois deste lote</Button>
              </span>
            </div>
            <Progress value={rodando.total ? (rodando.feitos / rodando.total) * 100 : 0} />
          </div>
        )}
        {falha && !rodando && <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{falha}</p>}

        {!coordId ? (
          <Card><CardContent className="p-6 text-sm text-muted-foreground">Escolha uma coordenação para ver os saneamentos.</CardContent></Card>
        ) : (
          <>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Histórico</CardTitle>
                <CardDescription>Todos os saneamentos de {coord?.nome}. Clique em uma linha para abrir o relatório.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="max-h-[320px] overflow-auto rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="whitespace-nowrap">Data e hora</TableHead>
                        <TableHead>Quem fez</TableHead>
                        <TableHead className="text-right">Processos</TableHead>
                        <TableHead className="text-right">Com novidade</TableHead>
                        <TableHead className="text-right">Mov. novas</TableHead>
                        <TableHead className="text-right">Divergências</TableHead>
                        <TableHead className="text-right">Falhas</TableHead>
                        <TableHead>Situação</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {carregandoHistorico ? (
                        <TableRow><TableCell colSpan={8} className="text-sm text-muted-foreground">Carregando histórico…</TableCell></TableRow>
                      ) : erroHistorico ? (
                        <TableRow><TableCell colSpan={8} className="text-sm text-destructive">Não foi possível carregar o histórico desta coordenação.</TableCell></TableRow>
                      ) : (historico?.lista.length ?? 0) === 0 ? (
                        <TableRow><TableCell colSpan={8} className="text-sm text-muted-foreground">Nenhum saneamento feito nesta coordenação. Use “Novo saneamento”.</TableCell></TableRow>
                      ) : historico!.lista.map((s) => {
                        const sit = situacaoSaneamento(s);
                        return (
                          <TableRow
                            key={s.id}
                            tabIndex={0}
                            aria-selected={atual?.id === s.id}
                            className={cn("cursor-pointer", atual?.id === s.id && "bg-muted")}
                            onClick={() => definir({ id: s.id, situacao: null })}
                            onKeyDown={(e) => { if (e.key === "Enter") definir({ id: s.id, situacao: null }); }}
                          >
                            <TableCell className="whitespace-nowrap tabular-nums">{dataHoraBrasilia(s.iniciado_em)}</TableCell>
                            <TableCell>{nomeDe(s.iniciado_por)}</TableCell>
                            <TableCell className="text-right tabular-nums">{s.total_processos}</TableCell>
                            <TableCell className="text-right tabular-nums">{s.com_novidade}</TableCell>
                            <TableCell className="text-right tabular-nums">{s.movimentacoes_novas}</TableCell>
                            <TableCell className="text-right tabular-nums">{s.divergencias}</TableCell>
                            <TableCell className="text-right tabular-nums">{s.falhas + s.sem_dados}</TableCell>
                            <TableCell><Badge variant="outline" className={cn("whitespace-nowrap", COR_SITUACAO[sit])}>{ROTULO_SITUACAO_SANEAMENTO[sit]}</Badge></TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {atual && (
              <Card>
                <CardContent className="space-y-4 p-4 md:p-6">
                  {podeContinuar && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                      <span>{pendentes.length} processo(s) deste saneamento não foram consultados. Nada é retomado sozinho.</span>
                      <Button size="sm" variant="outline" onClick={() => setContinuar(true)}><Play className="mr-2 h-4 w-4" /> Continuar</Button>
                    </div>
                  )}
                  <RelatorioSaneamento
                    saneamento={atual}
                    itens={itens ?? []}
                    carregando={carregandoItens}
                    coordenacao={coord?.nome ?? ""}
                    quemFez={nomeDe(atual.iniciado_por)}
                    filtro={filtro}
                    onFiltro={(v) => definir({ situacao: v === "todas" ? null : v })}
                  />
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      {coord && (
        <NovoSaneamentoSheet
          open={novoAberto}
          onOpenChange={setNovoAberto}
          coordenacaoId={coord.id}
          coordenacaoNome={coord.nome}
          modoIa={coord.acompanhamento_ia_modo}
          onIniciar={(ids) => void iniciar(ids)}
        />
      )}

      <AlertDialog open={continuar} onOpenChange={setContinuar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Consultar os {pendentes.length} processo(s) que faltam?</AlertDialogTitle>
            <AlertDialogDescription>
              Cada processo consultado consome uma consulta da franquia mensal, mesmo sem novidade. Os já consultados neste saneamento não são repetidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (atual) void executar(atual.id, pendentes); }}>Continuar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
