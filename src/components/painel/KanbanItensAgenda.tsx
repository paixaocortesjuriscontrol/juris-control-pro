import { usePessoasItens } from "@/hooks/usePessoasItens";
import { PessoasDoItem } from "@/components/comum/PessoasDoItem";
import { useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { paginaKanban } from "@/lib/paginacaoKanban";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ItemAgendaUnificado } from "@/hooks/useAgendaUnificada";
import { isItemRiscado, isItemTratado, isItemConcluidoComSucesso } from "@/components/shared/TratadoCheck";
import { AtividadeBadge } from "@/components/comum/AtividadeBadge";
import { useItensComAtividades, getItemRawId } from "@/hooks/useItensComAtividades";
import { WorkflowBadge } from "@/components/comum/WorkflowBadge";
import { WorkflowEtapasDoItem } from "@/components/workflows/WorkflowEtapasDoItem";
import { ComentarioBadge } from "@/components/comum/ComentarioBadge";
import { AnexoBadge } from "@/components/comum/AnexoBadge";
import { PublicacaoBadge } from "@/components/comum/PublicacaoBadge";
import { AcompanhamentoEspecialBadge } from "@/components/comum/AcompanhamentoEspecialBadge";
import { itemEmAcompanhamentoEspecial } from "@/lib/acompanhamentoEspecialItem";
import { useItensDeWorkflow } from "@/hooks/useItensDeWorkflow";
import { formatDataPublicacao } from "@/hooks/useItensDePublicacao";
import { useItensComComentarios, temComentarioItem, autoriaComentarioItem } from "@/hooks/useItensComComentarios";
import { AlertTriangle, CalendarClock, CalendarDays, CheckCircle2, Clock } from "lucide-react";
import { parseISO, isValid, differenceInCalendarDays } from "date-fns";
import { cn } from "@/lib/utils";
import { isItemAta } from "@/lib/tipoItemAgenda";


interface KanbanItensAgendaProps {
  itens: ItemAgendaUnificado[];
  onItemClick: (item: ItemAgendaUnificado) => void;
  emptyLabel?: string;
  /** IDs de processo em Acompanhamento Especial: mostra a bolinha vermelha "A". */
  processosAcompanhados?: ReadonlySet<string>;
  /** Muda somente quando o usuário troca o recorte, não quando chegam detalhes. */
  escopoPaginacao?: string;
}

type ColunaKey = "vencidos" | "hoje" | "proximos" | "futuro" | "concluidos";

const COLUNAS: Array<{
  key: ColunaKey;
  label: string;
  color: string;
  ring: string;
  icon: typeof AlertTriangle;
}> = [
  { key: "vencidos",   label: "Vencidos",   color: "bg-red-50 dark:bg-red-950/30",       ring: "border-red-300 dark:border-red-800",       icon: AlertTriangle },
  { key: "hoje",       label: "Hoje",       color: "bg-amber-50 dark:bg-amber-950/30",   ring: "border-amber-300 dark:border-amber-800",   icon: Clock },
  { key: "proximos",   label: "Próx. 7 dias", color: "bg-blue-50 dark:bg-blue-950/30",   ring: "border-blue-300 dark:border-blue-800",     icon: CalendarClock },
  { key: "futuro",     label: "Futuro / Sem data", color: "bg-slate-50 dark:bg-slate-900/40", ring: "border-slate-300 dark:border-slate-700", icon: CalendarDays },
  { key: "concluidos", label: "Concluídos", color: "bg-emerald-50 dark:bg-emerald-950/30", ring: "border-emerald-300 dark:border-emerald-800", icon: CheckCircle2 },
];

function getRefDate(item: ItemAgendaUnificado): Date | null {
  // Mesma data usada na Agenda (prazo interno primeiro), para as duas visões baterem.
  const raw = item.data_vencimento ?? item.data_fatal ?? item.data_inicio;
  if (!raw) return null;
  const d = parseISO(raw);
  return isValid(d) ? d : null;
}

/** Data de publicação do item (quando vinda de uma publicação DJEN). */
function getPubDate(item: ItemAgendaUnificado): Date | null {
  const raw = (item as any).data_publicacao_origem;
  if (!raw) return null;
  const d = parseISO(raw);
  return isValid(d) ? d : null;
}

function classifyItem(item: ItemAgendaUnificado): ColunaKey {
  if (isItemTratado(item)) return "concluidos";
  const d = getRefDate(item);
  if (!d) return "futuro";
  const diff = differenceInCalendarDays(d, new Date());
  if (diff < 0) return "vencidos";
  if (diff === 0) return "hoje";
  if (diff <= 7) return "proximos";
  return "futuro";
}

/** Busca as partes (polo ativo/passivo) dos processos exibidos no Kanban. */
function usePartesDosProcessos(itens: ItemAgendaUnificado[]) {
  const ids = useMemo(
    () =>
      Array.from(
        new Set(
          itens
            .map((i) => (i as any).processo?.id || (i as any).processo_id)
            .filter(Boolean) as string[],
        ),
      ).sort(),
    [itens],
  );

  return useQuery({
    queryKey: ["kanban-partes-processos", ids],
    enabled: ids.length > 0,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const map = new Map<string, { ativo: string; passivo: string }>();
      for (let i = 0; i < ids.length; i += 200) {
        const lote = ids.slice(i, i + 200);
        const { data } = await supabase
          .from("processos")
          .select("id, polo_ativo, polo_passivo")
          .in("id", lote);
        (data ?? []).forEach((p: any) =>
          map.set(p.id, {
            ativo: (p.polo_ativo ?? "").trim(),
            passivo: (p.polo_passivo ?? "").trim(),
          }),
        );
      }
      return map;
    },
  });
}

export function KanbanItensAgenda({ itens, onItemClick, emptyLabel = "Nenhum item", processosAcompanhados, escopoPaginacao = "" }: KanbanItensAgendaProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const escopoAnterior = useRef(escopoPaginacao);
  const mudouEscopo = escopoAnterior.current !== escopoPaginacao;
  useEffect(() => {
    if (escopoAnterior.current === escopoPaginacao) return;
    escopoAnterior.current = escopoPaginacao;
    setSearchParams((anteriores) => {
      const proximos = new URLSearchParams(anteriores);
      COLUNAS.forEach((c) => proximos.delete(`kb-${c.key}`));
      return proximos;
    }, { replace: true });
  }, [escopoPaginacao, setSearchParams]);

  const grupos = useMemo(() => {
    const m = new Map<ColunaKey, ItemAgendaUnificado[]>();
    COLUNAS.forEach((c) => m.set(c.key, []));
    itens.forEach((it) => m.get(classifyItem(it))!.push(it));
    // Ordena por data de publicação (mais nova no topo); sem publicação fica ao final e ordena por prazo
    m.forEach((arr) =>
      arr.sort((a, b) => {
        const pa = getPubDate(a)?.getTime() ?? -Infinity;
        const pb = getPubDate(b)?.getTime() ?? -Infinity;
        if (pa !== pb) return pb - pa;
        const da = getRefDate(a)?.getTime() ?? Infinity;
        const db = getRefDate(b)?.getTime() ?? Infinity;
        return da - db;
      }),
    );
    return m;
  }, [itens]);

  const paginas = useMemo(() => new Map(COLUNAS.map((col) => [
    col.key,
    paginaKanban(grupos.get(col.key) ?? [], mudouEscopo ? 0 : Number(searchParams.get(`kb-${col.key}`) ?? 0)),
  ])), [grupos, searchParams, mudouEscopo]);
  const itensVisiveis = useMemo(() => COLUNAS.flatMap((col) => paginas.get(col.key)!.itens), [paginas]);
  const pessoasDe = usePessoasItens(itensVisiveis as any[]);
  const { data: itensComAtividades = new Set<string>() } = useItensComAtividades(itensVisiveis);
  const { data: itensDeWorkflow = new Set<string>() } = useItensDeWorkflow(itensVisiveis);
  const { data: itensComComentarios = new Set<string>() } = useItensComComentarios(itensVisiveis);
  const { data: partesPorProcesso } = usePartesDosProcessos(itensVisiveis);

  const mudarPagina = (coluna: ColunaKey, pagina: number) => {
    setSearchParams((anteriores) => {
      const proximos = new URLSearchParams(anteriores);
      if (pagina === 0) proximos.delete(`kb-${coluna}`);
      else proximos.set(`kb-${coluna}`, String(pagina));
      return proximos;
    }, { replace: true });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
      {COLUNAS.map((col) => {
        const pagina = paginas.get(col.key)!;
        const items = pagina.itens;
        const Icon = col.icon;
        return (
          <section key={col.key} aria-label={col.label} className={cn("rounded-lg border p-2 flex flex-col min-h-[200px]", col.color, col.ring)}>
            <div className="flex items-center gap-2 mb-2 px-1">
              <Icon className="w-4 h-4" />
              <span className="font-semibold text-sm">{col.label}</span>
              <Badge variant="secondary" className="ml-auto text-xs">{pagina.total}</Badge>
            </div>
            {pagina.total > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-1 mb-2 px-1">
                <span className="text-xs text-muted-foreground" aria-live="polite">{pagina.inicio}–{pagina.fim} de {pagina.total.toLocaleString("pt-BR")}</span>
                {pagina.total > 50 && <div className="flex gap-1">
                  <Button variant="outline" size="sm" className="h-7 px-2 text-xs" aria-label={`Anterior — ${col.label}`} disabled={!pagina.temAnterior} onClick={() => mudarPagina(col.key, pagina.pagina - 1)}>Anterior</Button>
                  <Button variant="outline" size="sm" className="h-7 px-2 text-xs" aria-label={`Próxima — ${col.label}`} disabled={!pagina.temProxima} onClick={() => mudarPagina(col.key, pagina.pagina + 1)}>Próxima</Button>
                </div>}
              </div>
            )}
            <div key={pagina.pagina} className="flex flex-col gap-2 overflow-y-auto">
              {items.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-4">{emptyLabel}</p>
              )}
              {items.map((item) => {
                const temAtividade = itensComAtividades.has(getItemRawId(item.id));
                const veioDeWorkflow = itensDeWorkflow.has(getItemRawId(item.id));
                const it: any = item;
                const veioDePublicacao = Boolean(it.data_publicacao_origem);
                const doBanco = partesPorProcesso?.get(it.processo?.id ?? it.processo_id ?? "");
                const ativo = (it.partes_ativas || it.polo_ativo || doBanco?.ativo || "").trim();
                const passivo = (it.partes_passivas || it.polo_passivo || doBanco?.passivo || "").trim();
                return (
                  <Card
                    key={item.id}
                    onClick={() => onItemClick(item)}
                    className="p-2 cursor-pointer hover:shadow-md transition-shadow bg-card"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          "text-xs font-medium line-clamp-2 flex-1",
                          (isItemTratado(item) || isItemRiscado(item)) && "line-through",
                          isItemConcluidoComSucesso(item) && "!text-emerald-800 dark:!text-emerald-300",
                        )}
                      >
                        {item.titulo || "(sem título)"}
                      </p>
                      {isItemAta(item) && (
                        <Badge className="shrink-0 bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-300 dark:border-violet-800 text-[8px] px-1 py-0 h-auto">
                          Ata
                        </Badge>
                      )}
                      {temAtividade && <AtividadeBadge className="w-3.5 h-3.5 text-[8px]" />}
                      {veioDeWorkflow && <WorkflowBadge className="w-3.5 h-3.5 text-[8px]" />}
                       {veioDePublicacao && <PublicacaoBadge className="w-3.5 h-3.5 text-[8px]" />}
                      {temComentarioItem(itensComComentarios, item) && <ComentarioBadge className="w-3.5 h-3.5 text-[8px]" autoria={autoriaComentarioItem(itensComComentarios, item)} />}
                      {(item.anexos_count ?? 0) > 0 && <AnexoBadge className="w-3.5 h-3.5" />}
                      {itemEmAcompanhamentoEspecial(item, processosAcompanhados) && <AcompanhamentoEspecialBadge className="w-3.5 h-3.5 text-[8px]" />}
                    </div>
                    {veioDeWorkflow && <WorkflowEtapasDoItem itemId={item.id} compact />}
                    {item.processo?.numero && (
                      <p className="text-[10px] font-mono text-muted-foreground mt-1 truncate">
                        {item.processo.numero}
                      </p>
                    )}
                    {(it.processo?.id || it.processo_id) && (
                      <p
                        className="text-[10px] text-muted-foreground mt-0.5 space-y-0.5"
                        title={`Reclamante: ${ativo || "—"}\nReclamada: ${passivo || "—"}`}
                      >
                        <span className="block line-clamp-1"><strong>Reclamante:</strong> {ativo || "—"}</span>
                        <span className="block line-clamp-1"><strong>Reclamada:</strong> {passivo || "—"}</span>
                      </p>
                    )}

                    {formatDataPublicacao((item as any).data_publicacao_origem) && (
                      <p className="text-[10px] text-muted-foreground mt-1">
                        <strong>Publicação:</strong> {formatDataPublicacao((item as any).data_publicacao_origem)}
                      </p>
                    )}
                    <PessoasDoItem pessoas={pessoasDe(item)} fallbackResp={item.responsavel?.nome} className="mt-1 text-[10px]" />
                  </Card>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
