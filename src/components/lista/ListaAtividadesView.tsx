import { poloAtivoComSubstituido } from "@/lib/poloAtivoComSubstituido";
import { usePessoasItens } from "@/hooks/usePessoasItens";
import { PessoasDoItem } from "@/components/comum/PessoasDoItem";
import { formatInTimeZone } from "date-fns-tz";
import { SituacaoBadge } from "@/components/situacao/SituacaoBadge";
import { useSessionState } from "@/hooks/useSessionState";
import { Fragment, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Filter,
  Loader2,
  Plus,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { TratadoCheck, isItemRiscado, isItemTratado } from "@/components/shared/TratadoCheck";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCoordenacoesFull } from "@/hooks/useCoordenacoes";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatDataPublicacao } from "@/hooks/useItensDePublicacao";
import { useSidebarCollapsed } from "@/contexts/SidebarContext";
import { fetchIdsPorEtiquetas, useEtiquetasDeItens } from "@/hooks/useEtiquetas";
import { EtiquetaFilter } from "@/components/etiquetas/EtiquetaFilter";
import { EtiquetaPicker } from "@/components/etiquetas/EtiquetaPicker";
import { EdicaoItemPanel } from "@/components/agenda/EdicaoItemPanel";
import { ItemDrawer } from "@/components/agenda/ItemDrawer";
import { AtividadeBadge } from "@/components/comum/AtividadeBadge";
import { ComentarioBadge } from "@/components/comum/ComentarioBadge";
import { AnexoBadge } from "@/components/comum/AnexoBadge";
import { AcompanhamentoEspecialBadge } from "@/components/comum/AcompanhamentoEspecialBadge";
import { WorkflowBadge } from "@/components/comum/WorkflowBadge";
import { WorkflowEtapasDoItem } from "@/components/workflows/WorkflowEtapasDoItem";
import { PublicacaoBadge } from "@/components/comum/PublicacaoBadge";
import { useItensDeWorkflow } from "@/hooks/useItensDeWorkflow";
import { useItensDePublicacao } from "@/hooks/useItensDePublicacao";
import { itemEmAcompanhamentoEspecial } from "@/lib/acompanhamentoEspecialItem";
import { useItensComComentarios, temComentarioItem, autoriaComentarioItem } from "@/hooks/useItensComComentarios";
import { CobrancaBotao } from "@/components/comum/CobrancaBotao";
import { useCobrancasItens, infoCobrancaItem, getEscopoCobrancaPreferido } from "@/hooks/useCobrancasItens";

import { useItensComAtividades, getItemRawId } from "@/hooks/useItensComAtividades";
import { AGENDA_INFINITE_QUERY_KEY, type ItemAgendaUnificado } from "@/hooks/useAgendaUnificada";
import { isItemAta, rotuloTipoItem, corHeaderItem, corFaixaItem } from "@/lib/tipoItemAgenda";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { Prazo } from "@/hooks/usePrazos";
import { concluirItensEmLote } from "@/lib/concluirItensEmLote";
import { resumoConclusaoLote, separarItensParaConclusao } from "@/lib/planoConclusaoLote";
import { MSG_SOMENTE_RESPONSAVEL } from "@/hooks/usePodeAlterarItem";
import { ConferenciaLoteSheet } from "./ConferenciaLoteSheet";
import { DesfazerUltimoLote } from "./DesfazerUltimoLote";
import { EVENTO_ABRIR_DESFAZER } from "@/lib/desfazerConclusaoLote";
import { invalidarItensAgenda } from "@/lib/invalidarItensAgenda";
import { podeSelecionarItemLista } from "@/lib/selecaoItensLista";
import { primeiraLinhaObservacao, trechosObservacao, textoObservacaoSemTags } from "@/lib/primeiraLinhaObservacao";

const PAGE_SIZE = 50;

type Filters = {
  search: string;
  status: string;
  prioridade: string;
  tipo: string;
  responsavelId: string;
  coordenacaoId: string;
  dataDe: string;
  dataAte: string;
};

type ListaRow = Prazo | ItemAgendaUnificado;

function isAgendaItem(row: ListaRow): row is ItemAgendaUnificado {
  return "origem" in row && "tipo" in row;
}


const PRIO_BADGE: Record<string, string> = {
  urgente: "bg-red-100 text-red-700 border-red-200",
  alta: "bg-orange-100 text-orange-700 border-orange-200",
  media: "bg-blue-100 text-blue-700 border-blue-200",
  baixa: "bg-slate-100 text-slate-700 border-slate-200",
};

const PRIO_LABEL: Record<string, string> = {
  urgente: "Urgente",
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};

const TIPO_LABELS: Record<string, string> = {
  tarefa: "Tarefa",
  evento: "Evento",
  prazo: "Prazo",
  audiencia: "Audiência",
  parcelamento: "Parcelamento recorrente",
  prazo_parcela: "Parcela",
  ata: "Ata",
};

function fmtDate(s?: string | null) {
  if (!s) return "—";
  try {
    return format(parseISO(s), "dd/MM/yyyy", { locale: ptBR });
  } catch {
    return "—";
  }
}

function initials(name?: string | null) {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");
}

function tarefaToAgendaItem(tarefa: ListaRow): ItemAgendaUnificado {
  if (isAgendaItem(tarefa)) return tarefa;
  const tipoUpper = (tarefa.tipo_tarefa ?? "").toUpperCase().trim();
  const tipo = tipoUpper === "PRAZO"
    ? "prazo"
    : tipoUpper === "AUDIÊNCIA" || tipoUpper === "AUDIENCIA"
      ? "audiencia"
      : tipoUpper === "EVENTO"
        ? "evento"
        : tipoUpper === "PARCELAMENTO" || tipoUpper === "PARCELAMENTO_RECORRENTE"
          ? "parcelamento"
          : "tarefa";
  return {
    ...tarefa,
    tipo,
    origem: "tarefa",
    data_inicio: tarefa.data_vencimento ? `${tarefa.data_vencimento}T00:00:00` : tarefa.created_at,
    data_fim: null,
    dia_inteiro: true,
    local: null,
    recorrente: false,
    recorrencia_tipo: null,
    concluido_em: tarefa.data_cumprimento,
    updated_at: tarefa.created_at,
  } as ItemAgendaUnificado;
}

const defaultFilters: Filters = {
  search: "",
  status: "all",
  prioridade: "all",
  tipo: "all",
  responsavelId: "all",
  coordenacaoId: "",
  dataDe: "",
  dataAte: "",
};

interface ListaAtividadesViewProps {
  embedded?: boolean;
  onRequestNovo?: () => void;
  /** Quando informado, a tela hospedeira controla a ficha aberta pelo clique. */
  onItemClick?: (item: ItemAgendaUnificado) => void;
  /**
   * Quando informado, a lista usa exatamente os itens já carregados/filtrados pela Agenda.
   */
  externalItems?: ItemAgendaUnificado[];
  externalLoading?: boolean;
  /** Ainda chegam itens complementares: mostra as linhas, avisa e segura as ações em lote. */
  externalCompletando?: boolean;
  /**
   * Quando definido, sobrescreve o filtro de coordenação interno.
   * Use "" (string vazia) ou "all" para não filtrar por coordenação (admin vendo tudo).
   */
  forcedCoordenacaoId?: string;
  /**
   * Quando definido, fixa o responsável da lista (ex.: modo Pessoal mostra apenas tarefas do usuário).
   */
  forcedResponsavelId?: string;
  /**
   * Filtro de etiquetas controlado pela tela que embute a lista.
   * Usado quando o filtro aparece fora da lista (ex.: ao lado da data no Painel).
   */
  etiquetasValue?: string[];
  onEtiquetasChange?: (ids: string[]) => void;
  /** Esconde a linha própria de etiquetas quando a tela que embute já mostra o filtro. */
  ocultarFiltroEtiquetas?: boolean;
  /**
   * IDs de processo em Acompanhamento Especial (da tela hospedeira). Quando
   * informado, as atividades desses processos ganham a bolinha vermelha "A".
   */
  processosAcompanhados?: ReadonlySet<string>;
  /** Mostra, junto da data limite, a data-base ou o dia do cadastro (conferência). */
  dataApoio?: "base" | "cadastro";
}

export default function ListaAtividadesView({
  embedded = false,
  onRequestNovo,
  onItemClick,
  externalItems,
  externalLoading = false,
  externalCompletando = false,
  forcedCoordenacaoId,
  forcedResponsavelId,
  etiquetasValue,
  onEtiquetasChange,
  ocultarFiltroEtiquetas = false,
  processosAcompanhados,
  dataApoio,
}: ListaAtividadesViewProps = {}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useSessionState<Filters>(`lista-atv-filtros:${forcedCoordenacaoId ?? ""}:${forcedResponsavelId ?? ""}`, defaultFilters);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detalhesPrazo, setDetalhesPrazo] = useState<ItemAgendaUnificado | null>(null);
  const [detalhesEditOnOpen, setDetalhesEditOnOpen] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [confirmarLoteOpen, setConfirmarLoteOpen] = useState(false);
  const [etiquetasInterno, setEtiquetasInterno] = useSessionState<string[]>("lista-atv-etiquetas", []);
  // Quando a tela que embute controla o filtro (Painel mostra ao lado da data), usa o valor dela.
  const etiquetasFiltro = etiquetasValue ?? etiquetasInterno;
  const setEtiquetasFiltro = (ids: string[]) => {
    if (onEtiquetasChange) onEtiquetasChange(ids);
    else setEtiquetasInterno(ids);
  };
  const [sortData, setSortData] = useSessionState<{ field: string; dir: "asc" | "desc" }>("lista-atv-sort", { field: "publicacao", dir: "desc" });
  const { setCollapsed } = useSidebarCollapsed();

  const debouncedSearch = useDebouncedValue(filters.search, 300);
  const usingExternalItems = externalItems !== undefined;
  const showLocalFilters = !usingExternalItems;

  // (Sem split-screen — clique abre um dialog modal)

  const { data: coordenacoes, isLoading: coordenacoesLoading } = useCoordenacoesFull();

  // Responsáveis para filtro
  const { data: responsaveis } = useQuery({
    queryKey: ["lista-atividades-responsaveis"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, nome")
        .order("nome", { ascending: true })
        .limit(500);
      if (error) throw error;
      return data || [];
    },
  });


  // Sincroniza com o escopo forçado (vindo do Painel de Controle, por ex.)
  useEffect(() => {
    if (forcedCoordenacaoId !== undefined) {
      const next = forcedCoordenacaoId === "all" ? "" : forcedCoordenacaoId;
      setFilters((f) => (f.coordenacaoId === next ? f : { ...f, coordenacaoId: next }));
    }
  }, [forcedCoordenacaoId]);

  useEffect(() => {
    if (forcedResponsavelId !== undefined) {
      const next = forcedResponsavelId || "all";
      setFilters((f) => (f.responsavelId === next ? f : { ...f, responsavelId: next }));
    }
  }, [forcedResponsavelId]);

  // Auto-selecionar coordenação do usuário (somente quando não há escopo forçado)
  useEffect(() => {
    if (forcedCoordenacaoId !== undefined) return;
    if (filters.coordenacaoId === "" && coordenacoes && coordenacoes.length > 0) {
      setFilters((f) => ({ ...f, coordenacaoId: coordenacoes[0].id }));
    }
  }, [coordenacoes, filters.coordenacaoId, forcedCoordenacaoId]);

  // Reset página quando filtros mudam
  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [
    debouncedSearch,
    filters.status,
    filters.prioridade,
    filters.tipo,
    filters.responsavelId,
    filters.coordenacaoId,
    filters.dataDe,
    filters.dataAte,
    etiquetasFiltro,
  ]);

  const queryKey = useMemo(
    () => [
      "lista-atividades",
      {
        ...filters,
        search: debouncedSearch,
        page,
        etiquetas: [...etiquetasFiltro].sort(),
      },
    ],
    [filters, debouncedSearch, page, etiquetasFiltro],
  );

  const { data: result, isLoading: queryLoading } = useQuery({
    queryKey,
    enabled: !usingExternalItems && !coordenacoesLoading && (
      forcedCoordenacaoId !== undefined ||
      filters.coordenacaoId !== "" ||
      (coordenacoes?.length ?? 0) === 0
    ),
    queryFn: async () => {
      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const today = new Date().toISOString().split("T")[0];

      if (["evento", "parcelamento"].includes(filters.tipo)) {
        let q = supabase
          .from("eventos_agenda")
          .select("*, processo:processos!eventos_agenda_processo_id_fkey(id, numero, assunto, coordenacao_id)", { count: "estimated" })
          .eq("tipo", filters.tipo)
          .order("data_inicio", { ascending: false })
          .range(from, to);

        if (filters.status !== "all") {
          q = q.eq("status", filters.status === "cumprido" ? "concluido" : filters.status);
        }
        if (filters.coordenacaoId) q = q.eq("processo.coordenacao_id", filters.coordenacaoId);
        if (filters.dataDe) q = q.gte("data_inicio", `${filters.dataDe}T00:00:00`);
        if (filters.dataAte) q = q.lte("data_inicio", `${filters.dataAte}T23:59:59`);
        if (debouncedSearch) q = q.ilike("titulo", `%${debouncedSearch.trim()}%`);

        const { data, error, count } = await q;
        if (error) throw error;
        return {
          rows: (data || []).map((e: any) => ({
            ...e,
            origem: "evento",
            data_vencimento: e.data_inicio?.slice(0, 10) || null,
            data_cumprimento: e.concluido_em,
            prioridade: "media",
            responsavel: null,
          })) as any[],
          count: count || 0,
        };
      }

      const selectFields = filters.coordenacaoId
        ? `
          id, titulo, descricao, data_vencimento, status, prioridade,
          processo_id, responsavel_id, observacoes, data_cumprimento,
          created_at, criado_por, identificador_projuris, tipo_tarefa,
          data_base, data_fatal, criado_por_nome, concluido_por_nome,
          grupos_trabalho, marcadores, quadro_kanban,
          processo:processos!inner(id, numero, assunto, coordenacao_id),
          responsavel:profiles!tarefas_responsavel_id_fkey(id, nome)
        `
        : `
          id, titulo, descricao, data_vencimento, status, prioridade,
          processo_id, responsavel_id, observacoes, data_cumprimento,
          created_at, criado_por, identificador_projuris, tipo_tarefa,
          data_base, data_fatal, criado_por_nome, concluido_por_nome,
          grupos_trabalho, marcadores, quadro_kanban,
          processo:processos!tarefas_processo_id_fkey(id, numero, assunto),
          responsavel:profiles!tarefas_responsavel_id_fkey(id, nome)
        `;

      let q = supabase
        .from("tarefas")
        .select(selectFields, { count: "estimated" })
        .order("created_at", { ascending: false, nullsFirst: false })
        .range(from, to);

      if (filters.coordenacaoId) {
        q = q.eq("processo.coordenacao_id", filters.coordenacaoId);
      }
      if (filters.status !== "all") {
        if (filters.status === "atrasado") {
          q = q.neq("status", "cumprido").lt("data_vencimento", today);
        } else {
          q = q.eq("status", filters.status as "pendente" | "cumprido" | "atrasado");
        }
      }
      if (filters.prioridade !== "all") {
        q = q.eq(
          "prioridade",
          filters.prioridade as "baixa" | "media" | "alta" | "urgente",
        );
      }
      if (filters.tipo !== "all") {
        if (filters.tipo === "evento") q = q.eq("tipo_tarefa", "EVENTO");
        else if (filters.tipo === "prazo") q = q.eq("tipo_tarefa", "PRAZO");
        else if (filters.tipo === "audiencia")
          q = q.in("tipo_tarefa", ["AUDIÊNCIA", "AUDIENCIA"]);
        else if (filters.tipo === "parcelamento")
          q = q.in("tipo_tarefa", ["PARCELAMENTO", "PARCELAMENTO_RECORRENTE"]);
        else if (filters.tipo === "tarefa")
          q = q.not(
            "tipo_tarefa",
            "in",
            "(EVENTO,PRAZO,AUDIÊNCIA,AUDIENCIA,PARCELAMENTO,PARCELAMENTO_RECORRENTE)"
          );
      }
      if (filters.responsavelId !== "all") {
        q = q.eq("responsavel_id", filters.responsavelId);
      }
      if (etiquetasFiltro.length > 0) {
        const ids = await fetchIdsPorEtiquetas("tarefa", etiquetasFiltro);
        if (ids.length === 0) return { rows: [] as Prazo[], count: 0 };
        q = q.in("id", ids);
      }
      if (filters.dataDe) {
        q = q.gte("data_vencimento", filters.dataDe);
      }
      if (filters.dataAte) {
        q = q.lte("data_vencimento", filters.dataAte);
      }
      if (debouncedSearch) {
        const searchTrim = debouncedSearch.trim();
        const digits = searchTrim.replace(/\D/g, "");
        // Se parece um número de processo (6+ dígitos), busca por processo.numero
        if (digits.length >= 6) {
          // O campo "numero" no banco contém pontuação (ex: 0058600-96.2024.8.04.1000),
          // então um ilike com apenas dígitos nunca casa. Intercalamos % entre os
          // dígitos para permitir os separadores (-, ., /) entre eles.
          const pattern = `%${digits.split("").join("%")}%`;
          let pq = supabase
            .from("processos")
            .select("id")
            .ilike("numero", pattern)
            .limit(500);
          if (filters.coordenacaoId) {
            pq = pq.eq("coordenacao_id", filters.coordenacaoId);
          }
          const { data: procs, error: procErr } = await pq;
          if (procErr) throw procErr;
          const procIds = (procs || []).map((p: any) => p.id);
          if (procIds.length === 0) {
            return { rows: [] as Prazo[], count: 0 };
          }
          q = q.in("processo_id", procIds);
        } else {
          q = q.or(
            `titulo.ilike.%${searchTrim}%,identificador_projuris.ilike.%${searchTrim}%`,
          );
        }
      }

      const { data, error, count } = await q;
      if (error) throw error;
      return {
        rows: (data || []) as unknown as Prazo[],
        count: count || 0,
      };
    },
  });

  /** Ids dos itens marcados com alguma das etiquetas filtradas. */
  const { data: idsPorEtiqueta } = useQuery({
    queryKey: ["lista-atividades-etiqueta-ids", [...etiquetasFiltro].sort()],
    enabled: etiquetasFiltro.length > 0,
    queryFn: () => fetchIdsPorEtiquetas("tarefa", etiquetasFiltro),
  });

  const etiquetaIdsSet = useMemo(
    () => (etiquetasFiltro.length > 0 ? new Set(idsPorEtiqueta || []) : null),
    [etiquetasFiltro, idsPorEtiqueta],
  );

  const externalRows = useMemo(() => {
    if (!usingExternalItems) return [];
    const base = etiquetaIdsSet
      ? (externalItems || []).filter((i: any) => etiquetaIdsSet.has(i.id))
      : externalItems || [];
    // Ordena pelo campo de data selecionado; sem valor mantém a ordem original
    const getTs = (r: any): number => {
      const d = sortData.field === "publicacao"
        ? r?.data_publicacao_origem
        : sortData.field === "limite"
          ? (r?.data_vencimento || r?.data_inicio)
          : sortData.field === "fatal"
            ? r?.data_fatal
            : sortData.field === "base"
              ? (r as any)?.data_base
              : r?.data_publicacao_origem;
      if (!d) return sortData.dir === "desc" ? -Infinity : Infinity;
      const t = new Date(d).getTime();
      return Number.isFinite(t) ? t : (sortData.dir === "desc" ? -Infinity : Infinity);
    };
    const ordenado = [...base].sort((a: any, b: any) => {
      const ta = getTs(a);
      const tb = getTs(b);
      return sortData.dir === "desc" ? tb - ta : ta - tb;
    });
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE;
    return ordenado.slice(from, to) as ListaRow[];
  }, [externalItems, page, usingExternalItems, etiquetaIdsSet, sortData]);

  const rows: ListaRow[] = usingExternalItems ? externalRows : (result?.rows || []);
  const pessoasDe = usePessoasItens(rows as any[]);
  const processoIdsPartes = useMemo(
    () => Array.from(new Set(rows.map((r: any) => r.processo?.id || r.processo_id).filter(Boolean))) as string[],
    [rows],
  );
  const { data: partesPorProcesso = {} } = useQuery({
    queryKey: ["lista-atividades-partes", processoIdsPartes.join(",")],
    enabled: processoIdsPartes.length > 0,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const map: Record<string, { ativo: string; passivo: string; substituido?: string | null }> = {};
      for (let i = 0; i < processoIdsPartes.length; i += 200) {
        const { data, error } = await supabase
          .from("processos")
          .select("id, polo_ativo, substituido_nome, polo_passivo")
          .in("id", processoIdsPartes.slice(i, i + 200));
        if (error) throw error;
        (data || []).forEach((p: any) => {
          map[p.id] = { ativo: p.polo_ativo ?? "", passivo: p.polo_passivo ?? "", substituido: p.substituido_nome };
        });
      }
      return map;
    },
  });
  const { data: itensComAtividades = new Set<string>() } = useItensComAtividades(rows.map(tarefaToAgendaItem));
  const itensOrigem = useMemo(() => rows.map(tarefaToAgendaItem), [rows]);
  const { data: itensDeWorkflow = new Set<string>() } = useItensDeWorkflow(itensOrigem as any);
  const { data: itensDePublicacao } = useItensDePublicacao(itensOrigem as any, true);
  const { data: itensComComentarios = new Set<string>() } = useItensComComentarios(rows.map(tarefaToAgendaItem));
  const { data: mapaCobrancas } = useCobrancasItens(rows.map(tarefaToAgendaItem), getEscopoCobrancaPreferido());

  const total = usingExternalItems
    ? (etiquetaIdsSet
        ? (externalItems || []).filter((i: any) => etiquetaIdsSet.has(i.id)).length
        : externalItems?.length || 0)
    : (result?.count || 0);
  const isLoading = usingExternalItems ? externalLoading : queryLoading;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const idsPorEntidade = useMemo(() => {
    const m: Record<"tarefa" | "audiencia" | "evento", string[]> = { tarefa: [], audiencia: [], evento: [] };
    rows.forEach((r: any) => {
      const id = idEtiquetaLinha(r);
      if (id) m[entidadeEtiquetaLinha(r)].push(id);
    });
    return m;
  }, [rows]);
  const { data: etqTarefas } = useEtiquetasDeItens("tarefa", idsPorEntidade.tarefa);
  const { data: etqAudiencias } = useEtiquetasDeItens("audiencia", idsPorEntidade.audiencia);
  const { data: etqEventos } = useEtiquetasDeItens("evento", idsPorEntidade.evento);
  const etiquetasDaLinha = (r: any) => {
    const id = idEtiquetaLinha(r);
    if (!id) return [];
    const e = entidadeEtiquetaLinha(r);
    return (e === "audiencia" ? etqAudiencias : e === "evento" ? etqEventos : etqTarefas)?.get(id) || [];
  };

  // Lookup de criadores para eventos que não têm responsável nem participante
  const criadorIds = useMemo(() => {
    const ids = new Set<string>();
    rows.forEach((r: any) => {
      if (!r.responsavel?.nome && !r.participantes?.length && r.criado_por) {
        ids.add(r.criado_por);
      }
    });
    return [...ids];
  }, [rows]);

  const { data: criadoresLookup } = useQuery({
    queryKey: ["lista-criadores-lookup", criadorIds],
    queryFn: async () => {
      if (criadorIds.length === 0) return {} as Record<string, string>;
      const { data } = await supabase.from("profiles").select("id,nome").in("id", criadorIds);
      const map: Record<string, string> = {};
      (data || []).forEach((p: any) => { map[p.id] = p.nome; });
      return map;
    },
    enabled: criadorIds.length > 0,
  });

  // Lookup dos advogados vinculados às audiências visíveis (audiencias_advogados)
  const audienciaIds = useMemo(() => {
    const ids = new Set<string>();
    rows.forEach((r: any) => {
      const rid = String(r.id ?? "");
      if (rid.startsWith("audiencia-det-")) {
        ids.add(rid.replace("audiencia-det-", ""));
      }
    });
    return [...ids];
  }, [rows]);

  const { data: audienciaAdvogadosLookup } = useQuery({
    queryKey: ["lista-audiencia-advogados", audienciaIds],
    queryFn: async () => {
      const map: Record<string, string[]> = {};
      if (audienciaIds.length === 0) return map;
      const { data: rels } = await supabase
        .from("audiencias_advogados")
        .select("audiencia_id, advogado_id")
        .in("audiencia_id", audienciaIds);
      const advIds = [...new Set((rels || []).map((r: any) => r.advogado_id))];
      if (advIds.length === 0) return map;
      const { data: profs } = await supabase
        .from("profiles")
        .select("id,nome")
        .in("id", advIds);
      const nameById: Record<string, string> = {};
      (profs || []).forEach((p: any) => { nameById[p.id] = p.nome; });
      (rels || []).forEach((r: any) => {
        const nome = nameById[r.advogado_id];
        if (!nome) return;
        if (!map[r.audiencia_id]) map[r.audiencia_id] = [];
        if (!map[r.audiencia_id].includes(nome)) map[r.audiencia_id].push(nome);
      });
      return map;
    },
    enabled: audienciaIds.length > 0,
  });

  // Eventos/tarefas sem responsável direto: lê os vínculos (evento_responsaveis/tarefa_responsaveis) da página visível.
  const semRespIds = useMemo(() => {
    const ids = new Set<string>();
    rows.forEach((r: any) => {
      const rid = String(r.id ?? "");
      if (rid.startsWith("audiencia-det-") || r.responsavel?.nome || r.participantes?.length) return;
      const m = rid.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
      if (m) ids.add(m[0]);
    });
    return [...ids].sort();
  }, [rows]);

  const { data: vinculoRespLookup } = useQuery({
    queryKey: ["lista-vinculo-responsaveis", semRespIds],
    queryFn: async () => {
      const map: Record<string, string[]> = {};
      const [ev, ta] = await Promise.all([
        supabase.from("evento_responsaveis").select("evento_id, usuario_id").in("evento_id", semRespIds),
        supabase.from("tarefa_responsaveis").select("tarefa_id, usuario_id").in("tarefa_id", semRespIds),
      ]);
      const rels = [
        ...((ev.data as any[]) || []).map((r) => [r.evento_id, r.usuario_id]),
        ...((ta.data as any[]) || []).map((r) => [r.tarefa_id, r.usuario_id]),
      ] as [string, string][];
      const uids = [...new Set(rels.map((r) => r[1]))];
      if (!uids.length) return map;
      const { data: profs } = await supabase.from("profiles").select("id,nome").in("id", uids);
      const nome: Record<string, string> = {};
      (profs || []).forEach((p: any) => { nome[p.id] = p.nome; });
      rels.forEach(([item, u]) => {
        const n = nome[u]; if (!n) return;
        (map[item] ||= []).includes(n) || map[item].push(n);
      });
      return map;
    },
    enabled: semRespIds.length > 0,
    staleTime: 60_000,
  });

  // Carrega os detalhes apenas das audiências na página visível, sem ampliar a busca da agenda.
  const { data: audienciaDetalhesLookup } = useQuery({
    queryKey: ["lista-audiencia-detalhes", audienciaIds],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audiencias_detectadas")
        .select("id,tipo_audiencia,modalidade,local_audiencia,forum,sala_forum,vara_camara,comarca,preposto,testemunhas")
        .in("id", audienciaIds);
      if (error) throw error;
      return Object.fromEntries((data || []).map((audiencia) => [audiencia.id, audiencia]));
    },
    enabled: audienciaIds.length > 0,
    staleTime: 60_000,
  });

  const dataHoraCadastro = (v: string) => {
    const d = new Date(v);
    return isNaN(d.getTime())
      ? ""
      : d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).replace(",", "");
  };

  function fmtDateTime(dateStr?: string | null, horaStr?: string | null) {
    if (!dateStr) return "—";
    try {
      const d = parseISO(dateStr);
      const dataFmt = format(d, "dd/MM/yyyy", { locale: ptBR });
      if (horaStr) return `${dataFmt} ${horaStr}`;
      // Data/hora com fuso (ex.: audiências gravadas em UTC) sempre em horário de Brasília.
      if (/[T ]\d{2}:\d{2}.*(Z|[+-]\d{2}(:?\d{2})?)$/.test(dateStr)) {
        const dataBrt = formatInTimeZone(new Date(dateStr), "America/Sao_Paulo", "dd/MM/yyyy");
        const horaBrt = formatInTimeZone(new Date(dateStr), "America/Sao_Paulo", "HH:mm");
        return horaBrt === "00:00" ? dataBrt : `${dataBrt} ${horaBrt}`;
      }
      const timePart = dateStr.includes("T") ? dateStr.split("T")[1] : "";
      if (timePart && timePart !== "00:00:00" && timePart !== "00:00") {
        const t = timePart.slice(0, 5);
        return `${dataFmt} ${t}`;
      }
      return dataFmt;
    } catch {
      return "—";
    }
  }

  function renderResponsavel(row: any) {
    const pessoasRow = pessoasDe(row);
    if (pessoasRow && (pessoasRow.resp.length || pessoasRow.env.length)) {
      return <PessoasDoItem pessoas={pessoasRow} className="whitespace-normal" />;
    }
    // Audiências: sempre priorizar os advogados vinculados (não o criador)
    const rid = String(row.id ?? "");
    if (rid.startsWith("audiencia-det-")) {
      const audId = rid.replace("audiencia-det-", "");
      const nomes = audienciaAdvogadosLookup?.[audId] || [];
      if (nomes.length > 0) {
        const nome = nomes[0];
        return (
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-6 w-6 rounded-full bg-primary/15 text-primary text-[9px] font-semibold flex items-center justify-center shrink-0">
              {initials(nome)}
            </div>
            <span className="text-[11px] text-foreground truncate">
              {nome}{nomes.length > 1 ? ` +${nomes.length - 1}` : ""}
            </span>
          </div>
        );
      }
      return <span className="text-muted-foreground text-[11px]">—</span>;
    }
    if (row.responsavel?.nome) {
      return (
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-6 w-6 rounded-full bg-primary/15 text-primary text-[9px] font-semibold flex items-center justify-center shrink-0">
            {initials(row.responsavel.nome)}
          </div>
          <span className="text-[11px] text-foreground truncate">{row.responsavel.nome}</span>
        </div>
      );
    }
    {
      const m = rid.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
      const nomesV = (m && vinculoRespLookup?.[m[0]]) || [];
      if (nomesV.length && !row.participantes?.length) {
        return (
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-6 w-6 rounded-full bg-primary/15 text-primary text-[9px] font-semibold flex items-center justify-center shrink-0">
              {initials(nomesV[0])}
            </div>
            <span className="text-[11px] text-foreground truncate">
              {nomesV[0]}{nomesV.length > 1 ? ` +${nomesV.length - 1}` : ""}
            </span>
          </div>
        );
      }
    }
    const parts = row.participantes as { usuario?: { nome: string } }[] | undefined;
    if (parts && parts.length > 0) {
      const nomes = parts.filter((p: any) => p.usuario?.nome).map((p: any) => p.usuario.nome);
      const nome = nomes[0];
      if (nome) {
        return (
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-6 w-6 rounded-full bg-primary/15 text-primary text-[9px] font-semibold flex items-center justify-center shrink-0">
              {initials(nome)}
            </div>
            <span className="text-[11px] text-foreground truncate">
              {nome}{nomes.length > 1 ? ` +${nomes.length - 1}` : ""}
            </span>
          </div>
        );
      }
    }
    return <span className="text-muted-foreground text-[11px]">—</span>;
  }

  // A marcação vale só para as linhas que estão na tela: quando a Lista troca de
  // dia, busca, aba ou página e entram linhas novas, tudo é desmarcado; quando
  // linhas apenas saem, elas deixam de estar marcadas. Assim o lote nunca pega
  // o que carregou depois.
  const chaveLinhas = useMemo(() => rows.map((r) => r.id).sort().join("|"), [rows]);
  const linhasAnterioresRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const atuais = new Set(chaveLinhas ? chaveLinhas.split("|") : []);
    const anteriores = linhasAnterioresRef.current;
    linhasAnterioresRef.current = atuais;
    let entrouLinhaNova = false;
    atuais.forEach((id) => { if (!anteriores.has(id)) entrouLinhaNova = true; });
    setSelected((sel) => {
      if (sel.size === 0) return sel;
      if (entrouLinhaNova) return new Set();
      const mantidas = [...sel].filter((id) => atuais.has(id));
      return mantidas.length === sel.size ? sel : new Set(mantidas);
    });
  }, [chaveLinhas]);

  // Só entra no lote o que está visível e marcado agora.
  const linhasMarcadas = rows.filter((r) => selected.has(r.id));
  const planoLote = separarItensParaConclusao(linhasMarcadas.map((r) => tarefaToAgendaItem(r)));

  const selectableRows = rows.filter((r) => podeSelecionarItemLista(tarefaToAgendaItem(r)));
  const allSelected = selectableRows.length > 0 && selectableRows.every((r) => selected.has(r.id));
  const someSelected = selected.size > 0 && !allSelected;

  function toggleAll() {
    if (allSelected) {
      const next = new Set(selected);
      selectableRows.forEach((r) => next.delete(r.id));
      setSelected(next);
    } else {
      const next = new Set(selected);
      selectableRows.forEach((r) => next.add(r.id));
      setSelected(next);
    }
  }

  function toggleOne(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  }

  function concluirEmLote() {
    if (linhasMarcadas.length === 0) return;
    setConfirmarLoteOpen(true);
  }

  async function executarConclusaoEmLote() {
    setConfirmarLoteOpen(false);
    if (planoLote.abertos.length === 0) return;
    setBulkLoading(true);
    try {
      const r = await concluirItensEmLote(planoLote.abertos);
      await invalidarItensAgenda(queryClient);
      // Ficam marcadas só as recusadas, para a pessoa ver quais foram.
      setSelected(new Set(r.semPermissao.map((i) => String(i.id))));
      const texto = resumoConclusaoLote({
        concluidos: r.concluidos,
        ignorados: planoLote.ignorados.length,
        semPermissao: r.semPermissao.length,
      });
      if (r.semPermissao.length > 0) {
        const nomes = r.semPermissao.slice(0, 5).map((i) => i.titulo || "(sem título)").join("; ");
        const resto = r.semPermissao.length > 5 ? `; e mais ${r.semPermissao.length - 5}` : "";
        toast.warning(texto, { description: `Não concluídas: ${nomes}${resto}. ${MSG_SOMENTE_RESPONSAVEL}`, duration: 15000 });
      } else {
        toast.success(texto, r.concluidos > 0 ? {
          duration: 12000,
          action: { label: "Desfazer", onClick: () => window.dispatchEvent(new Event(EVENTO_ABRIR_DESFAZER)) },
        } : undefined);
      }
    } catch (e: any) {
      toast.error("Erro ao concluir em lote: " + (e?.message || ""));
    } finally {
      setBulkLoading(false);
    }
  }

  const hasActiveFilters =
    filters.status !== "all" ||
    filters.prioridade !== "all" ||
    filters.tipo !== "all" ||
    filters.responsavelId !== "all" ||
    !!filters.dataDe ||
    !!filters.dataAte ||
    !!filters.search;

  return (
    <>
      {!embedded && (
        <div className="flex items-center justify-between px-4 lg:px-6 py-3 border-b bg-card">
          <div>
            <h2 className="text-base font-bold">Lista de atividades</h2>
            <p className="text-xs text-muted-foreground">
              {total.toLocaleString("pt-BR")} atividade(s) encontrada(s)
            </p>
          </div>
          <Button onClick={() => onRequestNovo?.()} className="gap-2">
            <Plus className="h-4 w-4" /> Novo
          </Button>
        </div>
      )}
      <div className={cn(
        "flex flex-col gap-4 bg-muted/30",
        embedded ? "p-3 md:p-4" : "p-4 lg:p-6 min-h-[calc(100vh-4rem)]"
      )}>

        <div
          className={cn(
            "grid grid-cols-1",
            showLocalFilters ? "gap-4 lg:grid-cols-[280px_1fr]" : "gap-2 lg:grid-cols-1"
          )}
        >
          {!showLocalFilters && !ocultarFiltroEtiquetas && (
            <div className="col-span-full">
              <EtiquetaFilter
                modulo="itens"
                coordenacaoId={forcedCoordenacaoId && forcedCoordenacaoId !== "all" ? forcedCoordenacaoId : undefined}
                estrito
                value={etiquetasFiltro}
                onChange={(ids) => { setEtiquetasFiltro(ids); setPage(1); }}
              />
            </div>
          )}
          {/* Filtros laterais */}
          {showLocalFilters && <Card className="p-4 h-fit lg:sticky lg:top-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Filter className="h-4 w-4" /> Filtros
              </div>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => setFilters({ ...defaultFilters, coordenacaoId: filters.coordenacaoId })}
                >
                  <X className="h-3 w-3 mr-1" /> Limpar
                </Button>
              )}
            </div>
            <Separator />

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Buscar
              </label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={filters.search}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, search: e.target.value }))
                  }
                  placeholder="Título, identificador ou nº processo"
                  className="pl-7 h-8 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Etiquetas
              </label>
              <EtiquetaFilter
                modulo="itens"
                coordenacaoId={filters.coordenacaoId || undefined}
                estrito
                value={etiquetasFiltro}
                onChange={(ids) => { setEtiquetasFiltro(ids); setPage(1); }}
              />
            </div>

            <div className="space-y-2">
              {!embedded && <>
              <label className="text-xs font-medium text-muted-foreground">
                Coordenação
              </label>
              <Select
                value={filters.coordenacaoId || "_none"}
                onValueChange={(v) =>
                  setFilters((f) => ({ ...f, coordenacaoId: v === "_none" ? "" : v }))
                }
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">Todas</SelectItem>
                  {coordenacoes?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              </>}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Status
              </label>
              <Select
                value={filters.status}
                onValueChange={(v) => setFilters((f) => ({ ...f, status: v }))}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="atrasado">Atrasado</SelectItem>
                  <SelectItem value="cumprido">Concluída</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Prioridade
              </label>
              <Select
                value={filters.prioridade}
                onValueChange={(v) => setFilters((f) => ({ ...f, prioridade: v }))}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="urgente">Urgente</SelectItem>
                  <SelectItem value="alta">Alta</SelectItem>
                  <SelectItem value="media">Média</SelectItem>
                  <SelectItem value="baixa">Baixa</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Tipo
              </label>
              <Select
                value={filters.tipo}
                onValueChange={(v) => setFilters((f) => ({ ...f, tipo: v }))}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="tarefa">Tarefa</SelectItem>
                  <SelectItem value="evento">Evento</SelectItem>
                  <SelectItem value="prazo">Prazo</SelectItem>
                  <SelectItem value="audiencia">Audiência</SelectItem>
                  <SelectItem value="parcelamento">Parcelamento recorrente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Responsável
              </label>
              <Select
                value={filters.responsavelId}
                onValueChange={(v) =>
                  setFilters((f) => ({ ...f, responsavelId: v }))
                }
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="all">Todos</SelectItem>
                  {responsaveis?.map((r: any) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Vencimento de
              </label>
              <Input
                type="date"
                value={filters.dataDe}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, dataDe: e.target.value }))
                }
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Vencimento até
              </label>
              <Input
                type="date"
                value={filters.dataAte}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, dataAte: e.target.value }))
                }
                className="h-8 text-sm"
              />
            </div>
          </Card>}

          {/* Tabela */}
          <Card className="overflow-hidden">
            {/* Toolbar de bulk */}
            <div className="flex items-center justify-between border-b px-3 py-2 bg-muted/40 flex-shrink-0">
              <div className="text-xs text-muted-foreground">
                {selected.size > 0
                  ? `${linhasMarcadas.length} selecionada(s)`
                  : `Página ${page} de ${totalPages}`}
              </div>
              <div className="flex items-center gap-2">
                <DesfazerUltimoLote />
                {selected.size > 0 && (
                  <Button
                    size="sm"
                    variant="default"
                    disabled={bulkLoading || externalCompletando}
                    title={externalCompletando ? "Aguarde a lista terminar de carregar" : undefined}
                    onClick={concluirEmLote}
                    className="h-7 gap-1.5"
                  >
                    {bulkLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    Concluir em lote
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table className="text-xs w-full table-fixed">
                <colgroup>
                  <col className="w-9" />
                  <col />
                  <col className="w-[160px]" />
                  <col className="w-[130px]" />
                  <col className="w-[120px]" />
                  <col className="w-[100px]" />
                  <col className="w-[120px]" />
                  <col className="w-[70px]" />
                </colgroup>
                <TableHeader className="bg-muted/60 sticky top-0 z-10">
                  <TableRow className="h-9">
                    <TableHead className="w-8 px-2 whitespace-nowrap">
                      <Checkbox
                        checked={
                          allSelected
                            ? true
                            : someSelected
                              ? "indeterminate"
                              : false
                        }
                        onCheckedChange={toggleAll}
                        disabled={externalCompletando}
                        aria-label="Selecionar todos"
                      />
                    </TableHead>
                    <TableHead className="h-9 font-semibold text-left">Processo / Atividade</TableHead>
                    <TableHead className="h-9 font-semibold text-left whitespace-nowrap">Responsáveis e envolvidos</TableHead>
                    <TableHead className="h-9 font-semibold text-left whitespace-nowrap">
                      <button
                        onClick={() => {
                          const cycle: Record<string, { field: string; dir: "asc" | "desc" }> = {
                            "publicacao-desc": { field: "limite", dir: "asc" },
                            "limite-asc": { field: "limite", dir: "desc" },
                            "limite-desc": { field: "fatal", dir: "asc" },
                            "fatal-asc": { field: "fatal", dir: "desc" },
                            "fatal-desc": { field: "publicacao", dir: "asc" },
                            "publicacao-asc": { field: "publicacao", dir: "desc" },
                          };
                          const key = `${sortData.field}-${sortData.dir}`;
                          setSortData(cycle[key] ?? { field: "publicacao", dir: "desc" });
                        }}
                        title="Só muda a ordem das linhas; não filtra. Clique para trocar."
                        className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        Limite
                        <span className="text-[10px] font-normal text-muted-foreground">
                          (Ordem: {sortData.field === "publicacao" ? "Publicação" : sortData.field === "limite" ? "Limite" : "Fatal"}
                          {sortData.dir === "asc" ? " ↑" : " ↓"})
                        </span>
                      </button>
                    </TableHead>
                    <TableHead className="h-9 font-semibold text-left whitespace-nowrap">Fatal</TableHead>
                    <TableHead className="h-9 font-semibold text-left whitespace-nowrap">Prioridade</TableHead>
                    <TableHead className="h-9 font-semibold text-left whitespace-nowrap">Status</TableHead>
                    <TableHead className="h-9 font-semibold whitespace-nowrap text-right pr-3">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 10 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={8}>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="h-32 text-center text-muted-foreground"
                      >
                        Nenhuma atividade encontrada.
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((r) => {
                      const item = tarefaToAgendaItem(r);
                      const isSel = selected.has(r.id);
                      const audiencia = item.tipo === "audiencia"
                        ? audienciaDetalhesLookup?.[getItemRawId(r.id)]
                        : undefined;
                      const observacaoTrechos = trechosObservacao(primeiraLinhaObservacao((r as any).observacoes));
                      const observacao = observacaoTrechos.length > 0 && observacaoTrechos.some((t) => t.texto.trim());
                      const detalhesAudiencia = item.tipo === "audiencia" ? [
                        ["Tipo", audiencia?.tipo_audiencia],
                        ["Modalidade", audiencia?.modalidade],
                        ["Local", audiencia?.local_audiencia || item.local],
                        ["Fórum", audiencia?.forum !== audiencia?.local_audiencia ? audiencia?.forum : null],
                        ["Sala", audiencia?.sala_forum],
                        ["Vara / Câmara", audiencia?.vara_camara],
                        ["Comarca", audiencia?.comarca],
                        ["Preposto", audiencia?.preposto],
                        ["Testemunhas", audiencia?.testemunhas],
                      ].filter(([, valor]) => typeof valor === "string" && valor.trim()) : [];
                      const abrir = (e: ReactMouseEvent) => {
                        const tgt = e.target as HTMLElement;
                        if (tgt.closest("[data-stop]")) return;
                        if (onItemClick) onItemClick(item);
                        else setDetalhesPrazo(item);
                      };
                      const rowCls = cn("cursor-pointer align-top border-0", isSel && "bg-muted/50");
                      const faixaStyle = { boxShadow: `inset 4px 0 0 0 ${corFaixaItem(item)}` };
                      const partesAtivo = (r as any).processo_id ? poloAtivoComSubstituido((r as any).partes_ativas || partesPorProcesso[(r as any).processo_id]?.ativo, partesPorProcesso[(r as any).processo_id]?.substituido) : null;
                      const partesPassivo = (r as any).processo_id ? ((r as any).partes_passivas || partesPorProcesso[(r as any).processo_id]?.passivo) : null;
                      const pub = formatDataPublicacao((r as any).data_publicacao_origem);
                      return (
                        <Fragment key={r.id}>
                        <TableRow
                          data-state={isSel ? "selected" : undefined}
                          className={rowCls}
                          onClick={abrir}
                        >
                          <TableCell className="px-2 pt-3 pb-1 align-top" style={faixaStyle} data-stop>
                            <Checkbox
                              checked={isSel}
                              disabled={!podeSelecionarItemLista(item)}
                              onCheckedChange={() => toggleOne(r.id)}
                            />
                          </TableCell>
                          <TableCell className="pt-3 pb-1 align-top">
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono text-[11px] text-primary font-semibold">
                                  {r.identificador_projuris || r.processo?.numero || "Sem processo"}
                                </span>
                                <Badge variant="outline" className={cn("font-normal text-[9px] px-1 py-0", isItemAta(item) && "border-violet-300 dark:border-violet-800 text-violet-700 dark:text-violet-300")}>
                                  {rotuloTipoItem(item, TIPO_LABELS)}
                                </Badge>
                              </div>
                              <div className="font-semibold text-[13px] text-foreground break-words leading-snug flex items-center gap-1">
                                <TratadoCheck tratado={isItemTratado({ ...item, ...r })} />
                                <span className={cn((isItemTratado({ ...item, ...r }) || isItemRiscado({ ...item, ...r })) && "line-through")}>
                                  {r.titulo || "(sem título)"}
                                </span>
                                {itensComAtividades.has(getItemRawId(r.id)) && <AtividadeBadge className="w-3.5 h-3.5 text-[8px]" />}
                                {temComentarioItem(itensComComentarios, r as any) && <ComentarioBadge className="w-3.5 h-3.5 text-[8px]" autoria={autoriaComentarioItem(itensComComentarios, r as any)} />}
                                {(item.anexos_count ?? 0) > 0 && <AnexoBadge className="w-3.5 h-3.5" />}
                                {itensDeWorkflow.has(getItemRawId(r.id)) && <WorkflowBadge className="w-3.5 h-3.5 text-[8px]" />}
                                {!!itensDePublicacao?.has(getItemRawId(r.id)) && <PublicacaoBadge className="w-3.5 h-3.5 text-[8px]" />}
                                {itemEmAcompanhamentoEspecial(item, processosAcompanhados) && <AcompanhamentoEspecialBadge className="w-3.5 h-3.5 text-[8px]" />}
                                <span data-stop className="inline-flex">
                                  <CobrancaBotao
                                    itemId={getItemRawId(r.id)}
                                    tipoItem={item.tipo === "prazo" ? "prazo" : "tarefa"}
                                    info={infoCobrancaItem(mapaCobrancas, { id: r.id })}
                                    compacto
                                  />
                                </span>
                              </div>
                              {itensDeWorkflow.has(getItemRawId(r.id)) && <WorkflowEtapasDoItem itemId={r.id} compact />}
                            </div>
                          </TableCell>
                          <TableCell className="pt-3 pb-1 align-top">
                            {renderResponsavel(r)}
                          </TableCell>
                          <TableCell className="pt-3 pb-1 align-top text-[11px] font-medium whitespace-nowrap">
                            {fmtDateTime(item.data_vencimento || item.data_inicio, (r as any).hora_fatal)}
                            {dataApoio === "base" && (item as any).data_base && (
                              <div className="font-normal text-muted-foreground">Data-base: {fmtDateTime((item as any).data_base)}</div>
                            )}
                            {dataApoio === "cadastro" && item.created_at && (
                              <div className="font-normal text-muted-foreground">Cadastro: {dataHoraCadastro(item.created_at)}</div>
                            )}
                          </TableCell>
                          <TableCell className="pt-3 pb-1 align-top text-[11px] whitespace-nowrap">
                            {item.data_fatal ? fmtDateTime(item.data_fatal, (r as any).hora_fatal) : <span className="text-muted-foreground">—</span>}
                          </TableCell>
                          <TableCell className="pt-3 pb-1 align-top">
                            <Badge
                              variant="outline"
                              className={cn(
                                "font-normal text-[10px] px-1.5 py-0",
                                PRIO_BADGE[r.prioridade] || "",
                              )}
                            >
                              {PRIO_LABEL[r.prioridade] || r.prioridade || "—"}
                            </Badge>
                          </TableCell>
                          <TableCell className="pt-3 pb-1 align-top">
                            <SituacaoBadge
                              status={r.status}
                              coordenacaoId={(r as any).coordenacao_id ?? (r as any).processo?.coordenacao_id ?? filters.coordenacaoId}
                            />
                          </TableCell>
                          <TableCell className="pt-3 pb-1 align-top text-right pr-3" data-stop>
                            <div className="flex items-center justify-end gap-0.5">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                title="Editar"
                                onClick={() => {
                                  setDetalhesPrazo(item);
                                  setDetalhesEditOnOpen(true);
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                        <TableRow data-state={isSel ? "selected" : undefined} className={cn(rowCls, !observacao && "border-b")} onClick={abrir}>
                          <TableCell style={faixaStyle} />
                          <TableCell colSpan={7} className="pt-0 pb-2 text-[11px] text-muted-foreground">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              {r.processo?.assunto && <span className="text-foreground/80">{r.processo.assunto}</span>}
                              {item.tipo === "audiencia" && detalhesAudiencia.map(([rotulo, valor]) => (
                                <span key={rotulo}><span className="font-medium text-foreground/70">{rotulo}:</span> {valor}</span>
                              ))}
                              {item.tipo !== "audiencia" && (r as any).local && <span><span className="font-medium text-foreground/70">Local:</span> {(r as any).local}</span>}
                              {((r as any).orgao || (r as any).orgao_julgador) && <span><span className="font-medium text-foreground/70">Órgão:</span> {(r as any).orgao || (r as any).orgao_julgador}</span>}
                              {(r as Prazo).data_base && <span><span className="font-medium text-foreground/70">Base:</span> {fmtDateTime((r as Prazo).data_base)}</span>}
                              {pub && <span><span className="font-medium text-foreground/70">Publicação:</span> {pub}</span>}
                              <div data-stop className="inline-flex">
                                <EtiquetaPicker
                                  entidade={entidadeEtiquetaLinha(r)}
                                  entidadeId={idEtiquetaLinha(r)}
                                  coordenacaoId={(r as any).processo?.coordenacao_id ?? undefined}
                                  etiquetaIds={etiquetasDaLinha(r)}
                                  compact
                                />
                              </div>
                            </div>
                            {(r as any).processo_id && (
                              <div className="mt-0.5">
                                <span className="font-medium text-foreground/70">Reclamante:</span> {partesAtivo || "—"}
                                <span className="mx-2">x</span>
                                <span className="font-medium text-foreground/70">Reclamada:</span> {partesPassivo || "—"}
                              </div>
                            )}

                          </TableCell>
                        </TableRow>
                        {observacao && (
                          <TableRow data-state={isSel ? "selected" : undefined} className={cn(rowCls, "border-b")} onClick={abrir}>
                            <TableCell style={faixaStyle} />
                            <TableCell colSpan={7} className="pt-0 pb-3 text-[11px]">
                              <div className="truncate" title={textoObservacaoSemTags((r as any).observacoes)}>
                                <span className="font-medium text-muted-foreground">Observação:</span>{" "}
                                {observacaoTrechos.map((t, i) => t.destaque ? <strong key={i} className="font-semibold text-foreground">{t.texto}</strong> : <span key={i}>{t.texto}</span>)}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                        </Fragment>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Paginação inferior */}
            <div className="flex items-center justify-between border-t px-3 py-2 text-xs text-muted-foreground flex-shrink-0">
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {total.toLocaleString("pt-BR")} resultado(s)
                {externalCompletando && !isLoading && (
                  <span className="ml-1 inline-flex items-center gap-1" data-testid="lista-completando">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Buscando…
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Anterior
                </Button>
                <span>
                  {page} / {totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Próxima <ChevronRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </div>
          </Card>

        </div>
      </div>

      {/* Edição em painel sobreposto (igual ao modo Agenda) */}
      <ItemDrawer
        open={!!detalhesPrazo}
        onOpenChange={(o) => {
          if (!o) {
            setDetalhesPrazo(null);
            setDetalhesEditOnOpen(false);
          }
        }}
        titulo={detalhesPrazo?.titulo || "Detalhe do item"}
        processoId={detalhesPrazo?.processo?.id ?? detalhesPrazo?.processo_id ?? null}
        processoNumero={detalhesPrazo?.processo?.numero ?? null}
        corHeader={detalhesPrazo ? corHeaderItem(detalhesPrazo) : undefined}
      >
        {detalhesPrazo && (
          <EdicaoItemPanel
            key={detalhesPrazo.id}
            item={detalhesPrazo}
            hideHeader
            onClose={() => {
              setDetalhesPrazo(null);
              setDetalhesEditOnOpen(false);
            }}
            onUpdate={() => {
              queryClient.invalidateQueries({ queryKey: ["lista-atividades"] });
              queryClient.invalidateQueries({ queryKey: [AGENDA_INFINITE_QUERY_KEY] });
            }}
          />
        )}
      </ItemDrawer>

      <ConferenciaLoteSheet
        open={confirmarLoteOpen}
        onOpenChange={setConfirmarLoteOpen}
        titulo={planoLote.abertos.length > 0
          ? `Concluir ${planoLote.abertos.length} atividade(s)?`
          : "Nenhuma atividade a concluir marcada"}
        descricao={
          (planoLote.abertos.length > 0
            ? "Confira a lista abaixo. Ao confirmar, estas atividades passam para concluídas."
            : "As atividades marcadas já estão concluídas ou canceladas.") +
          (planoLote.ignorados.length > 0 && planoLote.abertos.length > 0
            ? ` ${planoLote.ignorados.length} marcada(s) já está(ão) concluída(s) ou cancelada(s) e não será(ão) alterada(s).`
            : "")
        }
        linhas={planoLote.abertos.map((item: any) => {
          const responsaveis = (pessoasDe(item)?.resp ?? []).join(", ");
          const data = String(item.data_vencimento ?? item.data_inicio ?? "").slice(0, 10);
          return {
            id: String(item.id),
            titulo: item.titulo || "(sem título)",
            detalhes: [
              item.processo?.numero || "Sem processo",
              responsaveis ? `Responsável: ${responsaveis}` : "",
              data ? `Limite: ${data.split("-").reverse().join("/")}` : "",
              `Situação: ${String(item.status || "pendente").replace(/_/g, " ")}`,
            ],
          };
        })}
        rotuloConfirmar={`Concluir ${planoLote.abertos.length} atividade(s)`}
        onConfirmar={planoLote.abertos.length > 0 ? executarConclusaoEmLote : undefined}
      />
    </>

  );
}

/** Etiquetas gravam o UUID real do item e a entidade certa (audiência/evento/tarefa). */
function entidadeEtiquetaLinha(r: any): "tarefa" | "audiencia" | "evento" {
  const id = String(r?.id ?? "");
  if (r?.tipo === "audiencia" || id.startsWith("audiencia-det-")) return "audiencia";
  if (r?.tipo === "evento") return "evento";
  return "tarefa";
}
function idEtiquetaLinha(r: any): string | null {
  const id = String(r?.id ?? "").replace(/^audiencia-det-/, "").split("::")[0];
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? id : null;
}
