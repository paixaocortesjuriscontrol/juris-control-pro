import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { format, parseISO } from "date-fns";
import { toZonedTime } from "date-fns-tz";
import { ptBR } from "date-fns/locale";

const TIME_ZONE_BR = "America/Sao_Paulo";

/**
 * Extrai HH:mm de um valor de data/hora SEMPRE no horário de Brasília.
 * Strings com fuso explícito (Z ou ±hh:mm, ex.: saída de toISOString)
 * são convertidas; strings sem fuso já são tratadas como horário local.
 */
const extrairHoraBrt = (valor: string): string | null => {
  const s = String(valor);
  if (!s.includes("T")) return null;
  if (/([zZ]|[+-]\d{2}:?\d{2})$/.test(s)) {
    const d = parseISO(s);
    if (isNaN(d.getTime())) return null;
    return format(toZonedTime(d, TIME_ZONE_BR), "HH:mm");
  }
  return s.slice(11, 16);
};
import { CheckCircle2, ListChecks, Plus, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TratadoCheck, isItemTratado, isItemRiscado, isItemConcluidoComSucesso } from "@/components/shared/TratadoCheck";
import { labelSituacaoAtividade, atividadeConcluida } from "@/components/comum/ItemAtividades";
import { AtividadeBadge } from "@/components/comum/AtividadeBadge";
import { ComentarioBadge } from "@/components/comum/ComentarioBadge";
import { AnexoBadge } from "@/components/comum/AnexoBadge";
import { getItemRawId } from "@/hooks/useItensComAtividades";
import { WorkflowBadge } from "@/components/comum/WorkflowBadge";
import { WorkflowEtapasDoItem } from "@/components/workflows/WorkflowEtapasDoItem";
import { PublicacaoBadge } from "@/components/comum/PublicacaoBadge";
import { AcompanhamentoEspecialBadge } from "@/components/comum/AcompanhamentoEspecialBadge";
import { itemEmAcompanhamentoEspecial } from "@/lib/acompanhamentoEspecialItem";
import { useItensDeWorkflow } from "@/hooks/useItensDeWorkflow";
import { useItensDePublicacao } from "@/hooks/useItensDePublicacao";
import { useItensComComentarios, temComentarioItem, autoriaComentarioItem } from "@/hooks/useItensComComentarios";
import { CobrancaBotao } from "@/components/comum/CobrancaBotao";
import { CobrancaBadge } from "@/components/comum/CobrancaBadge";
import {
  useCobrancasItens,
  infoCobrancaItem,
  tituloCobranca,
  tipoItemCobranca,
  getEscopoCobrancaPreferido,
  type InfoCobranca,
} from "@/hooks/useCobrancasItens";
import type { ItemAgendaUnificado } from "@/hooks/useAgendaUnificada";
import { partesDoItem, usePartesDosProcessos, type PartesProcesso } from "@/hooks/usePartesDosProcessos";


export const TIPO_TEXTO: Record<string, string> = {
  evento: "text-green-600",
  tarefa: "text-blue-600",
  tarefa_delegada: "text-blue-700",
  prazo: "text-red-600",
  audiencia: "text-yellow-600",
  prazo_parcela: "text-red-500",
  parcelamento: "text-emerald-600",
};

export const TIPO_LABELS: Record<string, string> = {
  evento: "EVENTO",
  tarefa: "TAREFA",
  tarefa_delegada: "DELEGADA",
  prazo: "PRAZO",
  audiencia: "AUDIÊNCIA",
  prazo_parcela: "PARCELA",
  parcelamento: "PARCELAMENTO",
};

const normalize = (s?: string | null) =>
  (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

const isCancelado = (item: ItemAgendaUnificado) =>
  ["cancelado", "cancelada"].includes(normalize(item.status));

export const horaDoItem = (item: ItemAgendaUnificado) => {
  const bruta =
    item.hora_prevista ||
    item.hora_fatal ||
    (item.dia_inteiro ? null : item.data_inicio ? extrairHoraBrt(item.data_inicio) : null);
  if (!bruta) return null;
  const hhmm = String(bruta).slice(0, 5);
  return /^\d{2}:\d{2}$/.test(hhmm) && hhmm !== "00:00" ? hhmm : null;
};

const formatarData = (data?: string | null) => {
  if (!data) return null;
  try {
    const s = String(data);
    // Com fuso explícito, fixa a data no horário de Brasília
    const d = !s.includes("T")
      ? new Date(s + "T00:00:00")
      : /([zZ]|[+-]\d{2}:?\d{2})$/.test(s)
        ? toZonedTime(parseISO(s), TIME_ZONE_BR)
        : parseISO(s);
    if (isNaN(d.getTime())) return null;
    return format(d, "dd/MM/yyyy", { locale: ptBR });
  } catch {
    return null;
  }
};

const formatarHora = (valor?: string | null) => {
  if (!valor) return null;
  const s = String(valor);
  const bruta = s.includes("T") ? extrairHoraBrt(s) : s.slice(0, 5);
  if (!bruta) return null;
  return /^\d{2}:\d{2}$/.test(bruta) && bruta !== "00:00" ? bruta : null;
};

/** Detalhes de data/hora conforme o tipo do item — só o que estiver preenchido. */
export const datasDoItem = (item: ItemAgendaUnificado) => {
  const it = item as any;
  const partes: string[] = [];
  const add = (label: string, valor?: string | null) => {
    if (valor) partes.push(`${label}: ${valor}`);
  };

  switch (item.tipo) {
    case "audiencia": {
      add("Data", formatarData(it.data_audiencia || item.data_inicio));
      add("Hora", formatarHora(it.hora || it.hora_prevista || item.data_inicio));
      break;
    }
    case "prazo": {
      add("Data limite", formatarData(it.data_prevista || item.data_vencimento));
      add("Data fatal", formatarData(item.data_fatal));
      break;
    }
    case "prazo_parcela":
    case "parcelamento": {
      if (it.total_parcelas) partes.push(`Parcelas: ${it.total_parcelas}`);
      if (it.numero_parcela) partes.push(`Parcela nº ${it.numero_parcela}`);
      add("Vencimento", formatarData(item.data_vencimento || item.data_inicio));
      break;
    }
    case "evento": {
      add("Início", formatarData(item.data_inicio));
      add("Hora início", formatarHora(item.data_inicio));
      add("Fim", formatarData(it.data_fim));
      add("Hora fim", formatarHora(it.data_fim));
      break;
    }
    default: {
      // tarefa / tarefa_delegada
      add("Data base", formatarData(it.data_base || it.data_publicacao));
      add("Data prevista", formatarData(it.data_prevista));
      add("Hora prevista", formatarHora(it.hora_prevista));
      add("Data fatal", formatarData(item.data_fatal));
      break;
    }
  }
  return partes;
};

/** Linha de item usada no menu lateral (mesmo layout no Painel de Controle e em Processos). */
export function AgendaItemRow({
  item,
  userId,
  onSelect,
  onBaixar,
  temAtividade,
  veioDeWorkflow,
  veioDePublicacao,
  temComentario,
  autoriaComentario,
  infoCobranca,
  corFaixa,
  partes,
  emAcompanhamento,
}: {
  item: ItemAgendaUnificado;
  userId?: string;
  onSelect: (item: ItemAgendaUnificado) => void;
  /** Quando informado, exibe o atalho de baixa rápida na linha. */
  onBaixar?: (item: ItemAgendaUnificado) => void;
  temAtividade?: boolean;
  veioDeWorkflow?: boolean;
  veioDePublicacao?: boolean;
  temComentario?: boolean;
  autoriaComentario?: "meu" | "outros" | "ambos" | "cobranca" | null;
  infoCobranca?: InfoCobranca | null;
  /** Cor da etapa do workflow (ou do modelo), igual à faixa do calendário. */
  corFaixa?: string | null;
  partes?: PartesProcesso | null;
  /** Processo em Acompanhamento Especial: mostra a bolinha vermelha "A". */
  emAcompanhamento?: boolean;

}) {

  const concluido = isItemTratado(item);
  const riscado = isItemRiscado(item);
  const cancelado = isCancelado(item);
  const hora = horaDoItem(item);
  const sou =
    !!userId &&
    (item.responsavel_id === userId ||
      item.criado_por === userId ||
      item.participantes?.some((p) => p.usuario_id === userId));

  return (
    <div className="relative group">
    <button
      onClick={() => onSelect(item)}
      className="w-full text-left px-4 py-3 flex gap-3 hover:bg-muted/50 transition-colors"
      style={corFaixa && !cancelado ? { borderLeft: `6px solid ${corFaixa}` } : undefined}
    >
      <div className="pt-0.5 flex-shrink-0">
        <TratadoCheck tratado={concluido} size={14} />
      </div>
      <div className="flex-1 min-w-0">
        <p
          className={cn(
            "text-[10px] font-bold tracking-wide",
            TIPO_TEXTO[item.tipo] || "text-muted-foreground"
          )}
        >
          {TIPO_LABELS[item.tipo] || (item.tipo_tarefa ?? item.tipo).toUpperCase()}
        </p>
        <p
          className={cn(
            "text-sm text-foreground leading-snug flex items-center gap-1.5",
            (concluido || riscado) && "line-through",
            isItemConcluidoComSucesso(item) && "!text-emerald-800 dark:!text-emerald-300",
            cancelado && "text-muted-foreground"
          )}
        >
          {item.titulo || TIPO_LABELS[item.tipo] || "Sem título"}
          {hora ? `: ${hora}` : ""}
          {temAtividade && <AtividadeBadge />}
          {veioDeWorkflow && <WorkflowBadge />}
          {veioDePublicacao && <PublicacaoBadge />}
          {temComentario && <ComentarioBadge autoria={autoriaComentario} />}
          {(item.anexos_count ?? 0) > 0 && <AnexoBadge />}
          {emAcompanhamento && <AcompanhamentoEspecialBadge />}
        </p>
        {veioDeWorkflow && <WorkflowEtapasDoItem itemId={item.id} compact />}
        {(item.local || item.descricao) && (
          <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2 mt-0.5">
            {item.local || item.descricao}
          </p>
        )}
        {(item.processo?.assunto || item.processo?.numero) && (
          <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
            {[item.processo?.assunto, item.processo?.numero].filter(Boolean).join(" - ")}
          </p>
        )}
        {(partes?.ativo || partes?.passivo) && (
          <div
            className="mt-0.5 space-y-0.5 text-[11px] leading-snug text-muted-foreground"
            title={`Reclamante: ${partes.ativo || "—"}\nReclamada: ${partes.passivo || "—"}`}
          >
            {partes.ativo && <p className="break-words"><strong>Reclamante:</strong> {partes.ativo}</p>}
            {partes.passivo && <p className="break-words"><strong>Reclamada:</strong> {partes.passivo}</p>}
          </div>
        )}
        {item.responsavel?.nome && (
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Responsável: {item.responsavel.nome}
          </p>
        )}
        {(() => {
          const outros = (item.participantes || [])
            .map((p) => p.usuario?.nome)
            .filter((n): n is string => !!n && n !== item.responsavel?.nome);
          return outros.length > 0 ? (
            <p className="text-[11px] text-muted-foreground mt-0.5">Pessoas: {Array.from(new Set(outros)).join(", ")}</p>
          ) : null;
        })()}
        {item.status && (
          <p className="text-[11px] text-muted-foreground mt-0.5">Situação: {String(item.status).replace(/_/g, " ")}</p>
        )}
        {(() => {
          const datas = datasDoItem(item);
          return datas.length > 0 ? (
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {datas.join("  ·  ")}
            </p>
          ) : null;
        })()}
      </div>
      {sou && (
        <span className="flex-shrink-0 self-start text-[10px] px-1.5 py-0.5 rounded border border-border text-muted-foreground">
          Eu
        </span>
      )}
    </button>
    <div className="absolute right-2 top-2">
      <CobrancaBotao
        itemId={getItemRawId(item.id)}
        tipoItem={tipoItemCobranca(item)}
        info={infoCobranca}
        compacto
      />
    </div>
    {onBaixar && !concluido && (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onBaixar(item);
        }}
        title="Dar baixa nesta pendência"
        className="absolute right-2 bottom-2 flex items-center gap-1 rounded border border-border bg-background/90 px-1.5 py-0.5 text-[10px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-primary hover:border-primary/50"
      >
        <CheckCircle2 className="w-3 h-3" />
        Baixar
      </button>
    )}

    </div>
  );
}

interface DiaAgendaLateralProps {
  dia: Date;
  itens: ItemAgendaUnificado[];
  userId?: string;
  atividades?: any[];
  onSelectItem: (item: ItemAgendaUnificado) => void;
  onSelectAtividade?: (atividade: any) => void;
  /** Criar um novo item já com a data deste dia. */
  onCriarNesteDia?: (tipo: "tarefa" | "evento" | "prazo" | "audiencia" | "parcelamento") => void;
  /** Baixa rápida direto da lista do dia (pop-up). */
  onBaixarItem?: (item: ItemAgendaUnificado) => void;
  modeloPorTarefa?: ReadonlyMap<string, { cor?: string | null }>;
  /** IDs de processo em Acompanhamento Especial: mostra a bolinha vermelha "A". */
  processosAcompanhados?: ReadonlySet<string>;
  onClose: () => void;
}

export function DiaAgendaLateral({
  dia,
  itens,
  userId,
  atividades = [],
  onSelectItem,
  onSelectAtividade,
  onCriarNesteDia,
  onBaixarItem,
  modeloPorTarefa,
  processosAcompanhados,
  onClose,
}: DiaAgendaLateralProps) {
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const termo = busca.trim().toLowerCase();
  const itensFiltrados = useMemo(() => itens.filter((i) => {
    if (filtroTipo !== "todos" && filtroTipo !== "atividade") {
      const k = String(i.tipo_tarefa ?? "").toUpperCase() === "ATA" ? "ata" : i.tipo;
      if (k !== filtroTipo) return false;
    }
    if (filtroTipo === "atividade") return false;
    if (!termo) return true;
    return [i.titulo, i.descricao, i.local, i.processo?.numero, i.processo?.assunto, i.responsavel?.nome, ...(i.participantes || []).map((p) => p.usuario?.nome)]
      .filter(Boolean).join(" ").toLowerCase().includes(termo);
  }), [itens, filtroTipo, termo]);
  const atividadesFiltradas = useMemo(() => atividades.filter((a: any) => {
    if (filtroTipo !== "todos" && filtroTipo !== "atividade") return false;
    if (!termo) return true;
    return [a.titulo, a.observacao].filter(Boolean).join(" ").toLowerCase().includes(termo);
  }), [atividades, filtroTipo, termo]);
  const total = itens.length + atividades.length;
  const contTipo = (k: string) => k === "atividade" ? atividades.length : itens.filter((i) => (String(i.tipo_tarefa ?? "").toUpperCase() === "ATA" ? "ata" : i.tipo) === k).length;

  const itensComAtividades = useMemo(() => {
    const set = new Set<string>();
    atividades.forEach((a) => {
      if (a?.item_id) set.add(getItemRawId(a.item_id));
    });
    return set;
  }, [atividades]);

  const { data: itensDeWorkflow = new Set<string>() } = useItensDeWorkflow(itens);
  const { data: itensDePublicacaoMap = new Map<string, string>() } = useItensDePublicacao(itens, true);
  const itensDePublicacao = useMemo(() => {
    const s = new Set<string>();
    itensDePublicacaoMap.forEach((_, k) => s.add(k));
    return s;
  }, [itensDePublicacaoMap]);
  const { data: itensComComentarios = new Set<string>() } = useItensComComentarios(itens);
  const { data: mapaCobrancas } = useCobrancasItens(itens, getEscopoCobrancaPreferido());
  const { data: partesPorProcesso } = usePartesDosProcessos(itens);
  // Cobranças feitas na tarefa/prazo dono da atividade: a atividade também
  // mostra o selinho.
  const paisDasAtividades = useMemo(
    () =>
      Array.from(
        new Set(
          (atividades || [])
            .map((a: any) => String(a?.item_id ?? ""))
            .filter(Boolean),
        ),
      ).map((id) => ({ id })),
    [atividades],
  );
  const { data: mapaCobrancasAtividades } = useCobrancasItens(
    paisDasAtividades,
    getEscopoCobrancaPreferido(),
  );


  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border flex-shrink-0">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground capitalize truncate">
            {format(dia, "EEE, d MMM yyyy", { locale: ptBR })}
            <span className="text-muted-foreground font-normal">
              {"  ·  "}
              {total} {total === 1 ? "atividade" : "atividades"}
            </span>
          </p>
        </div>
        {onCriarNesteDia && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-7 gap-1 px-2" title="Criar nesta data">
                <Plus className="w-3.5 h-3.5" />
                <span className="text-xs">Criar nesta data</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onCriarNesteDia("tarefa")}>Tarefa</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onCriarNesteDia("prazo")}>Prazo</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onCriarNesteDia("evento")}>Evento</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onCriarNesteDia("audiencia")}>Audiência</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onCriarNesteDia("parcelamento")}>Parcelamento</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {total > 0 && (
        <div className="px-4 py-2 border-b border-border space-y-2 flex-shrink-0">
          <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por título, processo, pessoa..." className="h-8 text-xs" />
          <div className="flex flex-wrap gap-1">
            {[["todos","Todos"],["tarefa","Tarefa"],["prazo","Prazo"],["ata","Ata"],["evento","Evento"],["audiencia","Audiência"],["parcelamento","Parcelamento"],["atividade","Atividade"]].map(([k,l]) => {
              const n = k === "todos" ? total : contTipo(k);
              if (k !== "todos" && n === 0) return null;
              return (
                <button key={k} type="button" onClick={() => setFiltroTipo(k)}
                  className={cn("text-[11px] px-2 py-0.5 rounded-full border", filtroTipo === k ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:bg-muted")}>
                  {l} {n}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <ScrollArea className="flex-1 min-h-0">
        <div className="divide-y divide-border">
          {total === 0 && (
            <p className="p-4 text-xs text-muted-foreground">Nenhuma atividade neste dia.</p>
          )}
          {total > 0 && itensFiltrados.length + atividadesFiltradas.length === 0 && (
            <p className="p-4 text-xs text-muted-foreground">Nenhuma atividade com esses filtros.</p>
          )}
          {itensFiltrados.map((item) => (
            <AgendaItemRow
              key={item.id}
              item={item}
              userId={userId}
              onSelect={onSelectItem}
              onBaixar={onBaixarItem}
              temAtividade={itensComAtividades.has(getItemRawId(item.id))}
              veioDeWorkflow={itensDeWorkflow.has(getItemRawId(item.id))}
              veioDePublicacao={itensDePublicacao.has(getItemRawId(item.id))}
              temComentario={temComentarioItem(itensComComentarios, item)}
              autoriaComentario={autoriaComentarioItem(itensComComentarios, item)}
              infoCobranca={infoCobrancaItem(mapaCobrancas, item)}
              corFaixa={modeloPorTarefa?.get(getItemRawId(item.id))?.cor}
              partes={partesDoItem(item, partesPorProcesso)}
              emAcompanhamento={itemEmAcompanhamentoEspecial(item, processosAcompanhados)}
            />
          ))}
          {atividadesFiltradas.map((a: any) => {
            const concluida = atividadeConcluida(a.situacao);
            const situacao = normalize(a.situacao);
            const cancelada = situacao === "cancelada" || situacao === "cancelado";
            const sou = !!userId && a.responsavel_id === userId;
            return (
              <button
                key={`ativ-${a.id}`}
                onClick={() => onSelectAtividade?.(a)}
                className="w-full text-left px-4 py-3 flex gap-3 hover:bg-muted/50 transition-colors"
              >
                <div className="pt-0.5 flex-shrink-0">
                  {concluida ? (
                    <TratadoCheck tratado size={14} />
                  ) : (
                    <ListChecks className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold tracking-wide text-blue-600 dark:text-blue-400">
                    ATIVIDADE
                  </p>
                  <p
                    className={cn(
                      "text-sm text-foreground leading-snug",
                      cancelada && "line-through text-muted-foreground"
                    )}
                  >
                    {a.titulo || "Atividade"}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Situação: {labelSituacaoAtividade(a.situacao)}
                  </p>
                  {a.observacao && (
                    <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2 mt-0.5">
                      {a.observacao}
                    </p>
                  )}
                </div>
                <div className="flex-shrink-0 self-start flex items-center gap-1">
                  {(() => {
                    const infoAtiv =
                      infoCobrancaItem(mapaCobrancasAtividades, { id: String(a.item_id ?? "") }) ||
                      infoCobrancaItem(mapaCobrancas, { id: String(a.item_id ?? "") });
                    return infoAtiv ? (
                      <CobrancaBadge
                        simbolo={infoAtiv.simbolo}
                        hoje={infoAtiv.hoje}
                        title={tituloCobranca(infoAtiv)}
                        className="w-4 h-4 text-[9px]"
                      />
                    ) : null;
                  })()}
                  {sou && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded border border-border text-muted-foreground">
                      Eu
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
