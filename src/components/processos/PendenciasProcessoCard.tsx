import { situacaoEmAberto } from "@/lib/pendenciaEmAberto";
import { sufixoHoraAudiencia } from "@/utils/date";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Gavel, AlertCircle, ListTodo, FileText, Clock, MapPin, User, CalendarDays, Check, X, CalendarClock, Loader2 } from "lucide-react";
import { format, differenceInDays, isPast } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { parseDateSafe as parseDateSafeUtil } from "@/utils/date";
import { SituacaoBadge } from "@/components/situacao/SituacaoBadge";
import { itensDaAba, type AbaAtividadesProcesso } from "@/lib/atividadesProcesso";
import { BaixaRapidaDialog } from "@/components/agenda/BaixaRapidaDialog";

// Parse "YYYY-MM-DD" como data local para evitar deslocamento por timezone.
function parseDateSafe(value: string): Date {
  return parseDateSafeUtil(value) ?? new Date(value);
}

const isPrazoTarefa = (tipo: string | null | undefined) =>
  (tipo || "").toString().trim().toUpperCase() === "PRAZO";

interface PendenciasProcessoCardProps {
  audiencias: any[];
  intimacoes: any[];
  tarefas: any[];
  movimentacoes: any[];
  eventosAgenda?: any[];
  processoId?: string;
  processoNumero?: string;
  onNavigate?: (section: string) => void;
}

export function PendenciasProcessoCard({ 
  audiencias, 
  intimacoes, 
  tarefas, 
  movimentacoes,
  eventosAgenda = [],
  processoId,
  processoNumero,
  onNavigate,
}: PendenciasProcessoCardProps) {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  // "Todas" abre selecionada e lista tudo; "Pendências" mostra só o que está em aberto.
  const [aba, setAba] = useState<AbaAtividadesProcesso>("todas");
  // Baixa pelo mesmo pop-up do Painel de controle: respeita permissões por
  // situação e comentário obrigatório da coordenação.
  const [itemBaixa, setItemBaixa] = useState<any | null>(null);
  const abrirBaixa = (table: string, reg: any) => {
    const base = {
      status: reg.status,
      titulo: reg.titulo || reg.tipo_audiencia || reg.descricao || "",
      coordenacao_id: reg.coordenacao_id ?? null,
      processo: { numero: processoNumero, coordenacao_id: reg.coordenacao_id ?? null },
    };
    if (table === "audiencias_detectadas") {
      setItemBaixa({ ...base, id: `audiencia-det-${reg.id}`, tipo: "audiencia", origem: "audiencia", data_inicio: reg.data_audiencia });
    } else if (table === "tarefas") {
      setItemBaixa({ ...base, id: reg.id, origem: "tarefa", tipo: isPrazoTarefa(reg.tipo_tarefa) ? "prazo" : "tarefa", data_inicio: reg.data_vencimento || reg.data_fatal || null });
    } else {
      setItemBaixa({ ...base, id: reg.id, origem: "evento", tipo: reg.tipo, grupo_parcelas: reg.grupo_parcelas, data_inicio: reg.data_inicio });
    }
  };

  // Pendência = qualquer situação não encerrada (ex.: minutado_revisao) e sem
  // marca de conclusão/tratamento (o status pode ficar desatualizado).
  const tarefaEmAberto = (t: any) =>
    situacaoEmAberto(t.status) && !t.data_cumprimento && !t.tratado_em && !t.concluido_em;
  const eventoEmAberto = (e: any) =>
    situacaoEmAberto(e.status) && !e.concluido_em && !e.tratado_em && !e.data_cumprimento;

  const audienciaEmAberto = (a: any) => situacaoEmAberto(a.status) && !a.concluido_em;
  const intimacaoEmAberto = (i: any) => i.status === "pendente";
  const isParcelamento = (ev: any) => (ev?.tipo || "").toString().toLowerCase() === "parcelamento";
  const prazosTodos = tarefas.filter(t => isPrazoTarefa(t.tipo_tarefa));
  const tarefasTodas = tarefas.filter(t => !isPrazoTarefa(t.tipo_tarefa));
  const totalPendencias =
    audiencias.filter(audienciaEmAberto).length +
    intimacoes.filter(intimacaoEmAberto).length +
    tarefas.filter(tarefaEmAberto).length +
    eventosAgenda.filter(eventoEmAberto).length;
  const totalAtividades = audiencias.length + intimacoes.length + tarefas.length + eventosAgenda.length;

  // Listas exibidas conforme a aba escolhida (sem limite de quantidade).
  const audienciasPendentes = itensDaAba(audiencias, aba, audienciaEmAberto);
  const intimacoesPendentes = itensDaAba(intimacoes, aba, intimacaoEmAberto);
  const prazosPendentes = itensDaAba(prazosTodos, aba, tarefaEmAberto);
  const tarefasPendentes = itensDaAba(tarefasTodas, aba, tarefaEmAberto);
  const eventosSemParcelamento = itensDaAba(eventosAgenda.filter((e: any) => !isParcelamento(e)), aba, eventoEmAberto);
  const parcelamentosPendentes = itensDaAba(eventosAgenda.filter((e: any) => isParcelamento(e)), aba, eventoEmAberto);
  const totalExibido = aba === "todas" ? totalAtividades : totalPendencias;
  const movimentacoesRecentes = movimentacoes.slice(0, 5);

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["audiencias-processo"] }),
      queryClient.invalidateQueries({ queryKey: ["tarefas-processo"] }),
      queryClient.invalidateQueries({ queryKey: ["eventos-processo"] }),
      queryClient.invalidateQueries({ queryKey: ["prazos"] }),
    ]);
  };

  const updateStatus = async (
    table: "audiencias_detectadas" | "tarefas" | "eventos_agenda",
    id: string,
    novoStatus: string,
  ) => {
    setBusyId(id);
    try {
      const patch: Record<string, any> = { status: novoStatus, updated_at: new Date().toISOString() };
      if (table === "tarefas" && novoStatus === "cumprido") {
        patch.data_cumprimento = new Date().toISOString();
      }
      if (table === "eventos_agenda" && novoStatus === "concluido") {
        patch.concluido_em = new Date().toISOString();
      }
      const { error } = await supabase.from(table).update(patch as any).eq("id", id);
      if (error) throw error;
      toast.success(novoStatus === "cancelado" ? "Cancelado" : "Concluído");
      await invalidateAll();
    } catch (e: any) {
      toast.error(e.message || "Erro ao atualizar status");
    } finally {
      setBusyId(null);
    }
  };

  const StatusActions = ({
    id,
    onConcluir,
    onCancelar,
  }: {
    id: string;
    onConcluir: () => void;
    onCancelar: () => void;
  }) => (
    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
      <Button
        size="icon"
        variant="ghost"
        className="h-6 w-6 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
        title="Marcar como Concluída"
        onClick={onConcluir}
        disabled={busyId === id}
      >
        {busyId === id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="h-6 w-6 text-destructive hover:bg-red-50 hover:text-red-700"
        title="Cancelar"
        onClick={onCancelar}
        disabled={busyId === id}
      >
        <X className="w-3.5 h-3.5" />
      </Button>
    </div>
  );

  const formatDate = (date: string | null) => {
    if (!date) return "-";
    try {
      return format(parseDateSafe(date), "dd/MM/yyyy", { locale: ptBR });
    } catch {
      return "-";
    }
  };

  const getDaysLabel = (date: string | null) => {
    if (!date) return null;
    try {
      const d = parseDateSafe(date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const diff = differenceInDays(d, today);
      if (diff < 0) return { label: `${Math.abs(diff)}d atrás`, urgent: true };
      if (diff === 0) return { label: "Hoje", urgent: true };
      if (diff === 1) return { label: "Amanhã", urgent: true };
      if (diff <= 3) return { label: `${diff} dias`, urgent: true };
      return { label: `${diff} dias`, urgent: false };
    } catch {
      return null;
    }
  };

  const navigateCard = (section: string) => {
    onNavigate?.(section);
  };

  const clickableCardClass = () =>
    cn(onNavigate && "cursor-pointer hover:bg-muted/60 transition-colors");

  // Identifica de qual pasta/processo é a pendência (processos distintos podem
  // ter itens com títulos idênticos).
  const ProcTag = () =>
    processoNumero ? (
      <div className="text-[10px] text-muted-foreground/80 font-mono truncate">
        Processo {processoNumero}
      </div>
    ) : null;

  return (
    <>
    <BaixaRapidaDialog
      item={itemBaixa}
      open={!!itemBaixa}
      onOpenChange={(o) => { if (!o) setItemBaixa(null); }}
      onUpdate={() => { void invalidateAll(); }}
    />
    <Card className="border border-border/60 shadow-md">
      <CardHeader className="py-2.5 px-4 bg-sidebar border-b border-border/50">
        <CardTitle className="text-[10px] font-bold uppercase tracking-[0.14em] text-sidebar-foreground flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-gold" />
          Atividades do Processo
          {totalPendencias > 0 && (
            <Badge variant="destructive" title="Pendências em aberto" className="ml-auto text-xs font-bold px-2 shadow-sm">
              {totalPendencias}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <div role="tablist" aria-label="Atividades do processo" className="grid grid-cols-2 border-b border-border/60 bg-muted/30">
        {([
          ["todas", "Todas", totalAtividades],
          ["pendencias", "Pendências", totalPendencias],
        ] as const).map(([valor, rotulo, qtd]) => (
          <button
            key={valor}
            type="button"
            role="tab"
            aria-selected={aba === valor}
            onClick={() => setAba(valor)}
            className={cn(
              "py-2 text-xs font-semibold border-b-2 transition-colors",
              aba === valor
                ? "border-primary text-foreground bg-background"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {rotulo} ({qtd})
          </button>
        ))}
      </div>
      <CardContent className="p-3 space-y-3">
        {/* Audiências Pendentes */}
        {audienciasPendentes.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Gavel className="w-3.5 h-3.5" />
              Audiências ({audienciasPendentes.length})
            </div>
            {audienciasPendentes.map((aud) => {
              const aberto = audienciaEmAberto(aud);
              const days = aberto ? getDaysLabel(aud.data_audiencia) : null;
              return (
                <div
                  key={aud.id}
                  className={cn("text-xs p-2.5 bg-muted/40 rounded-lg border border-border/40 border-l-[3px] border-l-yellow-500 space-y-1", clickableCardClass())}
                  onClick={() => navigateCard("audiencias")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{aud.titulo || aud.tipo_audiencia || "Audiência"}</span>
                    {aud.status && aud.status !== "pendente" && aud.status !== "agendada" && <SituacaoBadge status={aud.status} coordenacaoId={aud.coordenacao_id} className="shrink-0" />}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {days && (
                        <Badge className={cn(
                          "text-[10px] h-5 px-1.5 font-semibold",
                          days.urgent 
                            ? "bg-destructive/15 text-destructive border border-destructive/30" 
                            : "bg-muted text-muted-foreground border border-border"
                        )}>
                          {days.label}
                        </Badge>
                      )}
                      {aberto && <StatusActions
                        id={aud.id}
                        onConcluir={() => abrirBaixa("audiencias_detectadas", aud)}
                        onCancelar={() => abrirBaixa("audiencias_detectadas", aud)}
                      />}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" />
                      {formatDate(aud.data_audiencia)}{sufixoHoraAudiencia(aud)}
                    </span>
                  </div>
                  {aud.local_audiencia && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{aud.local_audiencia}</span>
                    </div>
                  )}
                  {aud.advogado && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <User className="w-3 h-3 shrink-0" />
                      <span className="truncate">{aud.advogado}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Intimações Pendentes */}
        {intimacoesPendentes.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <AlertCircle className="w-3.5 h-3.5" />
              Intimações ({intimacoesPendentes.length})
            </div>
            {intimacoesPendentes.map((int) => {
              const aberto = intimacaoEmAberto(int);
              const days = aberto ? getDaysLabel(int.data_limite) : null;
              return (
                <div
                  key={int.id}
                  className={cn("text-xs p-2.5 bg-muted/40 rounded-lg border border-border/40 border-l-[3px] border-l-red-500 space-y-1", clickableCardClass())}
                  onClick={() => navigateCard("intimacoes")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground break-words min-w-0">
                      {int.tipo_intimacao || int.resumo_objeto || "Intimação"}
                    </span>
                    {days && (
                      <Badge className={cn(
                        "text-[10px] h-5 px-1.5 font-semibold shrink-0",
                        days.urgent
                          ? "bg-destructive/15 text-destructive border border-destructive/30"
                          : "bg-muted text-muted-foreground border border-border"
                      )}>
                        <Clock className="w-2.5 h-2.5 mr-0.5" />
                        {days.label}
                      </Badge>
                    )}
                  </div>
                  {int.data_limite && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <CalendarDays className="w-3 h-3" />
                      <span>Prazo: {formatDate(int.data_limite)}</span>
                    </div>
                  )}
                  {int.vara_camara && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Gavel className="w-3 h-3 shrink-0" />
                      <span className="truncate">{int.vara_camara}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Prazos Pendentes */}
        {prazosPendentes.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5" />
              Prazos ({prazosPendentes.length})
            </div>
            {prazosPendentes.map((t) => {
              const aberto = tarefaEmAberto(t);
              const days = aberto ? getDaysLabel(t.data_vencimento || t.data_fatal) : null;
              return (
                <div
                  key={t.id}
                  className={cn("text-xs p-2.5 bg-muted/40 rounded-lg border border-border/40 border-l-[3px] border-l-destructive space-y-1", clickableCardClass())}
                  onClick={() => navigateCard("prazo")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground break-words min-w-0">{t.titulo}</span>
                    {t.status && t.status !== "pendente" && <SituacaoBadge status={t.status} coordenacaoId={t.coordenacao_id} className="shrink-0" />}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {days && (
                        <Badge className="text-[10px] h-5 px-1.5 font-semibold bg-destructive/15 text-destructive border border-destructive/30">
                          {days.label}
                        </Badge>
                      )}
                      {aberto && <StatusActions
                        id={t.id}
                        onConcluir={() => abrirBaixa("tarefas", t)}
                        onCancelar={() => abrirBaixa("tarefas", t)}
                      />}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground flex-wrap">
                    {t.data_vencimento && (
                      <span className="flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        Limite: {formatDate(t.data_vencimento)}
                      </span>
                    )}
                    {t.data_fatal && (
                      <span className="flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        Fatal: {formatDate(t.data_fatal)}
                      </span>
                    )}
                  </div>
                  {t.descricao && (
                    <p className="text-muted-foreground whitespace-pre-wrap break-words mt-0.5">{t.descricao}</p>
                  )}
                  {t.responsaveis_nomes && (
                    <div className="flex items-start gap-1 text-muted-foreground">
                      <User className="w-3 h-3 shrink-0 mt-0.5" />
                      <span>Responsáveis: {t.responsaveis_nomes}</span>
                    </div>
                  )}
                  <ProcTag />
                </div>
              );
            })}
          </div>
        )}

        {/* Tarefas Pendentes */}
        {tarefasPendentes.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <ListTodo className="w-3.5 h-3.5" />
              Tarefas ({tarefasPendentes.length})
            </div>
            {tarefasPendentes.map((t) => {
              const aberto = tarefaEmAberto(t);
              const days = aberto ? getDaysLabel(t.data_vencimento) : null;
              return (
                <div
                  key={t.id}
                  className={cn(
                    "text-xs p-2.5 bg-muted/40 rounded-lg border border-border/40 border-l-[3px] border-l-blue-500 space-y-1",
                    clickableCardClass()
                  )}
                  onClick={() => navigateCard("tarefas")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground break-words min-w-0">{t.titulo}</span>
                    {t.status && t.status !== "pendente" && <SituacaoBadge status={t.status} coordenacaoId={t.coordenacao_id} className="shrink-0" />}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {days && (
                        <Badge className={cn(
                          "text-[10px] h-5 px-1.5 font-semibold",
                          days.urgent
                            ? "bg-destructive/15 text-destructive border border-destructive/30"
                            : "bg-muted text-muted-foreground border border-border"
                        )}>
                          {days.label}
                        </Badge>
                      )}
                      {aberto && <StatusActions
                        id={t.id}
                        onConcluir={() => abrirBaixa("tarefas", t)}
                        onCancelar={() => abrirBaixa("tarefas", t)}
                      />}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground flex-wrap">
                    {t.data_vencimento && (
                      <span className="flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        Vence: {formatDate(t.data_vencimento)}
                      </span>
                    )}
                    {t.tipo && (
                      <Badge variant="outline" className="text-[10px] h-4 px-1.5 font-medium">
                        {t.tipo}
                      </Badge>
                    )}
                  </div>
                  {(t.responsaveis_nomes || t.responsavel_nome) && (
                    <div className="flex items-start gap-1 text-muted-foreground">
                      <User className="w-3 h-3 shrink-0 mt-0.5" />
                      <span>Responsáveis: {t.responsaveis_nomes || t.responsavel_nome}</span>
                    </div>
                  )}
                  {t.descricao && (
                    <p className="text-muted-foreground whitespace-pre-wrap break-words mt-0.5">{t.descricao}</p>
                  )}
                  <ProcTag />
                </div>
              );
            })}
          </div>
        )}

        {/* Eventos Pendentes */}
        {eventosSemParcelamento.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <CalendarClock className="w-3.5 h-3.5" />
              Eventos ({eventosSemParcelamento.length})
            </div>
            {eventosSemParcelamento.map((ev: any) => {
              const aberto = eventoEmAberto(ev);
              const days = aberto ? getDaysLabel(ev.data_inicio) : null;
              return (
                <div
                  key={ev.id}
                  className={cn("text-xs p-2.5 bg-muted/40 rounded-lg border border-border/40 border-l-[3px] border-l-violet-500 space-y-1", clickableCardClass())}
                  onClick={() => navigateCard("agenda")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground break-words min-w-0">{ev.titulo}</span>
                    {ev.status && ev.status !== "pendente" && <SituacaoBadge status={ev.status} coordenacaoId={ev.coordenacao_id} className="shrink-0" />}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {days && (
                        <Badge className={cn(
                          "text-[10px] h-5 px-1.5 font-semibold",
                          days.urgent
                            ? "bg-destructive/15 text-destructive border border-destructive/30"
                            : "bg-muted text-muted-foreground border border-border"
                        )}>
                          {days.label}
                        </Badge>
                      )}
                      {aberto && <StatusActions
                        id={ev.id}
                        onConcluir={() => abrirBaixa("eventos_agenda", ev)}
                        onCancelar={() => abrirBaixa("eventos_agenda", ev)}
                      />}
                    </div>
                  </div>
                  {ev.data_inicio && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <CalendarDays className="w-3 h-3" />
                      {formatDate(ev.data_inicio)}
                    </div>
                  )}
                  {ev.local && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{ev.local}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Parcelamentos Pendentes */}
        {parcelamentosPendentes.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <CalendarClock className="w-3.5 h-3.5" />
              Parcelamentos ({parcelamentosPendentes.length})
            </div>
            {parcelamentosPendentes.map((ev: any) => {
              const aberto = eventoEmAberto(ev);
              const days = aberto ? getDaysLabel(ev.data_inicio) : null;
              return (
                <div
                  key={ev.id}
                  className={cn("text-xs p-2.5 bg-muted/40 rounded-lg border border-border/40 border-l-[3px] border-l-green-500 space-y-1", clickableCardClass())}
                  onClick={() => navigateCard("parcelamento")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground break-words min-w-0">{ev.titulo}</span>
                    {ev.status && ev.status !== "pendente" && <SituacaoBadge status={ev.status} coordenacaoId={ev.coordenacao_id} className="shrink-0" />}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {days && (
                        <Badge className={cn(
                          "text-[10px] h-5 px-1.5 font-semibold",
                          days.urgent
                            ? "bg-destructive/15 text-destructive border border-destructive/30"
                            : "bg-muted text-muted-foreground border border-border"
                        )}>
                          {days.label}
                        </Badge>
                      )}
                      {aberto && <StatusActions
                        id={ev.id}
                        onConcluir={() => abrirBaixa("eventos_agenda", ev)}
                        onCancelar={() => abrirBaixa("eventos_agenda", ev)}
                      />}
                    </div>
                  </div>
                  {ev.data_inicio && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <CalendarDays className="w-3 h-3" />
                      {formatDate(ev.data_inicio)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Sem pendências */}
        {totalExibido === 0 && (
          <div className="text-center py-6 text-muted-foreground">
            <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-20" />
            <p className="text-xs">{aba === "todas" ? "Nenhuma atividade registrada" : "Nenhuma pendência em aberto"}</p>
          </div>
        )}
      </CardContent>
    </Card>
    </>
  );
}
