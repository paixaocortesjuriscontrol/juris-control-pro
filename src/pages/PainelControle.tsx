import { eventoPaiDaParcela, isParcelaAgenda, isParcelamentoAgenda, semPaisDeParcelas } from "@/lib/parcelasAgenda";
import { poloAtivoComSubstituido } from "@/lib/poloAtivoComSubstituido";
import { isPrazoDefesa, contarDefesas, tiposConsultaExportacao, itemCasaTiposExportacao } from "@/lib/prazoDefesa";
import { itemCasaNumeroBusca } from "@/lib/numerosBuscaItem";
import { buscarItensSemProcessoPorNumero } from "@/lib/buscarItensPorNumeroNoTexto";
import { normalizarCargo as normalizarCargoCanonico } from "@/lib/permissoesMenuCoordenacao";
import { useSessionState } from "@/hooks/useSessionState";
import { tipoComModalidade, ordenarLinhasAudiencia } from "@/lib/planilhaAudiencias";
import { proximaPaginaAgenda } from "@/lib/agendaPaginacao";
import { itemSemProcessoEPublicacao, itemVeioDePublicacao } from "@/lib/vinculoItem";
import { corHeaderItem } from "@/lib/tipoItemAgenda";
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DiaAgendaLateral } from "@/components/painel/DiaAgendaLateral";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameMonth,
  isToday,
  startOfDay,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  FileText,
  Plus,
} from "lucide-react";
import { NovaTarefaDialog } from "@/components/delegacao/NovaTarefaDialog";
import { PainelFiltros, PainelFiltrosState, PAINEL_FILTROS_DEFAULT } from "@/components/painel/PainelFiltros";
import { ExportarAtividadesDialog } from "@/components/painel/ExportarAtividadesDialog";
import { buscarItensConferencia, compararExportacao, tiposConferidos, chaveItemExportado, NOMES_TIPO_CONFERIDO, soFatalNoPeriodo, motivoFaltante, limiteDepoisDaFatal } from "@/lib/conferenciaExportacao";
import { ExportarAudienciasSheet } from "@/components/painel/ExportarAudienciasSheet";
import { BaixaRapidaDialog } from "@/components/agenda/BaixaRapidaDialog";
import { Download, UsersRound, Bell, ArrowRightLeft } from "lucide-react";
import { RemanejamentoTarefasSheet } from "@/components/painel/RemanejamentoTarefasSheet";
import { PessoasEmLoteDialog } from "@/components/painel/PessoasEmLoteDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { PrazoDialog } from "@/components/prazos/PrazoDialog";
import { AudienciaFormSimplificado } from "@/components/audiencias/AudienciaFormSimplificado";
import { ClipboardList, CalendarPlus, Clock, Gavel, Coins, Eye, EyeOff, SlidersHorizontal, FilterX, ListChecks, X } from "lucide-react";
import { labelSituacaoAtividade, atividadeConcluida } from "@/components/comum/ItemAtividades";
import { BarChart3, Search, AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { PeoplePicker } from "@/components/shared/PeoplePicker";
import { COORDENACAO_BEATRIZ_COSTA_ID } from "@/constants/coordenacoesEspeciais";
import { RelatorioAudienciasDialog } from "@/components/audiencias/RelatorioAudienciasDialog";
import { TratadoCheck, isItemTratado, isItemRiscado, isItemConcluidoComSucesso } from "@/components/shared/TratadoCheck";
import { AnexoBadge } from "@/components/comum/AnexoBadge";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
type PainelTotais = Record<"tarefa"|"ata"|"defesa"|"evento"|"prazo"|"audiencia"|"parcelamento", number>;
import { SeletorTipoItem } from "@/components/shared/SeletorTipoItem";
import { escopoEscritorio } from "@/lib/escopoEscritorio";
import { podeRemanejarNoPainel } from "@/lib/permissoesPainel";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import {
  useAgendaUnificada,
  fetchAgendaPage,
  inChunks,
  useUpdateItemAgenda,
  ItemAgendaUnificado,
  AGENDA_INFINITE_QUERY_KEY,
  agendaInfiniteOptions,
} from "@/hooks/useAgendaUnificada";
import {
  RANKING_METRICA_LABELS,
  isRankingMetrica,
  passaMetricaRanking,
  justificativaPrazoPerdido,
  type RankingMetrica,
} from "@/utils/rankingDrilldown";

import { useUpdateEvento, useDeleteEvento, EventoAgenda } from "@/hooks/useEventosAgenda";
import { EventoDialog } from "@/components/agenda/EventoDialog";
import { GerarParcelasDialog } from "@/components/agenda/GerarParcelasDialog";
import { EdicaoItemPanel } from "@/components/agenda/EdicaoItemPanel";
import { ItemDrawer } from "@/components/agenda/ItemDrawer";
import { ItemCalendarioResponsabilidade } from "@/components/minhas-responsabilidades/ItemCalendarioResponsabilidade";
import { toZonedTime } from "date-fns-tz";
import { agruparAtividadesDaAgenda, chaveAtividade, dataDoItemNaAgenda, itemCaiNoDia, itemSemProcesso, juntarItensDiaReferencia, ROTULO_REFERENCIA_DIA, type ReferenciaDiaLista } from "@/lib/atividadesDaAgenda";
import { buscarItensDoDiaPorReferencia } from "@/lib/buscarListaDiaReferencia";
import { subatividadeNaCoordenacao } from "@/lib/escopoSubatividades";
import { AtividadesDaAgendaChips } from "@/components/painel/AtividadesDaAgendaChips";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMensagensNaoLidas } from "@/hooks/useMensagensNaoLidas";
import { toast } from "sonner";
import ListaAtividadesView from "@/components/lista/ListaAtividadesView";
import { EtiquetaFilter } from "@/components/etiquetas/EtiquetaFilter";
import TstPrazos from "@/pages/TstPrazos";
import { ListaAtividadesProjuris } from "@/components/painel/ListaAtividadesProjuris";
import { KanbanItensAgenda } from "@/components/painel/KanbanItensAgenda";
import { EquipeItensAgenda, type StatusFiltro } from "@/components/painel/EquipeItensAgenda";
import PainelAudiencias from "@/pages/PainelAudiencias";
import { partesDoItem, usePartesDosProcessos } from "@/hooks/usePartesDosProcessos";
import MinhasMensagensRecebidas from "@/components/notificacoes/MinhasMensagensRecebidas";
import { BuscaGlobalPainel } from "@/components/painel/BuscaGlobalPainel";
import { Sparkles } from "lucide-react";
import { horaBrt, dataInicioAudiencia, diaBrt } from "@/utils/date";
import { diasEventoAgenda } from "@/lib/diasEventoAgenda";
import { useModeloTarefaItens } from "@/hooks/useModeloTarefaItens";
import { useSituacoesPainel, statusCasaSituacao } from "@/hooks/useSituacoesPainel";
import { contarItensPorSituacao, filtroEhProtocoladosBaixados, situacoesEfetivasPainel, SITUACOES_PROTOCOLADOS_BAIXADOS } from "@/lib/situacoesPainel";
import { estadoCargaLista, intervaloReaproveitadoDoMes } from "@/lib/estadoCargaLista";
import { precisaResumoGeralComentarios, deveAguardarResumoComentarios } from "@/lib/consultaIndicadores";
import { MAX_ITENS_VISIVEIS_DIA, selecionarItensVisiveisCalendario } from "@/lib/comentariosCalendario";
import { AtividadeBadge } from "@/components/comum/AtividadeBadge";
import { ComentarioBadge } from "@/components/comum/ComentarioBadge";
import { useItensComComentarios, temComentarioItem, ultimoComentarioItem, chaveComentarioItem, autoriaComentarioItem } from "@/hooks/useItensComComentarios";
import { CobrancaBadge } from "@/components/comum/CobrancaBadge";
import {
  useCobrancasItens,
  infoCobrancaItem,
  tituloCobranca,
  getEscopoCobrancaPreferido,
  setEscopoCobrancaPreferido,
  type EscopoCobranca,
} from "@/hooks/useCobrancasItens";

import { useComentariosVistos } from "@/hooks/useComentariosVistos";
import { getItemRawId } from "@/hooks/useItensComAtividades";
import { WorkflowBadge } from "@/components/comum/WorkflowBadge";
import { PublicacaoBadge } from "@/components/comum/PublicacaoBadge";
import { AcompanhamentoEspecialBadge } from "@/components/comum/AcompanhamentoEspecialBadge";
import { useProcessosAcompanhamento } from "@/hooks/useProcessosAcompanhamento";
import { itemEmAcompanhamentoEspecial } from "@/lib/acompanhamentoEspecialItem";
import { useItensDeWorkflow } from "@/hooks/useItensDeWorkflow";
import { IniciarWorkflowDialog } from "@/components/workflow/IniciarWorkflowDialog";
import { GitBranch } from "lucide-react";
import { useItensDePublicacao } from "@/hooks/useItensDePublicacao";
import { buscarDatasPublicacaoDjen, dataPublicacaoDjenExportacao } from "@/lib/publicacaoDjenExportacao";
import { montarLinhasRelatorioAtividades } from "@/lib/linhasRelatorioAtividades";

const TIME_ZONE = "America/Sao_Paulo";

type TabMode = "pessoal" | "escritorio";
type ViewMode = "agenda" | "lista" | "kanban" | "atividades" | "equipe" | "prazos" | "audiencias" | "notificacoes";

const isPainelViewMode = (value: string | null): value is ViewMode =>
  value === "agenda" ||
  value === "lista" ||
  value === "kanban" ||
  value === "atividades" ||
  value === "equipe" ||
  value === "prazos" ||
  value === "audiencias" ||
  value === "notificacoes";

// Cores dos tipos — padrão dos cards totalizadores (fundo claro, borda e texto escuros)
const TIPO_CORES: Record<string, string> = {
  evento: "bg-green-50 dark:bg-green-950/40 border border-green-300 dark:border-green-800 text-green-700 dark:text-green-300",
  tarefa: "bg-blue-50 dark:bg-blue-950/40 border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300",
  tarefa_delegada: "bg-blue-100 dark:bg-blue-950/50 border border-blue-400 dark:border-blue-700 text-blue-800 dark:text-blue-300",
  prazo: "bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300",
  audiencia: "bg-yellow-50 dark:bg-yellow-950/40 border border-yellow-300 dark:border-yellow-800 text-yellow-700 dark:text-yellow-300",
  prazo_parcela: "bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-300",
  parcelamento: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300",
  ata: "bg-violet-50 dark:bg-violet-950/40 border border-violet-300 dark:border-violet-800 text-violet-700 dark:text-violet-300",
};

/** Ata é uma tarefa com tipo_tarefa "ATA"; usa cor própria. */
const corKeyItem = (item: any): string =>
  (item?.tipo_tarefa ?? "").toUpperCase().trim() === "ATA" ? "ata" : item?.tipo;


const TIPO_LABELS: Record<string, string> = {
  evento: "Evento",
  tarefa: "Tarefa",
  tarefa_delegada: "Delegada",
  prazo: "Prazo",
  audiencia: "Audiência",
  prazo_parcela: "Parcela",
  parcelamento: "Parcelamento",
  ata: "Ata",
};

const normalizeAgendaStatus = (status?: string | null) =>
  (status ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const isItemCancelado = (item: Pick<ItemAgendaUnificado, "status">) => {
  const status = normalizeAgendaStatus(item.status);
  return status === "cancelado" || status === "cancelada";
};

const isItemEncerrado = (item: ItemAgendaUnificado) =>
  isItemTratado(item) || isItemCancelado(item);

const diasDaSemana = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

// ===== Busca livre: texto pesquisável de um item (todos os campos) =====
const semAcento = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Chaves técnicas que não interessam à busca (ids, datas de controle, flags internas)
const CHAVES_IGNORADAS_BUSCA = new Set([
  "id",
  "origem",
  "created_at",
  "updated_at",
  "recorrencia_rrule",
  "cor",
  "icone",
]);

const chaveTecnica = (k: string) =>
  CHAVES_IGNORADAS_BUSCA.has(k) ||
  k.endsWith("_id") ||
  k.endsWith("_ids") ||
  k === "ids";

const coletarTexto = (valor: any, out: string[], profundidade = 0) => {
  if (valor === null || valor === undefined) return;
  if (typeof valor === "string") {
    // ignora datas/timestamps puros e uuids
    if (/^\d{4}-\d{2}-\d{2}([T ]|$)/.test(valor)) return;
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor)) return;
    out.push(valor);
    return;
  }
  if (typeof valor === "number") {
    out.push(String(valor));
    return;
  }
  if (typeof valor === "boolean") return;
  if (profundidade >= 2) return;
  if (Array.isArray(valor)) {
    for (const v of valor) coletarTexto(v, out, profundidade + 1);
    return;
  }
  if (typeof valor === "object") {
    for (const [k, v] of Object.entries(valor)) {
      if (chaveTecnica(k)) continue;
      coletarTexto(v, out, profundidade + 1);
    }
  }
};

const cacheTextoBusca = new WeakMap<object, string>();

const textoBuscavelItem = (item: any): string => {
  if (!item || typeof item !== "object") return "";
  const cached = cacheTextoBusca.get(item);
  if (cached !== undefined) return cached;
  const partes: string[] = [];
  for (const [k, v] of Object.entries(item)) {
    if (chaveTecnica(k)) continue;
    coletarTexto(v, partes, 0);
  }
  const texto = semAcento(partes.join(" ").replace(/\s+/g, " "));
  cacheTextoBusca.set(item, texto);
  return texto;
};

const MAPA_COMENTARIOS_VAZIO = new Map<string, string>();

export default function PainelControle() {
  const { user } = useAuth();
  const { role, isAdmin: isAdminReal, isAssistenteGeral, podeVerTodasCoordenacoes: isAdminOrCoordinator } = useUserRole();
  const { data: cargosCoordenacao = [] } = useQuery({
    queryKey: ["cargos-coordenacao-usuario", user?.id],
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("membros_coordenacao")
        .select("cargo")
        .eq("usuario_id", user!.id);
      if (error) throw error;
      return (data ?? []).map((m: any) => String(m.cargo ?? ""));
    },
  });
  const podeRemanejar = podeRemanejarNoPainel(role, cargosCoordenacao);
  // Assistente Jurídico Geral enxerga o escritório como admin (só leitura; edição é barrada no banco).
  const isAdmin = isAdminReal || isAssistenteGeral;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const { totalNaoLidas } = useMensagensNaoLidas();
  // Workflow: garante que etapas concluídas por qualquer caminho gerem a próxima
  const handledSelectedIdRef = useRef(false);
  const handledItemParamRef = useRef(false);
  const [tabMode, setTabMode] = useState<TabMode>("pessoal");
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const viewParam = searchParams.get("view");
    return isPainelViewMode(viewParam) ? viewParam : "agenda";
  });
  const [mesAtual, setMesAtual] = useState(new Date());
  /** Dia exibido na visão Lista (yyyy-MM-dd); vazio = hoje. */
  const [diaLista, setDiaLista] = useState<string>("");
  // A que data o dia da Lista se refere, e os recortes "por mim" e "sem processo".
  const [refDiaLista, setRefDiaLista] = useSessionState<ReferenciaDiaLista>("painel-lista-ref-dia", "limite");
  const [listaSoMinhas, setListaSoMinhas] = useSessionState<boolean>("painel-lista-so-minhas", false);
  const [listaSemProcesso, setListaSemProcesso] = useSessionState<boolean>("painel-lista-sem-processo", false);
  // Etiquetas da Lista: filtro exibido ao lado da data, no cabeçalho do modo Lista.
  const [listaEtiquetas, setListaEtiquetas] = useSessionState<string[]>("lista-atv-etiquetas", []);
  const [selectedItem, setSelectedItem] = useState<ItemAgendaUnificado | null>(null);
  const [selectedItemCalendario, setSelectedItemCalendario] = useState<ItemAgendaUnificado | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [parcelasDialogOpen, setParcelasDialogOpen] = useState(false);
  const [relatorioAudOpen, setRelatorioAudOpen] = useState(false);
  const [selectedEvento, setSelectedEvento] = useState<EventoAgenda | null>(null);
  const [selectedParcelamento, setSelectedParcelamento] = useState<EventoAgenda | null>(null);
  const [novoItemTipo, setNovoItemTipo] = useState<null | "tarefa" | "ata" | "evento" | "prazo" | "audiencia" | "parcelamento">(null);
  /** Data (yyyy-MM-dd) escolhida no calendário para pré-preencher a criação do item. */
  const [novoItemData, setNovoItemData] = useState<string | null>(null);
  /** Item aberto no pop-up de baixa rápida (tela principal). */
  const [itemBaixaRapida, setItemBaixaRapida] = useState<any | null>(null);
  const [tarefaEditando, setTarefaEditando] = useState<any | null>(null);
  const [prazoEditando, setPrazoEditando] = useState<any | null>(null);
  const [openPopoverKey, setOpenPopoverKey] = useState<string | null>(null);
  const [diaLateralKey, setDiaLateralKey] = useState<string | null>(null);
  const [somenteHoje, setSomenteHoje] = useState(false);
  // ===== Atalho "Protocolados/Baixados" (Coordenação Dra. Beatriz Costa) =====
  const [modoProtocoladosBaixados, setModoProtocoladosBaixados] = useState(false);
  const itensPartesSelecionadas = useMemo(() => selectedItem ? [selectedItem] : [], [selectedItem]);
  const { data: partesProcessoSelecionado } = usePartesDosProcessos(itensPartesSelecionadas);
  const partesItemSelecionado = selectedItem
    ? partesDoItem(selectedItem, partesProcessoSelecionado)
    : null;

  // ===== Drill-down vindo do Ranking de Atendimento =====
  const [drill, setDrill] = useState<{
    metrica: RankingMetrica;
    resp: string;
    de: string;
    ate: string;
  } | null>(() => {
    const m = searchParams.get("metrica");
    const resp = searchParams.get("resp");
    if (!isRankingMetrica(m) || !resp) return null;
    return { metrica: m, resp, de: searchParams.get("de") ?? "", ate: searchParams.get("ate") ?? "" };
  });
  const drillNomeResp = searchParams.get("respNome") ?? "";

  const lastViewParamRef = useRef<string | null>(searchParams.get("view"));
  useEffect(() => {
    const viewParam = searchParams.get("view");
    if (viewParam === lastViewParamRef.current) return;
    lastViewParamRef.current = viewParam;
    if (isPainelViewMode(viewParam)) {
      setSelectedItem(null);
      setViewMode(viewParam);
    }
  }, [searchParams]);

  // Mantém a URL em sincronia quando o usuário troca de visão manualmente
  useEffect(() => {
    const viewParam = searchParams.get("view");
    if (!viewParam || viewParam === viewMode) return;
    const next = new URLSearchParams(searchParams);
    next.delete("view");
    lastViewParamRef.current = null;
    setSearchParams(next, { replace: true });
  }, [viewMode, searchParams, setSearchParams]);

  // Abrir item vindo da busca global (?selectedId=...&origem=tarefa|evento)
  useEffect(() => {
    if (handledSelectedIdRef.current) return;
    const selId = searchParams.get("selectedId");
    const origem = searchParams.get("origem") as "tarefa" | "evento" | null;
    if (!selId || !origem) return;
    handledSelectedIdRef.current = true;
    (async () => {
      const table = origem === "evento" ? "eventos_agenda" : "tarefas";
      const { data, error } = await supabase.from(table).select("*").eq("id", selId).maybeSingle();
      if (error || !data) {
        toast.error("Item não encontrado ou sem permissão");
        setSearchParams({}, { replace: true });
        return;
      }
      const row: any = data;
      const tipoTarefa = String(row.tipo_tarefa || "").toLowerCase();
      const tipo =
        origem === "evento"
          ? (row.tipo || "evento")
          : tipoTarefa.includes("prazo")
            ? "prazo"
            : tipoTarefa.includes("audi")
              ? "audiencia"
              : "tarefa";
      const item: ItemAgendaUnificado = {
        ...row,
        id: row.id,
        origem,
        tipo,
        titulo: row.titulo ?? "",
        descricao: row.descricao ?? null,
        data_inicio: row.data_inicio || row.data_vencimento || row.data_fatal || row.created_at,
        data_fim: row.data_fim ?? null,
        dia_inteiro: row.dia_inteiro ?? false,
        local: row.local ?? null,
        recorrente: row.recorrente ?? false,
        recorrencia_tipo: row.recorrencia_tipo ?? null,
        status: row.status ?? "pendente",
        concluido_em: row.concluido_em ?? null,
        created_at: row.created_at,
        updated_at: row.updated_at,
        processo_id: row.processo_id ?? null,
        coordenacao_id: row.coordenacao_id ?? null,
      };
      setSelectedItemCalendario(item);
      setSearchParams({}, { replace: true });
    })();
  }, [searchParams, setSearchParams]);
  const [situacaoFilter, setSituacaoFilter] = useSessionState<string>("painel-situacao", "todos");
  const [adminCoordFilter, setAdminCoordFilter] = useState<string>("todas");
  const coordenacaoSituacoesPainel = tabMode === "escritorio" && adminCoordFilter !== "todas"
    ? adminCoordFilter
    : undefined;
  const { options: situacoesOptions } = useSituacoesPainel(coordenacaoSituacoesPainel);
  const [painelFiltros, setPainelFiltros] = useSessionState<PainelFiltrosState>("painel-filtros", PAINEL_FILTROS_DEFAULT);
  // Escopo da marca "já cobrei": minhas cobranças ou as da equipe.
  const [escopoCobranca, setEscopoCobranca] = useState<EscopoCobranca>(getEscopoCobrancaPreferido());
  /** Botão de cobranças ligado: lista somente os itens cobrados (meus ou da equipe). */
  const [somenteCobrados, setSomenteCobrados] = useState(false);

  // Busca por número de processo: mantém no calendário só os itens do processo
  const [buscaProcesso, setBuscaProcesso] = useSessionState("painel-busca", "");
  const buscaProcessoDigits = useMemo(
    () => buscaProcesso.replace(/\D/g, ""),
    [buscaProcesso],
  );
  // Texto livre: busca em qualquer palavra do conteúdo das tarefas/itens
  const buscaTexto = useMemo(() => {
    const t = buscaProcesso.trim().toLowerCase();
    // Se o usuário digitou só números/pontuação de processo, não faz busca textual
    if (!t || !/[a-zà-ú]/i.test(t)) return "";
    return t;
  }, [buscaProcesso]);

  // Aplica os filtros do drill-down do ranking na primeira renderização
  const drillAplicadoRef = useRef(false);
  useEffect(() => {
    if (!drill || drillAplicadoRef.current) return;
    drillAplicadoRef.current = true;
    const coord = searchParams.get("coord");
    const classes = (searchParams.get("class") ?? "").split(",").filter(Boolean);
    setTabMode("escritorio");
    setViewMode("lista");
    if (coord) setAdminCoordFilter(coord);
    setPainelFiltros((prev) => ({
      ...prev,
      responsavelIds: [drill.resp],
      classificacoes: classes,
      statusGroup: "todas",
      situacoes: [],
      souResponsavel: false,
      estouEnvolvido: false,
      periodoInicio: "",
      periodoFim: "",
    }));
    setSituacaoFilter("todos");
    setSomenteHoje(false);
  }, [drill, searchParams]);

  const limparDrill = useCallback(() => {
    setDrill(null);
    setPainelFiltros(PAINEL_FILTROS_DEFAULT);
    const next = new URLSearchParams(searchParams);
    ["metrica", "resp", "respNome", "de", "ate", "class", "coord"].forEach((k) => next.delete(k));
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  // "Agendadas por mim" inclui itens sem vínculo do usuário: a aba pessoal só
  // carrega itens com vínculo real, então o filtro usa a visão do escritório.
  useEffect(() => {
    if (painelFiltros.agendadoPorMim && tabMode === "pessoal") setTabMode("escritorio");
  }, [painelFiltros.agendadoPorMim, tabMode]);

  const limparFiltrosPainel = useCallback(() => {
    setPainelFiltros(PAINEL_FILTROS_DEFAULT);
    setSituacaoFilter("todos");
    setSomenteHoje(false);
    setModoProtocoladosBaixados(false);
    setBuscaProcesso("");
  }, []);

  // Liga/desliga o atalho Protocolados/Baixados
  const toggleProtocoladosBaixados = useCallback(() => {
    setModoProtocoladosBaixados((ativo) => {
      if (ativo) {
        setPainelFiltros((s) => ({ ...s, situacoes: [] }));
        return false;
      }
      setViewMode("lista");
      // Protocolados/Baixados são itens da equipe: a aba pessoal limitaria à
      // agenda do usuário logado e a lista apareceria vazia.
      setTabMode("escritorio");
      if (isAdmin) setAdminCoordFilter(COORDENACAO_BEATRIZ_COSTA_ID);
      setSituacaoFilter("todos");
      setSomenteHoje(false);
      setPainelFiltros((s) => ({
        ...s,
        situacoes: [...SITUACOES_PROTOCOLADOS_BAIXADOS],
        classificacoes: [],
        statusGroup: "todas",
        souResponsavel: false,
        estouEnvolvido: false,
      }));
      return true;
    });
  }, [isAdmin]);

  // Com o atalho ligado valem sempre Protocolado e Baixado; se o filtro de situação
  // for apagado ou trocado em Filtros, o atalho desliga junto (antes ficava ligado
  // mostrando pendentes).
  const situacoesPainelEfetivas = useMemo(
    () => situacoesEfetivasPainel(modoProtocoladosBaixados, painelFiltros.situacoes),
    [modoProtocoladosBaixados, JSON.stringify(painelFiltros.situacoes)],
  );
  useEffect(() => {
    if (modoProtocoladosBaixados && !filtroEhProtocoladosBaixados(painelFiltros.situacoes)) {
      setModoProtocoladosBaixados(false);
    }
  }, [modoProtocoladosBaixados, JSON.stringify(painelFiltros.situacoes)]);

  // Sair do modo ao trocar de visão
  useEffect(() => {
    if (modoProtocoladosBaixados && viewMode !== "lista") {
      setModoProtocoladosBaixados(false);
    }
  }, [viewMode, modoProtocoladosBaixados]);
  const [mostrarTotalizadores, setMostrarTotalizadores] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    const v = window.localStorage.getItem("painel:mostrarTotalizadores");
    return v === null ? true : v === "1";
  });
  useEffect(() => {
    try { window.localStorage.setItem("painel:mostrarTotalizadores", mostrarTotalizadores ? "1" : "0"); } catch {}
  }, [mostrarTotalizadores]);
  const [mostrarFiltros, setMostrarFiltros] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    const v = window.localStorage.getItem("painel:mostrarFiltros");
    return v === null ? true : v === "1";
  });
  useEffect(() => {
    try { window.localStorage.setItem("painel:mostrarFiltros", mostrarFiltros ? "1" : "0"); } catch {}
  }, [mostrarFiltros]);

  const updateItemAgenda = useUpdateItemAgenda();
  const updateEvento = useUpdateEvento();
  const deleteEvento = useDeleteEvento();

  const nowBrt = toZonedTime(new Date(), TIME_ZONE);
  const hoje = startOfDay(nowBrt);

  // Buscar coordenações do usuário (para filtro "Escritório")
  // Inclui coordenações onde é membro OU coordenador
  const { data: coordenacoesUsuario = [], isLoading: coordLoading } = useQuery({
    queryKey: ["painel-controle-coordenacoes-usuario", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      // Buscar como membro
      const { data: membros } = await supabase
        .from("membros_coordenacao")
        .select("coordenacao_id")
        .eq("usuario_id", user.id);
      // Buscar como coordenador
      const { data: coordenador } = await supabase
        .from("coordenacoes")
        .select("id")
        .eq("coordenador_id", user.id);
      const ids = new Set([
        ...(membros || []).map((r) => r.coordenacao_id),
        ...(coordenador || []).map((r) => r.id),
      ]);
      return [...ids];
    },
    enabled: !!user?.id,
  });

  // Coordenações com "visão de todos no Escritório" desligada, nas quais o
  // usuário não é coordenador/assistente de coordenação: no Escritório ele vê
  // só os itens em que é responsável/envolvido.
  const { data: coordRestritas = [], isLoading: coordRestritasLoading } = useQuery({
    queryKey: ["painel-controle-coord-restritas", user?.id, JSON.stringify(coordenacoesUsuario)],
    queryFn: async () => {
      if (!user?.id || coordenacoesUsuario.length === 0) return [] as string[];
      const { data: off } = await (supabase as any)
        .from("coordenacoes")
        .select("id, coordenador_id")
        .in("id", coordenacoesUsuario)
        .eq("escritorio_visao_completa", false);
      if (!off?.length) return [] as string[];
      const { data: cargos } = await supabase
        .from("membros_coordenacao")
        .select("coordenacao_id, cargo")
        .eq("usuario_id", user.id)
        .in("coordenacao_id", off.map((c: any) => c.id));
      const gestor = new Set(
        (cargos || [])
          .filter((m: any) => ["coordenador", "assistente_coordenador"].includes(normalizarCargoCanonico(m.cargo)))
          .map((m: any) => m.coordenacao_id),
      );
      return off.filter((c: any) => c.coordenador_id !== user.id && !gestor.has(c.id)).map((c: any) => c.id as string);
    },
    enabled: !!user?.id && !coordLoading,
  });

  // Atalho Protocolados/Baixados: só coordenação da Dra. Beatriz Costa (e admins)
  const podeVerProtocoladosBaixados =
    isAdmin || coordenacoesUsuario.includes(COORDENACAO_BEATRIZ_COSTA_ID);

  // Buscar IDs de todos os membros das coordenações do usuário (para modo escritório)
  // Inclui membros + coordenadores
  const { data: membrosDasCoordenacoes = [], isLoading: membrosLoading } = useQuery({
    queryKey: ["painel-controle-membros-coordenacoes", coordenacoesUsuario],
    queryFn: async () => {
      if (!coordenacoesUsuario.length) return [];
      const { data: membros } = await supabase
        .from("membros_coordenacao")
        .select("usuario_id")
        .in("coordenacao_id", coordenacoesUsuario);
      const { data: coords } = await supabase
        .from("coordenacoes")
        .select("coordenador_id")
        .in("id", coordenacoesUsuario)
        .not("coordenador_id", "is", null);
      const ids = new Set([
        ...(membros || []).map((r) => r.usuario_id),
        ...(coords || []).map((r) => r.coordenador_id!),
      ]);
      return [...ids];
    },
    enabled: coordenacoesUsuario.length > 0,
  });

  // Todas as coordenações (para filtro admin)
  const { data: todasCoordenacoes = [] } = useQuery({
    queryKey: ["painel-controle-todas-coordenacoes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("coordenacoes")
        .select("id, nome")
        .order("nome");
      if (error) throw error;
      return data || [];
    },
    enabled: isAdmin,
  });

  // Coordenações disponíveis no relatório Excel (admin: todas; demais: as suas)
  const { data: coordenacoesExport = [] } = useQuery({
    queryKey: ["painel-controle-coordenacoes-export", isAdmin, coordenacoesUsuario],
    queryFn: async () => {
      let q = supabase.from("coordenacoes").select("id, nome").order("nome");
      if (!isAdmin) {
        if (!coordenacoesUsuario.length) return [];
        q = q.in("id", coordenacoesUsuario);
      }
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id && !isAdmin && coordenacoesUsuario.length > 0,
  });

  // Coordenações no filtro do modo escritório: admin vê todas; demais, as suas.
  const coordsFiltroEscritorio = isAdmin ? todasCoordenacoes : coordenacoesExport;

  // Membros da coordenação filtrada — inclui coordenador
  const { data: membrosCoordFiltrada = [], isLoading: membrosFilterLoading } = useQuery({
    queryKey: ["painel-controle-membros-coord-filtrada", adminCoordFilter],
    queryFn: async () => {
      if (adminCoordFilter === "todas") return [];
      const { data: membros } = await supabase
        .from("membros_coordenacao")
        .select("usuario_id")
        .eq("coordenacao_id", adminCoordFilter);
      const { data: coord } = await supabase
        .from("coordenacoes")
        .select("coordenador_id")
        .eq("id", adminCoordFilter)
        .maybeSingle();
      const ids = new Set((membros || []).map((r) => r.usuario_id));
      if (coord?.coordenador_id) ids.add(coord.coordenador_id);
      return [...ids];
    },
    enabled: adminCoordFilter !== "todas",
  });

  // Intervalo do mês exibido no calendário
  const dataInicio = useMemo(() => {
    if (drill?.de) return new Date(`${drill.de}T00:00:00`);
    return new Date(mesAtual.getFullYear(), mesAtual.getMonth(), 1, 0, 0, 0);
  }, [mesAtual, drill?.de]);
  const dataFim = useMemo(() => {
    if (drill?.ate) {
      const base = new Date(`${drill.ate}T23:59:59`);
      // "Criados no período" pode ter vencimento futuro: amplia a janela de busca.
      return drill.metrica === "criados" ? addMonths(base, 18) : base;
    }
    return new Date(mesAtual.getFullYear(), mesAtual.getMonth() + 1, 0, 23, 59, 59);
  }, [mesAtual, drill?.ate, drill?.metrica]);

  // Filtros conforme aba selecionada (apenas para o calendário)
  const filters = useMemo(() => {
    // A situação é filtrada no cliente para que a lista de seleção mantenha
    // os totais das demais opções e permita alternar diretamente entre elas.
    const statusScope = {};
    const dateRange = modoProtocoladosBaixados
      ? {
          dataInicio: painelFiltros.periodoInicio
            ? new Date(`${painelFiltros.periodoInicio}T00:00:00`)
            : subMonths(dataInicio, 24),
          dataFim: painelFiltros.periodoFim
            ? new Date(`${painelFiltros.periodoFim}T23:59:59`)
            : dataFim,
        }
      : { dataInicio, dataFim };
    const responsavelIdsSelecionados = modoProtocoladosBaixados && painelFiltros.responsavelIds.length > 0
      ? painelFiltros.responsavelIds
      : undefined;

    if (tabMode === "pessoal") {
      return {
        responsavelIds: responsavelIdsSelecionados ?? (user?.id ? [user.id] : undefined),
        fetchAll: false,
        pessoal: true,
        ...dateRange, ...statusScope,
      };
    }

    // Escritório: o mês inteiro das coordenações, sem filtrar por responsável/envolvido.
    // Exceção: Protocolados/Baixados com pessoas escolhidas mantém o filtro por pessoas.
    const escopo = escopoEscritorio({
      verTodas: isAdmin,
      coordEscolhida: adminCoordFilter,
      coordenacoesUsuario,
      coordLoading: coordLoading || coordRestritasLoading,
      coordRestritas: isAdminOrCoordinator ? [] : coordRestritas,
      userId: user?.id,
    });
    if (escopo) {
      return {
        ...escopo,
        ...(responsavelIdsSelecionados ? { responsavelIds: responsavelIdsSelecionados, strictCoordenacaoIsolation: false } : {}),
        ...dateRange, ...statusScope,
      };
    }

    return {
      responsavelIds: responsavelIdsSelecionados ?? (user?.id ? [user.id] : undefined),
      fetchAll: false,
      ...dateRange, ...statusScope,
    };
  }, [tabMode, user?.id, isAdmin, isAdminOrCoordinator, adminCoordFilter, membrosCoordFiltrada, membrosFilterLoading, coordLoading, coordRestritasLoading, JSON.stringify(coordRestritas), membrosLoading, membrosDasCoordenacoes, coordenacoesUsuario, dataInicio, dataFim, modoProtocoladosBaixados, painelFiltros.periodoInicio, painelFiltros.periodoFim, painelFiltros.responsavelIds]);

  // Escopo do escritório para a exportação com "Agendadas por mim": a lista
  // pessoal só traz itens onde a pessoa é responsável ou envolvida, e ela pode
  // ter cadastrado atividades sem nenhum desses vínculos.
  const escopoExportacaoMim = useMemo(
    () =>
      escopoEscritorio({
        verTodas: isAdmin,
        coordEscolhida: adminCoordFilter,
        coordenacoesUsuario,
        coordLoading: coordLoading || coordRestritasLoading,
        coordRestritas: isAdminOrCoordinator ? [] : coordRestritas,
        userId: user?.id,
      }),
    [isAdmin, isAdminOrCoordinator, adminCoordFilter, coordLoading, coordRestritasLoading, JSON.stringify(coordRestritas), coordenacoesUsuario, user?.id],
  );
  // Modelos só das coordenações do escopo (Pessoal/Todas: sem filtro).
  const filtersPainel = useMemo(() => ({ ...filters, persistir: true }), [filters]);
  const agendaQuery = useAgendaUnificada(filtersPainel);
  const itensAgenda = agendaQuery.data;
  const isLoading = agendaQuery.isLoading;
  // Prioridade de carga: as atividades do mês vêm primeiro e sozinhas; cores,
  // ícones, vencidos e sincronização de workflows só depois da última página,
  // para não disputar o banco nem se repetir a cada página.
  const agendaPronta = !agendaQuery.isLoading && !agendaQuery.hasNextPage && !agendaQuery.isFetchingNextPage;
  // Painel nunca sincroniza workflows: o avanço ocorre ao salvar o item.
  // Adianta em silêncio o mês seguinte (só um), para a navegação ficar instantânea.
  useEffect(() => {
    if (!agendaPronta || drill || modoProtocoladosBaixados || !user?.id) return;
    const t = window.setTimeout(() => {
      const prox = {
        ...filtersPainel,
        dataInicio: new Date(mesAtual.getFullYear(), mesAtual.getMonth() + 1, 1, 0, 0, 0),
        dataFim: new Date(mesAtual.getFullYear(), mesAtual.getMonth() + 2, 0, 23, 59, 59),
      };
      void queryClient.prefetchInfiniteQuery({ ...agendaInfiniteOptions(prox, user.id), pages: 20 } as any);
    }, 1500);
    return () => window.clearTimeout(t);
  }, [agendaPronta, filtersPainel, mesAtual, drill, modoProtocoladosBaixados, user?.id]);
  const { data: modeloPorTarefa } = useModeloTarefaItens(dataInicio, dataFim, (filters as any)?.coordenacaoIds ?? null, agendaPronta);

  // ===== Vencidos anteriores ao mês exibido (Lista e Equipe) =====
  // As visões Lista e Equipe devem sempre mostrar os prazos/itens vencidos e
  // ainda não tratados, mesmo que a data seja anterior ao mês do calendário
  // (mesmo comportamento da coluna "Vencidos" do Kanban).
  const vencidosAtivo = viewMode === "lista" || viewMode === "equipe";
  const filtersVencidos = useMemo(
    () => ({
      ...filters,
      dataInicio: subMonths(dataInicio, 24),
      dataFim: addDays(dataInicio, -1),
      enabled: vencidosAtivo && agendaPronta,
      // Desempenho: dos meses anteriores só interessam os itens em aberto
      // (salvo quando o usuário pede encerrados). Antes baixava 24 meses inteiros.
      ...(situacoesPainelEfetivas.length === 0 && (!situacaoFilter || situacaoFilter === "todos") &&
        !modoProtocoladosBaixados && !drill &&
        painelFiltros.statusGroup !== "concluidas" && painelFiltros.statusGroup !== "canceladas"
        ? { statusNotIn: ["cumprido", "concluido", "cancelado", "cancelado_oculto", "protocolado", "baixado", "tratado", "verificado", "concluido_sem_sucesso"] }
        : {}),
    }),
    [filters, dataInicio, vencidosAtivo, modoProtocoladosBaixados, drill, painelFiltros.statusGroup, situacoesPainelEfetivas, situacaoFilter],
  );
  const vencidosQuery = useAgendaUnificada(filtersVencidos);
  useEffect(() => {
    if (vencidosAtivo && vencidosQuery.hasNextPage && !vencidosQuery.isFetchingNextPage) {
      vencidosQuery.fetchNextPage();
    }
  }, [vencidosAtivo, vencidosQuery.hasNextPage, vencidosQuery.isFetchingNextPage, vencidosQuery.fetchNextPage]);

  // Estado do Painel da Equipe mantido aqui para não se perder ao abrir/salvar um item
  const [equipeMembro, setEquipeMembro] = useState<string | null>(null);
  const [equipeSearch, setEquipeSearch] = useState("");
  const [equipePagina, setEquipePagina] = useState(1);
  const [equipeStatus, setEquipeStatus] = useState<StatusFiltro>("todos");

  // Totais exatos vêm da agenda com todas as páginas; enquanto carrega, mostra a
  // contagem feita no banco (só sem filtros extras, que o banco não reproduz).
  const totaisCarregando = agendaQuery.isLoading || agendaQuery.hasNextPage || agendaQuery.isFetchingNextPage;
  // Sem busca paralela de totais: o resultado não era usado e ocupava o banco (~2 s) durante a carga.
  const totalCard = (n: number, chave?: keyof PainelTotais) => {
    if (!(totaisCarregando || agendaQuery.isError)) return n;
    void chave;
    return (
      <span title={agendaQuery.isError ? "Falha ao carregar parte da agenda; tentando de novo" : "Carregando o restante do mês"}>
        {n}<span className="ml-0.5 text-xs opacity-60 animate-pulse">{agendaQuery.isError ? "!" : "…"}</span>
      </span>
    );
  };
  useEffect(() => {
    if (!agendaQuery.isError || agendaQuery.isFetching) return;
    const t = setTimeout(() => {
      if (agendaQuery.hasNextPage) agendaQuery.fetchNextPage();
      else agendaQuery.refetch();
    }, 3000);
    return () => clearTimeout(t);
  }, [agendaQuery.isError, agendaQuery.isFetching, agendaQuery.hasNextPage]);

  // Auto-fetch all pages
  useEffect(() => {
    if (agendaQuery.hasNextPage && !agendaQuery.isFetchingNextPage && !agendaQuery.isError) {
      agendaQuery.fetchNextPage();
    }
  }, [agendaQuery.hasNextPage, agendaQuery.isFetchingNextPage, agendaQuery.fetchNextPage]);

  // ===== Drill-down do Ranking: busca dedicada =====
  // A lista do painel só carrega a janela do calendário (paginada), o que fazia
  // o drill-down do ranking exibir menos itens do que o número clicado.
  // Aqui buscamos direto no banco todo o período do drill para o responsável,
  // com folga de 60 dias nas pontas (itens com data fatal fora da janela).
  const drillQuery = useQuery({
    queryKey: ["painel-drill-ranking", drill?.metrica, drill?.resp, drill?.de, drill?.ate],
    enabled: !!drill,
    staleTime: 60_000,
    queryFn: async () => {
      if (!drill) return [] as any[];
      const de = drill.de ? new Date(`${drill.de}T00:00:00`) : new Date(2015, 0, 1);
      const ate = drill.ate ? new Date(`${drill.ate}T23:59:59`) : new Date(2100, 0, 1);
      const inicio = subMonths(de, 2);
      const fim = drill.metrica === "criados" ? addMonths(ate, 18) : addDays(ate, 60);
      const drillFilters = {
        responsavelIds: [drill.resp],
        fetchAll: false,
        dataInicio: inicio,
        dataFim: fim,
      } as any;
      const coletados: any[] = [];
      for (let page = 0; page < 20; page++) {
        const pageItens = await fetchAgendaPage(drillFilters, page, user?.id);
        coletados.push(...pageItens);
        if (proximaPaginaAgenda(pageItens, page + 1) === undefined) break;
      }
      // A RPC do ranking usa, para cargas importadas, a data de cumprimento
      // original registrada na auditoria de criação. Enriquecer os mesmos itens
      // com essa data mantém o drill-down idêntico ao total agregado.
      const origensImportadas = new Set(["astrea", "projuris", "importacao", "import", "planilha", "migracao", "carga", "benner"]);
      const idsImportados = coletados
        .filter((it) => it.origem === "tarefa" && origensImportadas.has(String(it.origem_importacao ?? "").toLowerCase()))
        .map((it) => String(it.id).split("::")[0]);
      const conclusaoOriginal = new Map<string, string>();
      for (let i = 0; i < idsImportados.length; i += 500) {
        const { data: auditorias, error } = await supabase
          .from("auditoria_tarefas")
          .select("tarefa_id, dados_saida, created_at")
          .in("tarefa_id", idsImportados.slice(i, i + 500))
          .eq("acao", "criar")
          .order("created_at", { ascending: true });
        if (error) throw error;
        for (const auditoria of auditorias ?? []) {
          if (conclusaoOriginal.has(auditoria.tarefa_id)) continue;
          const dados = auditoria.dados_saida as Record<string, unknown> | null;
          const valor = dados?.data_cumprimento;
          if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}/.test(valor)) {
            conclusaoOriginal.set(auditoria.tarefa_id, valor);
          }
        }
      }
      for (const item of coletados) {
        const rawId = String(item.id).split("::")[0];
        item.ranking_data_conclusao = conclusaoOriginal.get(rawId) ?? null;
      }
      const vistos = new Set<string>();
      return coletados.filter((it) => {
        const k = `${it.origem}:${it.id}`;
        if (vistos.has(k)) return false;
        vistos.add(k);
        return true;
      });
    },
  });

  // Busca direta ao banco para totalizadores
  const hoje_str = format(nowBrt, "yyyy-MM-dd");

  // Intervalo do mês em ISO (yyyy-MM-dd) — alinha totalizadores ao calendário
  const rangeInicioStr = useMemo(() => format(dataInicio, "yyyy-MM-dd"), [dataInicio]);
  const rangeFimStr = useMemo(() => format(dataFim, "yyyy-MM-dd"), [dataFim]);

  // ===== CALENDÁRIO MENSAL =====
  const diasDoCalendario = useMemo(() => {
    const inicioMes = startOfMonth(mesAtual);
    const fimMes = endOfMonth(mesAtual);
    const inicioCal = startOfWeek(inicioMes, { weekStartsOn: 0 });
    const fimCal = endOfWeek(fimMes, { weekStartsOn: 0 });

    const dias: Date[] = [];
    let d = inicioCal;
    while (d <= fimCal) {
      dias.push(d);
      d = addDays(d, 1);
    }
    return dias;
  }, [mesAtual]);

  // Itens com comentários. Inclui também vencidos e drill-down para o filtro
  // funcionar nas visões que misturam mais de uma consulta.
  // Filtros que dependem dos ícones liberam a busca antes do fim da carga.
  const filtroDependeIcones =
    painelFiltros.comentarios !== "todas" || somenteCobrados || (painelFiltros.origemPublicacao ?? "todas") !== "todas";
  const iconesLiberados = agendaPronta || filtroDependeIcones;
  const itensParaComentarios = useMemo(() => {
    if (!iconesLiberados) return [] as ItemAgendaUnificado[];
    const unicos = new Map<string, ItemAgendaUnificado>();
    [...itensAgenda, ...(vencidosQuery.data ?? []), ...((drillQuery.data ?? []) as ItemAgendaUnificado[])].forEach((item) => {
      if (item?.id) unicos.set(`${item.origem}:${item.id}`, item);
    });
    return Array.from(unicos.values());
  }, [iconesLiberados, itensAgenda, vencidosQuery.data, drillQuery.data]);
  const resumoGeralComentariosNecessario = precisaResumoGeralComentarios(viewMode, painelFiltros.comentarios);
  const {
    data: itensComComentariosGeral = MAPA_COMENTARIOS_VAZIO,
    isLoading: resumoComentariosCarregando,
  } = useItensComComentarios(resumoGeralComentariosNecessario ? itensParaComentarios : undefined);
  // No filtro "sem comentários", um resumo ainda vazio não pode virar um "não" temporário.
  // isLoading é falso quando a consulta está desativada por não haver itens, evitando espera infinita.
  const resumoComentariosInicialPendente = deveAguardarResumoComentarios(painelFiltros.comentarios, resumoComentariosCarregando);

  // Marca "já cobrei" dos itens exibidos (pessoal ou da equipe, conforme escolha).
  const { data: mapaCobrancas } = useCobrancasItens(itensParaComentarios, escopoCobranca);

  // Itens criados a partir de publicações (filtro "Origem") + data da publicação.
  const filtroOrigemPub = painelFiltros.origemPublicacao ?? "todas";
  const { data: itensDePublicacao } = useItensDePublicacao(itensParaComentarios, true);

  // Anexa `data_publicacao_origem` nos itens exibidos (Lista e Kanban).
  const comDataPublicacao = useCallback(
    <T extends { id: string }>(lista: T[]): T[] => {
      if (!itensDePublicacao || itensDePublicacao.size === 0) return lista;
      return lista.map((it) => {
        const d = itensDePublicacao.get(getItemRawId(String(it.id)));
        return d ? ({ ...it, data_publicacao_origem: d } as T) : it;
      });
    },
    [itensDePublicacao],
  );

  const itemPassaFiltroComentario = useCallback(
    (item: ItemAgendaUnificado) => {
      if (filtroOrigemPub !== "todas") {
        const dePub = itemVeioDePublicacao(
          { origem_registro: (item as any).origem_registro },
          !!itensDePublicacao?.has(getItemRawId(String(item.id))),
        );
        if (filtroOrigemPub === "com" ? !dePub : dePub) return false;
      }
      // Botão "Minhas cobranças" / "Cobranças da equipe": mostra apenas os itens cobrados.
      if (somenteCobrados) {
        const info = infoCobrancaItem(mapaCobrancas, item);
        if (!info) return false;
      }
      if (painelFiltros.cobrancas !== "todas") {
        const info = infoCobrancaItem(mapaCobrancas, item);
        const cobradoHoje = !!info?.hoje;
        if (painelFiltros.cobrancas === "hoje" ? !cobradoHoje : cobradoHoje) return false;
      }
      if (painelFiltros.comentarios === "todas") return true;
      if (resumoComentariosInicialPendente) return false;
      const temComentario = temComentarioItem(itensComComentariosGeral, item);
      return painelFiltros.comentarios === "com" ? temComentario : !temComentario;
    },
    [
      painelFiltros.comentarios,
      painelFiltros.cobrancas,
      resumoComentariosInicialPendente,
      itensComComentariosGeral,
      mapaCobrancas,
      somenteCobrados,
      escopoCobranca,
      filtroOrigemPub,
      itensDePublicacao,
    ],
  );


  // Itens em que as pessoas escolhidas no filtro "Responsáveis" estão vinculadas
  // (responsáveis/envolvidos de tarefas, eventos e audiências). Eventos e
  // audiências não trazem essas pessoas na agenda, então o filtro lateral
  // não os encontrava.
  const vinculosPessoasQuery = useQuery({
    queryKey: ["painel-vinculos-pessoas", [...painelFiltros.responsavelIds].sort().join(",")],
    enabled: painelFiltros.responsavelIds.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const ids = painelFiltros.responsavelIds;
      const fontes: [string, string, string][] = [
        ["tarefa_responsaveis", "tarefa_id", "usuario_id"],
        ["tarefa_envolvidos", "tarefa_id", "usuario_id"],
        ["evento_responsaveis", "evento_id", "usuario_id"],
        ["evento_envolvidos", "evento_id", "usuario_id"],
        ["participantes_evento", "evento_id", "usuario_id"],
        ["audiencias_advogados", "audiencia_id", "advogado_id"],
        ["audiencia_envolvidos", "audiencia_id", "usuario_id"],
      ];
      const set = new Set<string>();
      await Promise.all(fontes.map(async ([tabela, col, userCol]) => {
        for (let from = 0; ; from += 1000) {
          const { data, error } = await (supabase as any).from(tabela).select(col).in(userCol, ids).range(from, from + 999);
          if (error) throw error;
          (data || []).forEach((r: any) => r[col] && set.add(String(r[col])));
          if (!data || data.length < 1000) break;
        }
      }));
      return set;
    },
  });
  const vinculosPessoas = vinculosPessoasQuery.data;

  // Predicado de filtros da tela. `ignorarPeriodo` é usado na exportação, que
  // define seu próprio período (independente do mês exibido no calendário).
  const passaFiltrosPainel = useCallback(
    (item: any, ignorarPeriodo = false, ignorarClassificacao = false, ignorarAtividades = false, ignorarSituacoes = false) => {
      // Classificação filter (exportações escolhem o próprio tipo e ignoram o botão do painel)
      if (!ignorarClassificacao && painelFiltros.classificacoes.length > 0) {
        const tipoUpper = (item.tipo_tarefa ?? "").toUpperCase().trim();
        const tipo = (item.tipo ?? "").toLowerCase();
        const isAudiencia = tipoUpper === "AUDIÊNCIA" || tipoUpper === "AUDIENCIA" || tipo === "audiencia";
        const isPrazo = tipo === "prazo" || tipo === "prazo_parcela";
        const isParcelamento = isParcelamentoAgenda(item);
        // Evento é APENAS quando o tipo real do item é "evento". Não usar item.origem,
        // que no hook useAgendaUnificada é só um rótulo interno (tarefa vs. outras origens).
        const isEvento = tipo === "evento" || tipoUpper === "EVENTO";
        const isAta = tipoUpper === "ATA";
        const isTarefa = !isAudiencia && !isPrazo && !isEvento && !isParcelamento && !isAta;

        const match =
          (painelFiltros.classificacoes.includes("defesa") && isPrazoDefesa(item)) ||
          (painelFiltros.classificacoes.includes("ata") && isAta) ||
          (painelFiltros.classificacoes.includes("audiencia") && isAudiencia) ||
          (painelFiltros.classificacoes.includes("prazo") && isPrazo) ||
          (painelFiltros.classificacoes.includes("parcelamento") && isParcelamento) ||
          (painelFiltros.classificacoes.includes("evento") && isEvento) ||
          (painelFiltros.classificacoes.includes("tarefa") && isTarefa);
        if (!match) return false;
      }

      // Tipo de tarefa escolhido entre os que estão na agenda
      const atividadesSel = painelFiltros.atividadesSelecionadas ?? [];
      if (!ignorarAtividades && atividadesSel.length > 0) {
        const a = chaveAtividade(item, modeloPorTarefa);
        if (!a || !atividadesSel.includes(a.chave)) return false;
      }

      // Comentários e origem
      if (!itemPassaFiltroComentario(item)) return false;

      // Localiza itens que ficaram sem processo e sem publicação vinculada.
      if (painelFiltros.semVinculo) {
        const temPublicacao = !!itensDePublicacao?.has(getItemRawId(String(item.id)));
        if (!itemSemProcessoEPublicacao(item, temPublicacao)) return false;
      }

      // Status (grupo simplificado)
      if (!ignorarSituacoes && painelFiltros.statusGroup && painelFiltros.statusGroup !== "todas") {
        const st = normalizeAgendaStatus(item.status);
        const concluido = isItemTratado(item);
        const cancelado = isItemCancelado(item);
        if (painelFiltros.statusGroup === "a_concluir" && (concluido || cancelado)) return false;
        if (painelFiltros.statusGroup === "concluidas" && !concluido) return false;
        if (painelFiltros.statusGroup === "canceladas" && !cancelado) return false;
      }

      // Situação detalhada (avançado)
      if (!ignorarSituacoes && situacoesPainelEfetivas.length > 0) {
        if (!situacoesPainelEfetivas.some((v) => statusCasaSituacao(item.status, v))) return false;
      }

      if (painelFiltros.agendadoPorMim) {
        if (!user?.id || (item as any).criado_por !== user.id) return false;
      }
      // Envolvimento filter
      if (painelFiltros.souResponsavel || painelFiltros.estouEnvolvido) {
        const userId = user?.id;
        if (!userId) return false;
        const isResp =
          item.responsavel_id === userId ||
          (item as any).responsaveis_ids?.includes(userId);
        const isEnvolvido = item.participantes?.some((p) => p.usuario_id === userId);
        if (painelFiltros.souResponsavel && painelFiltros.estouEnvolvido) {
          if (!isResp && !isEnvolvido) return false;
        } else if (painelFiltros.souResponsavel) {
          if (!isResp) return false;
        } else if (painelFiltros.estouEnvolvido) {
          if (!isEnvolvido) return false;
        }
      }

      // Responsável(is) selecionado(s)
      if (painelFiltros.responsavelIds.length > 0) {
        const rid = item.responsavel_id;
        const envolvido = item.participantes?.some((p) => painelFiltros.responsavelIds.includes(p.usuario_id));
        const isMatch =
          (rid && painelFiltros.responsavelIds.includes(rid)) ||
          (item as any).responsaveis_ids?.some((id: string) => painelFiltros.responsavelIds.includes(id)) ||
          envolvido ||
          !!vinculosPessoas?.has(getItemRawId(String(item.id))) ||
          (!!item.recorrencia_pai_id && !!vinculosPessoas?.has(String(item.recorrencia_pai_id)));
        if (!isMatch) return false;
      }

      // Período (data prevista/fatal conforme escolha em "Prazo", ou data da publicação)
      if (!ignorarPeriodo && (painelFiltros.periodoInicio || painelFiltros.periodoFim)) {
        let dateStr: string | undefined;
        if (painelFiltros.periodoPorPublicacao) {
          // Filtra pela data da publicação de origem (se houver). Itens sem
          // publicação vinculada ficam de fora quando um período é definido.
          dateStr = (item as any).data_publicacao_origem
            ?? (itensDePublicacao?.get(getItemRawId(String(item.id))) ?? undefined);
        } else if (item.origem === "tarefa") {
          if (item.recorrencia_pai_id) {
            dateStr = item.data_inicio;
          } else if (painelFiltros.dataFatal && !painelFiltros.dataPrevista) {
            dateStr = item.data_fatal ?? item.data_vencimento ?? item.data_inicio;
          } else {
            dateStr = item.data_vencimento ?? item.data_fatal ?? item.data_inicio;
          }
        } else {
          dateStr = item.data_inicio;
        }
        const d = (dateStr ?? "").slice(0, 10);
        if (!d) return false;
        if (painelFiltros.periodoInicio && d < painelFiltros.periodoInicio) return false;
        if (painelFiltros.periodoFim && d > painelFiltros.periodoFim) return false;
      }

      // Filtro "Somente Hoje"
      if (!ignorarPeriodo && somenteHoje) {
        let dateStr: string | undefined;
        if (item.origem === "tarefa") {
          if (item.recorrencia_pai_id) {
            dateStr = item.data_inicio;
          } else if (painelFiltros.dataFatal && !painelFiltros.dataPrevista) {
            dateStr = item.data_fatal ?? item.data_vencimento ?? item.data_inicio;
          } else {
            dateStr = item.data_vencimento ?? item.data_fatal ?? item.data_inicio;
          }
        } else {
          dateStr = item.data_inicio;
        }
        const d = (dateStr ?? "").slice(0, 10);
        if (d !== hoje_str) return false;
      }

      // Filtro rápido de Situação (global)
      if (!ignorarSituacoes && situacaoFilter && situacaoFilter !== "todos") {
        if (!statusCasaSituacao(item.status, situacaoFilter)) return false;
      }

      // Busca por processo (só dígitos): mantém apenas itens daquele processo
      if (buscaProcessoDigits.length >= 4) {
        if (!itemCasaNumeroBusca(item, buscaProcessoDigits)) return false;
      }

      // Busca textual: qualquer palavra em QUALQUER campo do item
      // (título, descrição, observações, tipo, situação, prioridade, partes,
      // local, fórum, sala, modalidade, órgão, responsável, envolvidos,
      // número/assunto do processo...). Acentos são ignorados.
      if (buscaTexto) {
        const alvo = textoBuscavelItem(item);
        const palavras = semAcento(buscaTexto).split(/\s+/).filter(Boolean);
        if (!palavras.every((p) => alvo.includes(p))) return false;
      }


      return true;
    },
    [painelFiltros, situacoesPainelEfetivas, itemPassaFiltroComentario, user?.id, somenteHoje, hoje_str, situacaoFilter, buscaProcessoDigits, buscaTexto, itensDePublicacao, modeloPorTarefa, vinculosPessoas],


  );

  const itensPainelFiltrados = useMemo(
    () => itensAgenda.filter((item) => passaFiltrosPainel(item)),
    [itensAgenda, passaFiltrosPainel],
  );

  // Processos em Acompanhamento Especial entre os itens carregados: define onde
  // mostrar a bolinha vermelha "A" nas visões do Painel.
  const { data: processosAcompanhados = new Set<string>() } = useProcessosAcompanhamento(itensAgenda);

  // ===== Busca global (modo Lista, sem filtro de data) =====
  // A lista normal carrega só a janela do calendário. Quando o usuário pesquisa
  // no modo Lista SEM preencher o filtro de data (Período), buscamos no banco
  // TODO o histórico (2015 → 2100), para a busca valer para qualquer item.
  const buscaAtiva = buscaProcessoDigits.length >= 4 || !!buscaTexto;
  const buscaGlobalAtiva =
    viewMode === "lista" &&
    buscaAtiva &&
    !painelFiltros.periodoInicio &&
    !painelFiltros.periodoFim;

  // ===== Aviso no modo Calendário: pesquisa com ocorrências fora do mês =====
  const buscaForaDoMesAtiva =
    viewMode === "agenda" &&
    buscaAtiva &&
    !painelFiltros.periodoInicio &&
    !painelFiltros.periodoFim;

  // Desempenho: o histórico baixado NÃO depende do texto digitado (o texto é
  // filtrado localmente). Só a busca por número completo (>=15 dígitos) filtra
  // no banco. Assim o histórico é baixado uma vez e reaproveitado a cada tecla,
  // e Lista e Calendário compartilham o mesmo cache.
  const buscaPorNumeroServidor = buscaProcessoDigits.length >= 15 && !buscaTexto;
  const chaveBuscaHistorico = buscaPorNumeroServidor ? buscaProcessoDigits : "historico";
  const buscaHistoricoQuery = useQuery({
    queryKey: ["painel-busca-historico", JSON.stringify(filters), chaveBuscaHistorico],
    enabled: buscaGlobalAtiva || buscaForaDoMesAtiva,
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
    queryFn: async () => {
      const f: any = {
        ...filters,
        dataInicio: new Date(2015, 0, 1),
        dataFim: new Date(2100, 11, 31, 23, 59, 59),
      };
      delete f.enabled;
      if (buscaPorNumeroServidor) {
        const { data: procs } = await supabase.rpc("find_processo_by_digits" as any, { _numero: buscaProcessoDigits });
        const ids = ((procs as any[]) ?? []).map((p) => p.id).filter(Boolean);
        // Sem processo cadastrado ainda pode haver audiência com o número gravado.
        f.processoIds = ids.length ? ids : ["00000000-0000-0000-0000-000000000000"];
        f.processoNumeroDigits = buscaProcessoDigits;
      }
      // Atividades sem processo ligado que trazem o número só no texto (título,
      // descrição, observações): sem isto a lista vinha vazia e não dava para reabri-las.
      const semProcessoPromise = buscaPorNumeroServidor
        ? buscarItensSemProcessoPorNumero({ digitos: buscaProcessoDigits, filtros: filters as any, userId: user?.id })
        : Promise.resolve([] as any[]);
      // Páginas baixadas em paralelo (lotes de 4) em vez de uma por vez.
      const coletados: any[] = [];
      const LOTE = 4;
      let acabou = false;
      for (let base = 0; base < 20 && !acabou; base += LOTE) {
        const paginas = await Promise.all(
          Array.from({ length: Math.min(LOTE, 20 - base) }, (_, i) => fetchAgendaPage(f, base + i, user?.id)),
        );
        for (const pageItens of paginas) {
          coletados.push(...pageItens);
          if (proximaPaginaAgenda(pageItens, base + 1) === undefined) { acabou = true; break; }
        }
      }
      coletados.push(...(await semProcessoPromise));
      const vistos = new Set<string>();
      return coletados.filter((it) => {
        const k = `${it.origem}:${it.id}`;
        if (vistos.has(k)) return false;
        vistos.add(k);
        return true;
      });
    },
  });
  const buscaGlobalQuery = buscaHistoricoQuery;
  const buscaForaDoMesQuery = buscaHistoricoQuery;
  const buscaForaDoMesCount = useMemo(() => {
    if (!buscaForaDoMesAtiva || !buscaForaDoMesQuery.data) return 0;
    return (buscaForaDoMesQuery.data as any[]).filter((item) => {
      if (!passaFiltrosPainel(item)) return false;
      const dk = String(item.data_inicio ?? item.data_vencimento ?? item.data_fatal ?? "").slice(0, 10);
      return !!dk && (dk < rangeInicioStr || dk > rangeFimStr);
    }).length;
  }, [buscaForaDoMesAtiva, buscaForaDoMesQuery.data, passaFiltrosPainel, rangeInicioStr, rangeFimStr]);

  // Itens vencidos (anteriores ao mês exibido) ainda não tratados/cancelados,
  // mesclados às visões Lista e Equipe.
  const itensListaEquipeBruta = useMemo(() => {
    let base = itensPainelFiltrados;
    if (drill) {
      const doDrill = (drillQuery.data ?? []).filter((item: any) => passaFiltrosPainel(item, true));
      const vistos = new Set(doDrill.map((i: any) => `${i.origem}:${i.id}`));
      base = [
        ...doDrill,
        ...base.filter((i: any) => !vistos.has(`${i.origem}:${i.id}`)),
      ];
      return base.filter((item) => passaMetricaRanking(item, drill.metrica, drill.de, drill.ate, hoje_str));
    }
    // Busca global: sem filtro de data, a pesquisa vale para todo o histórico
    if (buscaGlobalAtiva && buscaGlobalQuery.data) {
      return (buscaGlobalQuery.data as any[]).filter((item) => passaFiltrosPainel(item));
    }
    if (vencidosAtivo) {
      // Quando o usuário filtra por uma situação (ex.: Protocolado, Baixado) ou
      // pelo grupo Concluídas/Canceladas, os itens encerrados de meses anteriores
      // também precisam aparecer — antes eram descartados aqui.
      const pediuEncerrados =
        situacoesPainelEfetivas.length > 0 ||
        (situacaoFilter && situacaoFilter !== "todos") ||
        painelFiltros.statusGroup === "concluidas" ||
        painelFiltros.statusGroup === "canceladas";
      const anteriores = (vencidosQuery.data ?? []).filter(
        (item) => (drill || modoProtocoladosBaixados || pediuEncerrados ? true : !isItemEncerrado(item)) && passaFiltrosPainel(item),
      );
      if (anteriores.length > 0) {
        const vistos = new Set(base.map((i) => `${i.origem}:${i.id}`));
        base = [...anteriores.filter((i) => !vistos.has(`${i.origem}:${i.id}`)), ...base];
      }
    }
    return base;
  }, [vencidosAtivo, vencidosQuery.data, itensPainelFiltrados, passaFiltrosPainel, drill, drillQuery.data, hoje_str, modoProtocoladosBaixados, buscaGlobalAtiva, buscaGlobalQuery.data, situacoesPainelEfetivas, painelFiltros.statusGroup, situacaoFilter]);
  // Junta várias leituras: o cadastro principal não repete as parcelas já listadas.
  const itensListaEquipe = useMemo(() => semPaisDeParcelas(itensListaEquipeBruta), [itensListaEquipeBruta]);

  // ===== Visão Lista: só o dia escolhido (quando não há período, ranking ou busca) =====
  const diaListaEfetivo = diaLista || hoje_str;
  const listaPorDia =
    viewMode === "lista" && !drill && !buscaGlobalAtiva && !modoProtocoladosBaixados &&
    !painelFiltros.periodoInicio && !painelFiltros.periodoFim && !somenteHoje;
  // Coordenação da Lista (usada também pelo filtro de etiquetas ao lado da data)
  const listaForcedCoordenacaoId =
    tabMode === "pessoal"
      ? "all"
      : isAdmin
        ? (adminCoordFilter === "todas" ? "all" : adminCoordFilter)
        : (coordenacoesUsuario[0] ?? "all");
  const usarFatalLista = painelFiltros.dataFatal && !painelFiltros.dataPrevista;
  const itensListaExibidos = useMemo(
    () => (listaPorDia ? itensListaEquipe.filter((i: any) => itemCaiNoDia(i, diaListaEfetivo, usarFatalLista)) : itensListaEquipe),
    [listaPorDia, itensListaEquipe, diaListaEfetivo, usarFatalLista],
  );
  // Carga rápida da Lista: busca só o dia escolhido enquanto o mês inteiro ainda carrega.
  const listaDiaRapidaAtiva = listaPorDia && totaisCarregando;
  const listaDiaQuery = useQuery({
    queryKey: ["painel-lista-dia", JSON.stringify(filters), diaListaEfetivo, user?.id],
    enabled: listaDiaRapidaAtiva,
    staleTime: 60_000,
    queryFn: async () => {
      const f: any = {
        ...filters,
        dataInicio: new Date(`${diaListaEfetivo}T00:00:00`),
        dataFim: new Date(`${diaListaEfetivo}T23:59:59`),
      };
      delete f.enabled;
      const coletados: any[] = [];
      for (let page = 0; page < 10; page++) {
        const pageItens = await fetchAgendaPage(f, page, user?.id);
        coletados.push(...pageItens);
        if (proximaPaginaAgenda(pageItens, page + 1) === undefined) break;
      }
      const vistos = new Set<string>();
      return coletados.filter((it) => {
        const k = `${it.origem}:${it.id}`;
        if (vistos.has(k)) return false;
        vistos.add(k);
        return true;
      });
    },
  });
  const usarListaDiaRapida = listaDiaRapidaAtiva && !!listaDiaQuery.data;
  // Data fatal, data-base, dia do cadastro ou "Cadastradas por mim": essas atividades
  // vencem em outros dias (ou não têm a pessoa como responsável), então a Lista
  // busca direto pelo dia escolhido em vez de depender do mês carregado.
  const listaRefAtiva = listaPorDia && (refDiaLista !== "limite" || listaSoMinhas);
  const filtrosListaRef = useMemo(() => {
    const { dataInicio: _i, dataFim: _f, enabled: _e, ...escopo } = filters as any;
    // "Cadastradas por mim" sai do escopo pessoal: a pessoa pode ter cadastrado
    // atividades sem ser responsável nem envolvida.
    if (listaSoMinhas && escopoExportacaoMim) {
      return {
        ...escopo,
        ...escopoExportacaoMim,
        pessoal: undefined,
        responsavelIds: "responsavelIds" in escopoExportacaoMim ? escopoExportacaoMim.responsavelIds : undefined,
      };
    }
    return escopo;
  }, [filters, listaSoMinhas, escopoExportacaoMim]);
  // O mês aberto já está (ou está chegando) na tela com o mesmo escopo: esses dias
  // saem dele, e a busca própria lê só o que fica fora do mês. "Cadastradas por
  // mim" muda o escopo, então não reaproveita.
  const reaproveitarMesLista = listaRefAtiva && !listaSoMinhas;
  // Com o mês ainda carregando, o dia é lido direto: a Lista não espera o mês.
  const mesProntoRef = useRef(false);
  // "Pronto" exige dados reais do mês atual: durante a troca de mês ou a leitura
  // do cache, a consulta ainda não começou e não pode passar por concluída.
  const mesListaPronto =
    agendaQuery.isSuccess && !agendaQuery.isPlaceholderData && !agendaQuery.hasNextPage && !agendaQuery.isFetchingNextPage;
  mesProntoRef.current = mesListaPronto;
  const listaRefQuery = useQuery({
    // Prefixo "agenda-unificada": recarrega sozinha quando uma atividade é salva.
    queryKey: ["agenda-unificada", "painel-lista-dia-ref", refDiaLista, diaListaEfetivo, listaSoMinhas, listaSemProcesso, reaproveitarMesLista ? `${rangeInicioStr}:${rangeFimStr}` : "", JSON.stringify(filtrosListaRef), user?.id],
    enabled: listaRefAtiva && !!user?.id,
    staleTime: 60_000,
    queryFn: async () => {
      const jaCarregado = intervaloReaproveitadoDoMes(reaproveitarMesLista, mesProntoRef.current, { inicio: rangeInicioStr, fim: rangeFimStr });
      const r = await buscarItensDoDiaPorReferencia({
        referencia: refDiaLista,
        dia: diaListaEfetivo,
        filtros: filtrosListaRef,
        userId: user?.id,
        somenteCriadoPor: listaSoMinhas ? user?.id : undefined,
        semProcesso: listaSemProcesso,
        jaCarregado,
      });
      // `direto`: o dia veio inteiro desta leitura, sem depender do mês.
      return { ...r, direto: jaCarregado === null };
    },
  });
  // Itens da busca própria, antes do filtro de atividades (para os chips do topo).
  const itensListaRefBase = useMemo(
    () => {
      if (!listaRefAtiva) return [] as any[];
      const buscados = (listaRefQuery.data?.itens ?? []) as any[];
      return reaproveitarMesLista
        ? juntarItensDiaReferencia(itensAgenda as any[], buscados, diaListaEfetivo, refDiaLista)
        : buscados;
    },
    [listaRefAtiva, listaRefQuery.data, reaproveitarMesLista, itensAgenda, diaListaEfetivo, refDiaLista],
  );
  // Leitura que contou com o mês, mas o mês ainda não está completo: a lista ainda cresce.
  const listaRefDependeDoMes = reaproveitarMesLista && !!listaRefQuery.data && !listaRefQuery.data.direto && !mesListaPronto;
  const listaRefCarregando =
    listaRefAtiva && ((listaRefQuery.isFetching && !listaRefQuery.data) || listaRefDependeDoMes);
  const itensListaVisiveis = useMemo(() => {
    const base = listaRefAtiva
      ? itensListaRefBase.filter((i: any) => passaFiltrosPainel(i, true))
      : usarListaDiaRapida
        ? (listaDiaQuery.data as any[]).filter(
            (i: any) => passaFiltrosPainel(i) && itemCaiNoDia(i, diaListaEfetivo, usarFatalLista),
          )
        : itensListaExibidos;
    // As leituras são juntadas depois de filtradas uma a uma: o cadastro principal
    // de um parcelamento pode voltar por outra leitura (busca, vencidos, dia).
    return semPaisDeParcelas(listaPorDia && listaSemProcesso ? base.filter(itemSemProcesso) : base);
  }, [listaRefAtiva, itensListaRefBase, usarListaDiaRapida, listaDiaQuery.data, passaFiltrosPainel, usarFatalLista, diaListaEfetivo, itensListaExibidos, listaPorDia, listaSemProcesso]);
  // Linhas que já chegaram aparecem na hora; leituras que só acrescentam itens
  // (vencidos anteriores, resto do período) não escondem a Lista.
  const cargaLista = estadoCargaLista({
    bloqueante: resumoComentariosInicialPendente,
    carregando:
      buscaGlobalAtiva && !drill
        ? buscaGlobalQuery.isLoading
        : listaRefAtiva
          ? listaRefQuery.isLoading
          : listaPorDia
            ? (listaDiaRapidaAtiva ? !usarListaDiaRapida && listaDiaQuery.isLoading : isLoading)
            : isLoading,
    complemento:
      buscaGlobalAtiva && !drill
        ? false
        : listaRefAtiva
          ? listaRefDependeDoMes
          : listaPorDia
            ? listaDiaRapidaAtiva && !usarListaDiaRapida
            : totaisCarregando || (vencidosAtivo && (vencidosQuery.isLoading || vencidosQuery.isPlaceholderData || !!vencidosQuery.hasNextPage || vencidosQuery.isFetchingNextPage)),
    temItens: itensListaVisiveis.length > 0,
  });
  const navDiaLista = (delta: number) => {
    const d = addDays(new Date(`${diaListaEfetivo}T12:00:00`), delta);
    setDiaLista(format(d, "yyyy-MM-dd"));
    if (d.getMonth() !== mesAtual.getMonth() || d.getFullYear() !== mesAtual.getFullYear()) setMesAtual(d);
  };

  // Tipos de tarefa presentes na agenda carregada (contados sem o próprio filtro de tipo)
  const atividadesOpcoes = useMemo(() => {
    let base = listaRefAtiva
      ? itensListaRefBase.filter((i: any) => passaFiltrosPainel(i, true, false, true))
      : itensAgenda.filter((i) => passaFiltrosPainel(i, false, false, true));
    if (listaPorDia && !listaRefAtiva) base = base.filter((i: any) => itemCaiNoDia(i, diaListaEfetivo, usarFatalLista));
    if (listaPorDia && listaSemProcesso) base = base.filter(itemSemProcesso);
    return agruparAtividadesDaAgenda(base, modeloPorTarefa);
  }, [itensAgenda, passaFiltrosPainel, listaPorDia, diaListaEfetivo, usarFatalLista, modeloPorTarefa, listaRefAtiva, itensListaRefBase, listaSemProcesso]);

  // ===== Classificação de um item (mesma regra do filtro de classificação) =====
  const classificarItem = (item: any): "audiencia" | "prazo" | "parcelamento" | "evento" | "tarefa" | "ata" => {
    const tipoUpper = (item?.tipo_tarefa ?? "").toUpperCase().trim();
    const tipo = (item?.tipo ?? "").toLowerCase();
    if (tipoUpper === "AUDIÊNCIA" || tipoUpper === "AUDIENCIA" || tipo === "audiencia") return "audiencia";
    if (isParcelamentoAgenda(item)) return "parcelamento";
    if (tipo === "prazo") return "prazo";
    if (tipo === "evento" || tipoUpper === "EVENTO") return "evento";
    if (tipoUpper === "ATA") return "ata";
    return "tarefa";
  };

  // ===== Exportação (Excel) com período e tipos selecionáveis =====
  const [pessoasLoteOpen, setPessoasLoteOpen] = useState(false);
  const [remanejamentoOpen, setRemanejamentoOpen] = useState(false);
  const [workflowOpen, setWorkflowOpen] = useState(false);

  const exportarAtividades = async (
    inicio: string,
    fim: string,
    tipos: string[],
    coordIds: string[] = [],
    situacoesSel: string[] = [],
    pessoaIds: string[] = [],
    papeisPessoas: { responsavel: boolean; envolvido: boolean } = { responsavel: false, envolvido: false },
    referencia: "vencimento" | "cadastro" = "vencimento",
    agendadoPorMim = false,
  ) => {
    const porCadastro = referencia === "cadastro" && !!(inicio || fim);

    // Converte para o dia em Brasília: datas com horário (ex.: "2026-11-03T01:00:00Z")
    // não podem ser cortadas nos 10 primeiros caracteres, senão compromissos da
    // noite caem no dia seguinte (UTC) e somem do filtro "Hoje".
    const fmtBrt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });
    const diaBrt = (v: any): string => {
      if (!v) return "";
      if (v instanceof Date) return isNaN(v.getTime()) ? "" : fmtBrt.format(v);
      const s = String(v);
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      const d = new Date(s);
      return isNaN(d.getTime()) ? s.slice(0, 10) : fmtBrt.format(d);
    };
    const dataRefItem = (it: any) => {
      const prev = diaBrt(it.data_vencimento ?? it.data_inicio ?? it.data ?? it.start);
      const fatal = diaBrt(it.data_fatal);
      return { prev, fatal };
    };

    // Quando um período é informado, buscamos direto no banco nesse período —
    // o painel só carrega o mês exibido no calendário, o que fazia a exportação
    // trazer menos atividades (audiências, prazos etc.) do que o esperado.
    let baseItens: any[] = itensPainelFiltrados;
    if (inicio || fim) {
      let dInicio = inicio ? new Date(inicio + "T00:00:00-03:00") : new Date(2015, 0, 1);
      let dFim = fim ? new Date(fim + "T23:59:59-03:00") : new Date(2100, 0, 1);
      if (porCadastro) {
        // Itens cadastrados no período podem vencer bem depois (ou um pouco antes):
        // busca uma janela ampla e filtra pela data de cadastro abaixo.
        dInicio = new Date(dInicio.getTime() - 90 * 86400000);
        dFim = new Date(dFim.getTime() + 2 * 365 * 86400000);
      }
      const statusEscolhidos = situacoesSel.flatMap((v) => v.split("|")).filter(Boolean);
      const filtrosPeriodo = {
        ...filters,
        // Com "Agendadas por mim" a busca sai do escopo pessoal: sem isso só
        // voltariam itens onde a pessoa também é responsável ou envolvida.
        ...(agendadoPorMim && escopoExportacaoMim
          ? {
              ...escopoExportacaoMim,
              pessoal: undefined,
              responsavelIds:
                "responsavelIds" in escopoExportacaoMim ? escopoExportacaoMim.responsavelIds : undefined,
            }
          : {}),
        dataInicio: dInicio,
        dataFim: dFim,
        // Aplicar o tipo já na consulta evita carregar categorias não
        // relacionadas e reduz o volume dos relatórios recortados.
        tipos: tipos.length > 0 ? tiposConsultaExportacao(tipos) : undefined,
        ...(statusEscolhidos.length > 0 ? { statusIn: Array.from(new Set(statusEscolhidos)) } : {}),
      };
      const coletados: any[] = [];
      for (let page = 0; page < 200; page++) {
        const pageItens = await fetchAgendaPage(filtrosPeriodo as any, page, user?.id);
        coletados.push(...pageItens);
        if (proximaPaginaAgenda(pageItens, page + 1) === undefined) break;
      }
      const vistos = new Set<string>();
      baseItens = coletados
        .filter((it) => {
          const k = String(it.id);
          if (vistos.has(k)) return false;
          vistos.add(k);
          return true;
        })
        .filter((it) => passaFiltrosPainel(it, true, true));
    }

    const recorrentesVistos = new Set<string>();
    const itensExport = semPaisDeParcelas(baseItens).filter((it: any) => {
      if (!itemCasaTiposExportacao(it, classificarItem(it), tipos)) return false;
      // "Agendadas por mim" escolhe o próprio relatório: vale tanto para a lista
      // da tela quanto para a busca feita no período escolhido.
      if (agendadoPorMim && (!user?.id || String((it as any).criado_por ?? "") !== String(user.id))) return false;
      if (situacoesSel.length > 0 && !situacoesSel.some((v) => statusCasaSituacao(it.status, v))) return false;
      if (coordIds.length > 0) {
        const cid = it.coordenacao_id ?? it.processo?.coordenacao_id ?? null;
        if (!cid || !coordIds.includes(cid)) return false;
      }
      if (inicio || fim) {
        const dentro = (d: string) =>
          !!d && (!inicio || d >= inicio) && (!fim || d <= fim);
        if (porCadastro) {
          if (String(it.id).startsWith("prazo-tst-")) return false;
          if (!dentro(diaBrt(it.created_at))) return false;
        } else {
          const { prev, fatal } = dataRefItem(it);
          if (!dentro(prev) && !dentro(fatal)) return false;
        }
      }
      // Itens recorrentes (ex.: "conferir diariamente") aparecem uma vez por dia na
      // agenda. Na exportação, uma linha por item basta — evita repetir todo o mês.
      const baseId = String(it.id).split("::")[0];
      const ehOcorrencia = String(it.id).includes("::") || !!it.recorrencia_pai_id;
      if (ehOcorrencia) {
        if (recorrentesVistos.has(baseId)) return false;
        recorrentesVistos.add(baseId);
      }
      return true;
    });


    // Coletar IDs por origem para buscar responsáveis/envolvidos (N:N)
    const tarefaIds: string[] = [];
    const eventoIds: string[] = [];
    const audienciaIds: string[] = [];
    for (const it of itensExport) {
      const rawId = String(it.id);
      if (rawId.startsWith("audiencia-det-")) {
        audienciaIds.push(rawId.replace("audiencia-det-", ""));
      } else if (eventoPaiDaParcela(it)) {
        // Parcela: as pessoas ficam no cadastro principal.
        const pai = eventoPaiDaParcela(it)!;
        if (!eventoIds.includes(pai)) eventoIds.push(pai);
      } else if (rawId.startsWith("prazo-tst-") || rawId.startsWith("parcela-")) {
        // sem N:N próprio — ignorar
      } else if (it.origem === "tarefa") {
        // Ocorrências de tarefas recorrentes chegam como "<uuid>:<data>".
        const base = rawId.split(":")[0];
        if (!tarefaIds.includes(base)) tarefaIds.push(base);
      } else if (it.origem === "evento") {
        eventoIds.push(rawId.split("::")[0]);
      }
    }

    // Milhares de IDs numa única chamada estouram o limite da URL. Os lotes
    // também propagam o erro real em vez de deixar a exportação morrer sem aviso.
    const lerVinculosEmLotes = async (
      ids: string[],
      consulta: (lote: string[]) => any,
    ) => ({ data: await inChunks(consulta, ids) });
    const [tarefaResp, tarefaEnv, eventoResp, eventoEnv, audAdv, audEnv, eventoPart] = await Promise.all([
      lerVinculosEmLotes(tarefaIds, (lote) =>
        supabase.from("tarefa_responsaveis").select("tarefa_id, usuario_id").in("tarefa_id", lote)),
      lerVinculosEmLotes(tarefaIds, (lote) =>
        supabase.from("tarefa_envolvidos").select("tarefa_id, usuario_id").in("tarefa_id", lote)),
      lerVinculosEmLotes(eventoIds, (lote) =>
        supabase.from("evento_responsaveis").select("evento_id, usuario_id").in("evento_id", lote)),
      lerVinculosEmLotes(eventoIds, (lote) =>
        supabase.from("evento_envolvidos").select("evento_id, usuario_id").in("evento_id", lote)),
      lerVinculosEmLotes(audienciaIds, (lote) =>
        supabase.from("audiencias_advogados").select("audiencia_id, advogado_id").in("audiencia_id", lote)),
      lerVinculosEmLotes(audienciaIds, (lote) =>
        supabase.from("audiencia_envolvidos").select("audiencia_id, usuario_id").in("audiencia_id", lote)),
      lerVinculosEmLotes(eventoIds, (lote) =>
        supabase.from("participantes_evento").select("evento_id, usuario_id").in("evento_id", lote)),
    ]);
    // Parcelamentos gravam a pessoa como participante: vale como responsável
    // quando o evento não tem responsáveis próprios (mesma regra da tela).
    const eventosComResp = new Set(((eventoResp.data as any[]) || []).map((r) => r.evento_id));
    const eventoPartResp = ((eventoPart.data as any[]) || []).filter((r) => !eventosComResp.has(r.evento_id));

    // Detalhes completos das audiências (pauta): tipo, modalidade, partes,
    // preposto, testemunhas, fórum/vara — usados nas colunas da planilha.
    const audDetalhes = new Map<string, any>();
    if (audienciaIds.length > 0) {
      for (let i = 0; i < audienciaIds.length; i += 200) {
        const { data } = await supabase
          .from("audiencias_detectadas")
          .select(
            "id, titulo, tipo_audiencia, modalidade, forum, sala_forum, vara_camara, comarca, polo_ativo, cliente, terceirizado, preposto, testemunhas, advogado, funcao, hora, hora_fim, local_audiencia",
          )
          .in("id", audienciaIds.slice(i, i + 200));
        (data || []).forEach((a: any) => audDetalhes.set(String(a.id), a));
      }
    }


    const allProfileIds = new Set<string>();
    ((tarefaResp.data as any[]) || []).forEach((r) => r.usuario_id && allProfileIds.add(r.usuario_id));
    ((tarefaEnv.data as any[]) || []).forEach((r) => r.usuario_id && allProfileIds.add(r.usuario_id));
    ((eventoResp.data as any[]) || []).forEach((r) => r.usuario_id && allProfileIds.add(r.usuario_id));
    ((eventoEnv.data as any[]) || []).forEach((r) => r.usuario_id && allProfileIds.add(r.usuario_id));
    eventoPartResp.forEach((r) => r.usuario_id && allProfileIds.add(r.usuario_id));
    ((audAdv.data as any[]) || []).forEach((r) => r.advogado_id && allProfileIds.add(r.advogado_id));
    ((audEnv.data as any[]) || []).forEach((r) => r.usuario_id && allProfileIds.add(r.usuario_id));
    const nomeById = new Map<string, string>();
    if (allProfileIds.size > 0) {
      const profs = await inChunks(
        (lote: string[]) => supabase.from("profiles_basic" as any).select("id, nome").in("id", lote),
        Array.from(allProfileIds),
      );
      (profs || []).forEach((p: any) => p?.id && nomeById.set(p.id, p.nome));
    }

    const pushNome = (map: Map<string, string[]>, key: string, nome?: string | null) => {
      if (!nome) return;
      const arr = map.get(key) ?? [];
      if (!arr.includes(nome)) arr.push(nome);
      map.set(key, arr);
    };
    const respMap = new Map<string, string[]>();
    const envMap = new Map<string, string[]>();
    const respIdsMap = new Map<string, Set<string>>();
    const envIdsMap = new Map<string, Set<string>>();
    const pushId = (map: Map<string, Set<string>>, key: string, id?: string | null) => {
      if (!id) return;
      const set = map.get(key) ?? new Set<string>();
      set.add(String(id));
      map.set(key, set);
    };
    ((tarefaResp.data as any[]) || []).forEach((r) => { pushNome(respMap, `t:${r.tarefa_id}`, nomeById.get(r.usuario_id)); pushId(respIdsMap, `t:${r.tarefa_id}`, r.usuario_id); });
    ((tarefaEnv.data as any[]) || []).forEach((r) => { pushNome(envMap, `t:${r.tarefa_id}`, nomeById.get(r.usuario_id)); pushId(envIdsMap, `t:${r.tarefa_id}`, r.usuario_id); });
    ((eventoResp.data as any[]) || []).forEach((r) => { pushNome(respMap, `e:${r.evento_id}`, nomeById.get(r.usuario_id)); pushId(respIdsMap, `e:${r.evento_id}`, r.usuario_id); });
    eventoPartResp.forEach((r) => { pushNome(respMap, `e:${r.evento_id}`, nomeById.get(r.usuario_id)); pushId(respIdsMap, `e:${r.evento_id}`, r.usuario_id); });
    ((eventoEnv.data as any[]) || []).forEach((r) => { pushNome(envMap, `e:${r.evento_id}`, nomeById.get(r.usuario_id)); pushId(envIdsMap, `e:${r.evento_id}`, r.usuario_id); });
    ((audAdv.data as any[]) || []).forEach((r) => { pushNome(respMap, `a:${r.audiencia_id}`, nomeById.get(r.advogado_id)); pushId(respIdsMap, `a:${r.audiencia_id}`, r.advogado_id); });
    ((audEnv.data as any[]) || []).forEach((r) => { pushNome(envMap, `a:${r.audiencia_id}`, nomeById.get(r.usuario_id)); pushId(envIdsMap, `a:${r.audiencia_id}`, r.usuario_id); });

    // Sempre em BRT: valores timestamptz voltam em UTC e mostravam a hora errada.
    const extractHora = (iso?: string | null) => horaBrt(iso);

    const coordIdsSet = new Set<string>();
    for (const it of itensExport) {
      const cid = (it as any).coordenacao_id ?? it.processo?.coordenacao_id;
      if (cid) coordIdsSet.add(cid);
    }
    const coordNomeById = new Map<string, string>();
    if (coordIdsSet.size > 0) {
      const { data: coords } = await supabase
        .from("coordenacoes")
        .select("id, nome")
        .in("id", Array.from(coordIdsSet));
      (coords || []).forEach((c: any) => c?.id && coordNomeById.set(c.id, c.nome));
    }

    // Filtro por pessoas: responsável e/ou envolvido nos itens exportados
    const casaFiltroPessoas = (it: any) => {
      if (pessoaIds.length === 0) return true;
      const rawId = String(it.id);
      const key = rawId.startsWith("audiencia-det-")
        ? `a:${rawId.replace("audiencia-det-", "")}`
        : it.origem === "tarefa"
          ? `t:${rawId.split(":")[0]}`
          : it.origem === "evento"
            ? `e:${eventoPaiDaParcela(it) ?? rawId.split("::")[0]}`
            : "";
      const respIds = new Set(respIdsMap.get(key) ?? []);
      if (it.responsavel_id) respIds.add(String(it.responsavel_id));
      (it.responsaveis_ids ?? []).forEach((id: string) => respIds.add(String(id)));
      const envIds = new Set(envIdsMap.get(key) ?? []);
      (it.participantes ?? []).forEach((p: any) => p?.usuario_id && envIds.add(String(p.usuario_id)));
      const ehResp = Array.from(respIds).some((id) => pessoaIds.includes(id));
      const ehEnv = Array.from(envIds).some((id) => pessoaIds.includes(id));
      const { responsavel: querResp, envolvido: querEnv } = papeisPessoas;
      if (querResp && !querEnv) return ehResp;
      if (querEnv && !querResp) return ehEnv;
      return ehResp || ehEnv;
    };

    const itensOrdenados = [...itensExport].filter(casaFiltroPessoas).sort((a, b) => {
      const da = String(a.data_vencimento ?? a.data_inicio ?? "").slice(0, 10);
      const db = String(b.data_vencimento ?? b.data_inicio ?? "").slice(0, 10);
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      return da.localeCompare(db);
    });
    const datasPublicacaoDjen = await buscarDatasPublicacaoDjen(itensOrdenados);

    // Buscar partes (reclamante/reclamada) e cliente dos processos vinculados
    const processoIds = Array.from(
      new Set(
        itensExport
          .map((it: any) => it.processo?.id ?? it.processo_id)
          .filter(Boolean)
          .map(String),
      ),
    );
    const partesById = new Map<string, { ativo: string; passivo: string; clienteId: string | null; substituido: string | null }>();
    const clienteNomeById = new Map<string, string>();
    if (processoIds.length > 0) {
      for (let i = 0; i < processoIds.length; i += 200) {
        const { data: procs } = await supabase
          .from("processos")
          .select("id, polo_ativo, substituido_nome, polo_passivo, cliente_id")
          .in("id", processoIds.slice(i, i + 200));
        (procs || []).forEach((p: any) =>
          partesById.set(String(p.id), {
            ativo: poloAtivoComSubstituido(p.polo_ativo, p.substituido_nome),
            passivo: p.polo_passivo ?? "",
            clienteId: p.cliente_id ?? null,
            substituido: p.substituido_nome ?? null,
          }),
        );
      }
      const clienteIds = Array.from(
        new Set(Array.from(partesById.values()).map((p) => p.clienteId).filter(Boolean) as string[]),
      );
      for (let i = 0; i < clienteIds.length; i += 200) {
        const { data: cls } = await supabase
          .from("clientes")
          .select("id, nome")
          .in("id", clienteIds.slice(i, i + 200));
        (cls || []).forEach((c: any) => c?.id && clienteNomeById.set(String(c.id), c.nome ?? ""));
      }
    }

    // Etiquetas aplicadas nos itens e nos processos vinculados
    const etiquetaIdsAlvo = new Set<string>();
    for (const it of itensOrdenados) {
      const rawId = String(it.id).replace("audiencia-det-", "").split("::")[0];
      if (/^[0-9a-f-]{36}$/i.test(rawId)) etiquetaIdsAlvo.add(rawId);
    }
    processoIds.forEach((p) => etiquetaIdsAlvo.add(p));
    const etiquetasPorEntidade = new Map<string, string[]>();
    if (etiquetaIdsAlvo.size > 0) {
      const alvos = Array.from(etiquetaIdsAlvo);
      const vinculos: any[] = [];
      for (let i = 0; i < alvos.length; i += 300) {
        const { data } = await supabase
          .from("etiquetas_itens")
          .select("entidade_id, etiqueta_id")
          .in("entidade_id", alvos.slice(i, i + 300));
        vinculos.push(...((data as any[]) || []));
      }
      const etqIds = Array.from(new Set(vinculos.map((v) => String(v.etiqueta_id))));
      const etqNome = new Map<string, string>();
      for (let i = 0; i < etqIds.length; i += 300) {
        const { data } = await supabase
          .from("etiquetas")
          .select("id, nome")
          .in("id", etqIds.slice(i, i + 300));
        (data as any[] | null)?.forEach((e) => etqNome.set(String(e.id), e.nome ?? ""));
      }
      for (const v of vinculos) {
        const nome = etqNome.get(String(v.etiqueta_id));
        if (!nome) continue;
        const arr = etiquetasPorEntidade.get(String(v.entidade_id)) ?? [];
        if (!arr.includes(nome)) arr.push(nome);
        etiquetasPorEntidade.set(String(v.entidade_id), arr);
      }
    }

    const rowsFinal = itensOrdenados.map((it) => {
      const rawId = String(it.id);
      let key = "";
      let horario = "";
      if (rawId.startsWith("audiencia-det-")) {
        key = `a:${rawId.replace("audiencia-det-", "")}`;
        horario = it.dia_inteiro ? "" : extractHora(it.data_inicio);
      } else if (it.origem === "tarefa") {
        key = `t:${rawId.split(":")[0]}`;
        horario = (it.hora_fatal ?? "").slice(0, 5);
      } else if (it.origem === "evento") {
        key = `e:${eventoPaiDaParcela(it) ?? rawId.split("::")[0]}`;
        horario = it.dia_inteiro ? "" : extractHora(it.data_inicio);
      }
      const responsaveisArr = respMap.get(key) ?? [];
      if (responsaveisArr.length === 0 && it.responsavel?.nome) {
        responsaveisArr.push(it.responsavel.nome);
      }
      const envolvidosArr = envMap.get(key) ?? [];
      const partes = partesById.get(String(it.processo?.id ?? it.processo_id ?? ""));
      const idLimpo = rawId.replace("audiencia-det-", "").split("::")[0];
      const procId = String(it.processo?.id ?? it.processo_id ?? "");
      const etiquetasArr = Array.from(
        new Set([
          ...(etiquetasPorEntidade.get(idLimpo) ?? []),
          ...(procId ? etiquetasPorEntidade.get(procId) ?? [] : []),
        ]),
      );
      const fmtDate = (v?: string | null) => {
        const s = (v ?? "").slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
        const [y, m, d] = s.split("-");
        return `${d}/${m}/${y}`;
      };
      const aud = rawId.startsWith("audiencia-det-")
        ? audDetalhes.get(rawId.replace("audiencia-det-", ""))
        : null;
      return {
        Classificação: TIPO_LABELS[it.tipo as string] ?? it.tipo_tarefa ?? it.tipo,
        Título: it.titulo,
        Descrição: it.descricao ?? "",
        Status: it.status,
        "Data prevista": fmtDate(it.data_vencimento ?? it.data_inicio),
        Horário: horario,
        "Hora término": (aud?.hora_fim ?? "").slice(0, 5),
        "Data fatal": fmtDate(it.data_fatal),
        "Data da publicação DJEN": dataPublicacaoDjenExportacao(datasPublicacaoDjen, it),
        "Aviso de datas": it.origem === "tarefa" && limiteDepoisDaFatal(it.data_vencimento, it.data_fatal) ? "Data limite depois da fatal" : "",
        Responsáveis: responsaveisArr.join(", "),
        Envolvidos: envolvidosArr.join(", "),
        Processo: it.processo?.numero ?? "",
        Reclamante: partes?.ativo ?? "",
        Reclamada: partes?.passivo ?? "",
        Cliente: partes?.clienteId ? clienteNomeById.get(String(partes.clienteId)) ?? "" : "",
        "Tipo de audiência": aud?.tipo_audiencia ?? aud?.titulo ?? "",
        Modalidade: aud?.modalidade ?? "",
        "Polo ativo (audiência)": aud ? poloAtivoComSubstituido(aud.polo_ativo || partes?.ativo, partes?.substituido) : "",
        "Cliente (audiência)": aud?.cliente ?? "",
        Terceirizada: aud?.terceirizado ?? "",
        Preposto: aud?.preposto ?? "",
        Testemunhas: aud?.testemunhas ?? "",
        Advogado: aud?.advogado ?? "",
        Função: aud?.funcao ?? "",
        Fórum: aud?.forum ?? "",
        "Sala do fórum": aud?.sala_forum ?? "",
        "Vara / Câmara": aud?.vara_camara ?? "",
        Comarca: aud?.comarca ?? "",
        "Local / endereço": aud?.local_audiencia ?? "",
        Etiquetas: etiquetasArr.join(", "),
        Coordenação:
          coordNomeById.get((it as any).coordenacao_id ?? it.processo?.coordenacao_id ?? "") ?? "",
      };

    });

    // Conferência independente: lê tarefas/prazos direto do banco com os mesmos
    // filtros e aponta o que não entrou na planilha.
    let conferencia: any = undefined;
    let avisoConferencia = "";
    const fConf = {
      inicio, fim, tipos, situacoes: situacoesSel, coordIds, pessoaIds,
      papeis: papeisPessoas, referencia,
      agendadoPorMim, usuarioId: user?.id,
    } as const;
    const fmtD = (s?: string | null) => { const d = s ? s.slice(0, 10) : ""; return d ? d.split("-").reverse().join("/") : ""; };
    const nomesConfAll: Record<string, string> = NOMES_TIPO_CONFERIDO;
    const nomesConf = nomesConfAll;
    if (tiposConferidos(tipos).length > 0) {
      try {
        const doBanco = await buscarItensConferencia(supabase, inChunks as any, fConf as any);
        const idsExp = itensOrdenados.map((it: any) => chaveItemExportado(it)).filter(Boolean) as string[];
        const r0 = compararExportacao(doBanco, idsExp, fConf as any);
        // Prazos cuja data fatal está no período mas a limite não: entram na planilha.
        const incluir = r0.faltantes.filter((t) => t.chave.startsWith("t:") && soFatalNoPeriodo(t, fConf as any));
        const procFalt = Array.from(new Set(r0.faltantes.map((t) => t.processo_id).filter(Boolean) as string[]));
        const procInfo = new Map<string, { numero: string; ativo: string; passivo: string; cliente: string }>();
        if (procFalt.length > 0) {
          const ps = await inChunks((l: string[]) => supabase.from("processos").select("id, numero, polo_ativo, substituido_nome, polo_passivo, cliente_id").in("id", l), procFalt);
          const cIds = Array.from(new Set((ps || []).map((p: any) => p.cliente_id).filter(Boolean)));
          const cs = cIds.length ? await inChunks((l: string[]) => supabase.from("clientes").select("id, nome").in("id", l), cIds as string[]) : [];
          const cNome = new Map<string, string>((cs || []).map((c: any) => [String(c.id), c.nome ?? ""]));
          (ps || []).forEach((p: any) => procInfo.set(String(p.id), { numero: p.numero ?? "", ativo: poloAtivoComSubstituido(p.polo_ativo, p.substituido_nome), passivo: p.polo_passivo ?? "", cliente: cNome.get(String(p.cliente_id)) ?? "" }));
        }
        // Sem filtro de pessoas a conferência não traz os vínculos: busca responsáveis/envolvidos dos incluídos.
        const idsSemVinc = incluir.filter((t) => t.responsaveis.length === 0 && t.envolvidos.length === 0).map((t) => t.chave.replace(/^t:/, ""));
        if (idsSemVinc.length > 0) {
          const [rs, es] = await Promise.all([
            inChunks((l: string[]) => supabase.from("tarefa_responsaveis").select("tarefa_id, usuario_id").in("tarefa_id", l), idsSemVinc),
            inChunks((l: string[]) => supabase.from("tarefa_envolvidos").select("tarefa_id, usuario_id").in("tarefa_id", l), idsSemVinc),
          ]);
          const porItem = new Map(incluir.map((t) => [t.chave, t]));
          (rs || []).forEach((r: any) => r?.usuario_id && porItem.get(`t:${r.tarefa_id}`)?.responsaveis.push(String(r.usuario_id)));
          (es || []).forEach((r: any) => r?.usuario_id && porItem.get(`t:${r.tarefa_id}`)?.envolvidos.push(String(r.usuario_id)));
        }
        // Pessoas de outras coordenações não estão na lista do Painel: busca os nomes.
        const nomeIncl = new Map<string, string>(nomeById);
        const idsSemNomeIncl = Array.from(new Set(incluir.flatMap((t) => [...t.responsaveis, ...t.envolvidos]))).filter((id) => !nomeIncl.has(id));
        if (idsSemNomeIncl.length > 0) {
          const ps = await inChunks((l: string[]) => supabase.from("profiles_basic" as any).select("id, nome").in("id", l), idsSemNomeIncl);
          (ps || []).forEach((p: any) => p?.id && nomeIncl.set(p.id, p.nome));
        }
        const nomeR = (ids: string[]) => ids.map((id) => nomeIncl.get(id) ?? "").filter(Boolean).join(", ");
        const datasPublicacaoIncluir = await buscarDatasPublicacaoDjen(
          incluir.map((t) => ({ id: t.chave.replace(/^t:/, ""), origem: "tarefa" })),
        );
        datasPublicacaoIncluir.forEach((data, id) => datasPublicacaoDjen.set(id, data));
        incluir.forEach((t) => {
          const pi = t.processo_id ? procInfo.get(t.processo_id) : undefined;
          const base: any = Object.fromEntries(Object.keys(rowsFinal[0] ?? {}).map((k) => [k, ""]));
          rowsFinal.push({
            ...base,
            Classificação: nomesConfAll[t.tipo] ?? "",
            Título: t.titulo ?? "", Descrição: t.descricao ?? "", Status: t.status ?? "",
            "Data prevista": fmtD(t.data_vencimento), "Data fatal": fmtD(t.data_fatal),
            "Data da publicação DJEN": dataPublicacaoDjenExportacao(datasPublicacaoDjen, { id: t.chave.replace(/^t:/, ""), origem: "tarefa" }),
            "Aviso de datas": limiteDepoisDaFatal(t.data_vencimento, t.data_fatal) ? "Data limite depois da fatal" : "",
            Responsáveis: nomeR(t.responsaveis), Envolvidos: nomeR(t.envolvidos),
            Processo: pi?.numero ?? "", Reclamante: pi?.ativo ?? "", Reclamada: pi?.passivo ?? "", Cliente: pi?.cliente ?? "",
            Coordenação: coordNomeById.get(t.coordenacao_id ?? "") ?? "",
          });
        });
        const r = compararExportacao(doBanco, [...idsExp, ...incluir.map((t) => t.chave)], fConf as any);
        const profFalt = new Set<string>();
        r.faltantes.forEach((t) => t.responsaveis.forEach((id) => profFalt.add(id)));
        const nomeFalt = new Map<string, string>(nomeById);
        const semNome = Array.from(profFalt).filter((id) => !nomeFalt.has(id));
        if (semNome.length > 0) {
          const ps = await inChunks((l: string[]) => supabase.from("profiles_basic" as any).select("id, nome").in("id", l), semNome);
          (ps || []).forEach((p: any) => p?.id && nomeFalt.set(p.id, p.nome));
        }
        conferencia = {
          filtros: [] as [string, string][],
          totalBanco: r.totalBanco,
          totalExportado: r.totalExportado,
          porTipo: r.porTipo.map((p) => ({ tipo: nomesConf[p.tipo], banco: p.banco, exportado: p.exportado, faltando: p.faltando })),
          tiposCobertos: r.tiposCobertos.map((t) => nomesConf[t]).join(", "),
          observacao: r.faltantes.length > 0
            ? "O motivo de cada item está na coluna Motivo. Quando for filtro do Painel, limpe os filtros da tela e exporte de novo."
            : undefined,
          faltantes: r.faltantes.map((t) => ({
            Título: t.titulo ?? "",
            Processo: (t.processo_id && procInfo.get(t.processo_id)?.numero) || "",
            Cliente: (t.processo_id && procInfo.get(t.processo_id)?.cliente) || "",
            Tipo: nomesConf[t.tipo] ?? "",
            Situação: t.status ?? "",
            "Data (limite/audiência/início)": fmtD(t.data_vencimento),
            "Data fatal": fmtD(t.data_fatal),
            Responsáveis: t.responsaveis.map((id) => nomeFalt.get(id) ?? "").filter(Boolean).join(", "),
            Motivo: motivoFaltante(t, fConf as any),
          })),
        };
        avisoConferencia = r.faltantes.length === 0
          ? `Conferido: ${r.totalExportado} de ${r.totalBanco} ${conferencia.tiposCobertos.toLowerCase()}.`
          : `Faltaram ${r.faltantes.length} de ${r.totalBanco} — veja a aba Conferência.`;
      } catch (e) {
        console.error("Conferência da exportação falhou", e);
        avisoConferencia = "Não foi possível conferir a planilha automaticamente.";
      }
    }

    if (rowsFinal.length === 0) {
      toast.error("Nenhuma atividade encontrada para o período e tipos selecionados.");
      if (conferencia?.totalBanco > 0) toast.warning(`Atenção: o banco tem ${conferencia.totalBanco} item(ns) com esses filtros. Limpe os filtros do Painel e tente de novo.`);
      return;
    }
    const fmtBr = (s: string) => (s ? s.split("-").reverse().join("/") : "");
    const periodoLabel =
      !inicio && !fim ? "Todas as datas" : inicio === fim ? fmtBr(inicio) : `${fmtBr(inicio)} a ${fmtBr(fim)}`;
    const nomesTipo: Record<string, string> = {
      tarefa: "Tarefas", ata: "Atas", defesa: "Defesas", evento: "Eventos", prazo: "Prazos", audiencia: "Audiências", parcelamento: "Parcelamentos",
    };
    const tiposLabel = tipos.length === 0 ? "Todos os tipos" : tipos.map((t) => nomesTipo[t] ?? t).join(", ");
    const tipoSingular: Record<string, string> = {
      tarefa: "Tarefa", ata: "Ata", evento: "Evento", prazo: "Prazo", audiencia: "Audiência", parcelamento: "Parcelamento",
    };
    const linhas = montarLinhasRelatorioAtividades(rowsFinal, (i) => {
      const it = itensOrdenados[i] as any;
      return it ? { Tipo: tipoSingular[classificarItem(it)] ?? "", Subtipo: it.tipo_tarefa ?? "" } : undefined;
    });
    const { gerarRelatorioAtividadesExcel } = await import("@/lib/relatorioAtividadesExcel");
    const stamp = format(new Date(), "yyyy-MM-dd_HHmm");
    await gerarRelatorioAtividadesExcel({
      linhas,
      periodoLabel,
      tiposLabel,
      nomeArquivo: `relatorio_atividades_${stamp}.xlsx`,
      conferencia: conferencia
        ? {
            ...conferencia,
            filtros: [
              ["Período", periodoLabel],
              ["Referência", referencia === "cadastro" ? "Data de cadastro" : "Data limite ou fatal"],
              ["Tipos", tiposLabel],
              ["Situações", situacoesSel.length ? Array.from(new Set(situacoesSel.flatMap((v) => v.split("|")))).join(", ") : "Todas"],
              ["Coordenações", coordIds.length ? coordIds.map((id) => coordNomeById.get(id) ?? coordsFiltroEscritorio.find((c: any) => c.id === id)?.nome ?? id).join(", ") : "Todas"],
              ["Pessoas", pessoaIds.length ? pessoaIds.map((id) => nomeById.get(id) ?? id).join(", ") : "Todas"],
              ["Papel", papeisPessoas.responsavel && !papeisPessoas.envolvido ? "Responsável" : papeisPessoas.envolvido && !papeisPessoas.responsavel ? "Envolvido" : "Responsável ou envolvido"],
              ["Agendadas por mim", agendadoPorMim ? "Somente as que você cadastrou" : "Não"],
            ],
          }
        : undefined,
    });
    toast.success(`${rowsFinal.length} atividade(s) exportada(s).`);
    if (avisoConferencia) {
      if (conferencia && conferencia.faltantes.length === 0) toast.success(avisoConferencia);
      else toast.warning(avisoConferencia, { duration: 12000 });
    }
  };

  // ===== Exportação de AUDIÊNCIAS no formato da planilha de controle =====
  // Colunas: DATA, HORA, NÚMERO PROCESSO, COMARCA, UF, PÓLO ATIVO, CLIENTE,
  // TERCEIRIZADO, TIPO DE AUDIÊNCIA, RESUMO DO OBJETO, PREPOSTO, TESTEMUNHA,
  // ADVOGADO / CORRESPONDENTE, OBS, STATUS FINAL — obedecendo os filtros do painel.
  const [exportandoAud, setExportandoAud] = useState(false);
  const [exportAudSheetOpen, setExportAudSheetOpen] = useState(false);

  // Busca as audiências do período obedecendo os filtros do painel.
  // coordId (opcional) restringe a uma coordenação escolhida no painel lateral.
  // Dia em Brasília: horários UTC à noite não podem virar o dia seguinte.
  const diaBrtAud = (v: any): string => {
    if (!v) return "";
    const s = String(v);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const d = new Date(s);
    return isNaN(d.getTime())
      ? s.slice(0, 10)
      : new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
  };

  const buscarItensAudienciasExport = async (
    inicio: string,
    fim: string,
    coordId?: string,
  ): Promise<any[]> => {
    const dInicio = new Date(inicio + "T00:00:00-03:00");
    const dFim = new Date(fim + "T23:59:59-03:00");
    // A planilha de audiências é da coordenação: mesmo na aba Pessoal, usa o
    // escopo de Escritório (senão faltam audiências em que a pessoa não é envolvida).
    const escopoAud = escopoEscritorio({
      verTodas: isAdmin,
      coordEscolhida: coordId ?? adminCoordFilter,
      coordenacoesUsuario,
      coordLoading: false,
      coordRestritas: isAdminOrCoordinator ? [] : coordRestritas,
      userId: user?.id,
    });
    const baseAud: any = escopoAud
      ? { ...filters, pessoal: false, responsavelIds: undefined, ...escopoAud }
      : filters;
    const filtrosPeriodo = { ...baseAud, dataInicio: dInicio, dataFim: dFim };
    const coletados: any[] = [];
    for (let page = 0; page < 200; page++) {
      const pageItens = await fetchAgendaPage(filtrosPeriodo as any, page, user?.id);
      coletados.push(...pageItens);
      if (proximaPaginaAgenda(pageItens, page + 1) === undefined) break;
    }
    const vistos = new Set<string>();
    return coletados
      .filter((it) => {
        const k = String(it.id);
        if (vistos.has(k)) return false;
        vistos.add(k);
        return true;
      })
      .filter((it) => classificarItem(it) === "audiencia")
      .filter((it) => passaFiltrosPainel(it, true, true))
      .filter((it) => {
        if (!coordId) return true;
        const cid = (it as any).coordenacao_id ?? it.processo?.coordenacao_id ?? null;
        return cid === coordId;
      })
      .filter((it) => {
        const d = diaBrtAud(it.data_vencimento ?? it.data_inicio);
        return !!d && d >= inicio && d <= fim;
      });
  };

  const exportarAudienciasPlanilha = async (inicio: string, fim: string, coordId?: string) => {
    if (exportandoAud) return;
    setExportandoAud(true);
    try {
      const ExcelJS = (await import("exceljs")).default;

      const itensAud = await buscarItensAudienciasExport(inicio, fim, coordId);

      if (itensAud.length === 0) {
        toast.error("Nenhuma audiência encontrada com os filtros atuais.");
        return;
      }

      // Detalhes das audiências detectadas (pauta)
      const audIds = itensAud
        .map((it) => String(it.id))
        .filter((id) => id.startsWith("audiencia-det-"))
        .map((id) => id.replace("audiencia-det-", ""));
      const audDetalhes = new Map<string, any>();
      for (let i = 0; i < audIds.length; i += 200) {
        const { data } = await supabase
          .from("audiencias_detectadas")
          .select(
            "id, created_at, titulo, tipo_audiencia, modalidade, comarca, polo_ativo, cliente, terceirizado, preposto, testemunhas, advogado, hora, resumo_objeto, observacoes, processo_numero, processo_id",
          )
          .in("id", audIds.slice(i, i + 200));
        (data || []).forEach((a: any) => audDetalhes.set(String(a.id), a));
      }

      // UF e comarca dos processos vinculados
      const processoIds = Array.from(
        new Set(
          itensAud.map((it: any) => it.processo?.id ?? it.processo_id).filter(Boolean).map(String),
        ),
      );
      const procInfoById = new Map<string, { uf: string; comarca: string; numero: string; poloAtivo: string; poloPassivo: string; substituido: string | null }>();
      for (let i = 0; i < processoIds.length; i += 200) {
        const { data: procs } = await supabase
          .from("processos")
          .select("id, uf, comarca, numero, polo_ativo, substituido_nome, polo_passivo")
          .in("id", processoIds.slice(i, i + 200));
        (procs || []).forEach((p: any) =>
          procInfoById.set(String(p.id), {
            uf: p.uf ?? "",
            comarca: p.comarca ?? "",
            numero: p.numero ?? "",
            poloAtivo: poloAtivoComSubstituido(p.polo_ativo, p.substituido_nome),
            substituido: p.substituido_nome ?? null,
            poloPassivo: p.polo_passivo ?? "",
          }),
        );
      }

      const fmtData = (v?: string | null) => {
        const s = diaBrtAud(v);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
        const [y, m, d] = s.split("-");
        return `${d}/${m}/${y}`;
      };

      // Repetidas no sistema saem repetidas na planilha: uma linha por cadastro,
      // cada uma com a sua data de cadastro.
      const linhas = ordenarLinhasAudiencia(itensAud
        .map((it: any) => {
          const rawId = String(it.id);
          const aud = rawId.startsWith("audiencia-det-")
            ? audDetalhes.get(rawId.replace("audiencia-det-", ""))
            : null;
          const procId = String(it.processo?.id ?? it.processo_id ?? aud?.processo_id ?? "");
          const proc = procInfoById.get(procId);
          const hora =
            (aud?.hora ?? "").slice(0, 5) ||
            (it.dia_inteiro ? "" : horaBrt(it.data_inicio)) ||
            (it.hora_fatal ?? "").slice(0, 5);
          const tipoAud = tipoComModalidade(aud?.tipo_audiencia, aud?.modalidade);
          return {
            data: fmtData(it.data_vencimento ?? it.data_inicio ?? aud?.data_audiencia),
            hora,
            processo: it.processo?.numero ?? aud?.processo_numero ?? proc?.numero ?? "",
            comarca: aud?.comarca ?? proc?.comarca ?? "",
            uf: proc?.uf ?? "",
            poloAtivo: poloAtivoComSubstituido(aud?.polo_ativo || proc?.poloAtivo, proc?.substituido),
            cliente: aud?.cliente || proc?.poloPassivo || "",
            terceirizado: aud?.terceirizado ?? "",
            tipo: tipoAud || aud?.titulo || it.titulo || "",
            resumo: aud?.resumo_objeto ?? "",
            preposto: aud?.preposto ?? "",
            testemunha: aud?.testemunhas ?? "",
            advogado: aud?.advogado ?? "",
            obs: aud?.observacoes ?? it.descricao ?? "",
            status: (it.status ?? "pendente").toString().toUpperCase(),
            cadastro: (aud?.created_at ?? it.created_at)
              ? new Date(aud?.created_at ?? it.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).replace(",", "")
              : "",
            _ordemData: String(it.data_vencimento ?? it.data_inicio ?? "").slice(0, 10),
            _ordemHora: hora,
          };
        }));

      const wb = new ExcelJS.Workbook();
      wb.creator = "JurisControl";
      const ws = wb.addWorksheet("Audiências", { views: [{ state: "frozen", ySplit: 1 }] });

      const cabecalho = [
        "DATA", "HORA", "NÚMERO PROCESSO", "COMARCA", "UF", "PÓLO ATIVO", "CLIENTE",
        "TERCEIRIZADO", "TIPO DE AUDIÊNCIA", "RESUMO DO OBJETO", "PREPOSTO", "TESTEMUNHA",
        "ADVOGADO / CORRESPONDENTE", "OBS", "STATUS FINAL", "DATA DE CADASTRO",
      ];
      const headerRow = ws.addRow(cabecalho);
      headerRow.height = 22;
      headerRow.eachCell((cell) => {
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E4620" } };
        cell.border = {
          top: { style: "thin", color: { argb: "FF9E9E9E" } },
          left: { style: "thin", color: { argb: "FF9E9E9E" } },
          bottom: { style: "thin", color: { argb: "FF9E9E9E" } },
          right: { style: "thin", color: { argb: "FF9E9E9E" } },
        };
      });

      const bordaFina = {
        top: { style: "thin" as const, color: { argb: "FFBFBFBF" } },
        left: { style: "thin" as const, color: { argb: "FFBFBFBF" } },
        bottom: { style: "thin" as const, color: { argb: "FFBFBFBF" } },
        right: { style: "thin" as const, color: { argb: "FFBFBFBF" } },
      };
      for (const l of linhas) {
        const row = ws.addRow([
          l.data, l.hora, l.processo, l.comarca, l.uf, l.poloAtivo, l.cliente,
          l.terceirizado, l.tipo, l.resumo, l.preposto, l.testemunha, l.advogado, l.obs, l.status, l.cadastro,
        ]);
        row.eachCell({ includeEmpty: true }, (cell, colNum) => {
          cell.font = { name: "Calibri", size: 10, color: { argb: "FF1A202C" } };
          cell.border = bordaFina;
          cell.alignment = {
            horizontal: colNum <= 5 || colNum === 15 ? "center" : "left",
            vertical: "middle",
            wrapText: colNum === 10 || colNum === 14 || colNum === 16,
          };
        });
      }

      const larguras = [11, 7, 26, 16, 6, 28, 12, 13, 26, 40, 18, 16, 22, 24, 14, 22];
      larguras.forEach((w, i) => (ws.getColumn(i + 1).width = w));

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audiencias_${inicio}_a_${fim}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${linhas.length} audiência(s) exportada(s).`);
    } catch (e) {
      console.error("[exportarAudienciasPlanilha] erro:", e);
      toast.error("Erro ao exportar audiências.");
    } finally {
      setExportandoAud(false);
    }
  };

  // ===== Contagens por classificação, usando a MESMA base do calendário =====
  // Aplica todos os filtros do painel EXCETO o de classificação, de modo que
  // ao clicar num card, o calendário mostra exatamente aqueles itens.
  const contagensPorClassificacao = useMemo(() => {
    const counts = { tarefa: 0, ata: 0, evento: 0, prazo: 0, audiencia: 0, parcelamento: 0 };
    const base = itensAgenda.filter((item) => {
      // Os cards totalizadores SEMPRE representam pendências em aberto,
      // independentemente do filtro de status escolhido pelo usuário.
      // Isso evita contabilizar prazos/tarefas já tratados, cumpridos ou cancelados.
      if (isItemEncerrado(item) || isItemTratado(item) || isItemCancelado(item)) return false;
      if (!itemPassaFiltroComentario(item)) return false;
      const statusGroup = painelFiltros.statusGroup ?? "todas";
      if (statusGroup === "concluidas" || statusGroup === "canceladas") {
        // Nesses filtros o calendário mostra encerrados; os cards continuam zerados.
        return false;
      }
      if (
        situacoesPainelEfetivas.length > 0 &&
        !situacoesPainelEfetivas.some((v) => statusCasaSituacao(item.status, v))
      )
        return false;
      if (painelFiltros.agendadoPorMim && (!user?.id || (item as any).criado_por !== user.id)) return false;
      if (painelFiltros.souResponsavel || painelFiltros.estouEnvolvido) {
        const userId = user?.id;
        if (!userId) return false;
        const isResp =
          item.responsavel_id === userId ||
          (item as any).responsaveis_ids?.includes(userId);
        const isEnvolvido = item.participantes?.some((p: any) => p.usuario_id === userId);
        if (painelFiltros.souResponsavel && painelFiltros.estouEnvolvido) {
          if (!isResp && !isEnvolvido) return false;
        } else if (painelFiltros.souResponsavel) {
          if (!isResp) return false;
        } else if (painelFiltros.estouEnvolvido) {
          if (!isEnvolvido) return false;
        }
      }
      if (painelFiltros.responsavelIds.length > 0) {
        const rid = item.responsavel_id;
        const envolvido = item.participantes?.some((p: any) => painelFiltros.responsavelIds.includes(p.usuario_id));
        const isMatch =
          (rid && painelFiltros.responsavelIds.includes(rid)) ||
          (item as any).responsaveis_ids?.some((id: string) => painelFiltros.responsavelIds.includes(id)) ||
          envolvido ||
          !!vinculosPessoas?.has(getItemRawId(String(item.id))) ||
          (!!item.recorrencia_pai_id && !!vinculosPessoas?.has(String(item.recorrencia_pai_id)));
        if (!isMatch) return false;
      }
      if (somenteHoje) {
        let dateStr: string | undefined;
        if (item.origem === "tarefa") {
          dateStr = item.recorrencia_pai_id
            ? item.data_inicio
            : (painelFiltros.dataFatal && !painelFiltros.dataPrevista)
            ? (item.data_fatal ?? item.data_vencimento ?? item.data_inicio)
            : (item.data_vencimento ?? item.data_fatal ?? item.data_inicio);
        } else {
          dateStr = item.data_inicio;
        }
        if ((dateStr ?? "").slice(0, 10) !== hoje_str) return false;
      }
      if (situacaoFilter && situacaoFilter !== "todos") {
        if (!statusCasaSituacao(item.status, situacaoFilter)) return false;
      }
      return true;
    });
    base.forEach((it) => { counts[classificarItem(it)]++; if (isParcelaAgenda(it)) counts.prazo++; });
    return counts;
  }, [itensAgenda, painelFiltros, itemPassaFiltroComentario, user?.id, somenteHoje, hoje_str, situacaoFilter, vinculosPessoas]);

  // Segundo número dos cards: itens exibidos com TODOS os filtros selecionados.
  // Na visão Lista os cards seguem exatamente os itens da lista (o dia escolhido).
  const itensBaseCards: any[] = viewMode === "lista" ? itensListaVisiveis : itensPainelFiltrados;
  const contagensFiltradas = useMemo(() => {
    const c = { tarefa: 0, ata: 0, defesa: contarDefesas(itensBaseCards), evento: 0, prazo: 0, audiencia: 0, parcelamento: 0 };
    itensBaseCards.forEach((it) => { c[classificarItem(it)]++; if (isParcelaAgenda(it)) c.prazo++; });
    return c;
  }, [itensBaseCards]);

  // Cada situação obedece a TODOS os demais filtros. Somente os filtros de
  // situação são ignorados nesta contagem, para permitir trocar de um cartão
  // para outro sem precisar limpar a seleção antes.
  const { contagensPorSituacao, totalTodasSituacoes } = useMemo(() => {
    const base = itensAgenda.filter((item) => passaFiltrosPainel(item, false, false, false, true));
    return {
      contagensPorSituacao: contarItensPorSituacao(base, situacoesOptions),
      totalTodasSituacoes: base.length,
    };
  }, [itensAgenda, passaFiltrosPainel, situacoesOptions]);

  // Mapa de itens por dia (chave: "YYYY-MM-DD")
  // Concluídas aparecem no final de cada dia, pendentes primeiro
  const itensPorDia = useMemo(() => {
    const map = new Map<string, ItemAgendaUnificado[]>();

    const filtered = itensPainelFiltrados;

    filtered.forEach((item) => {
      // Choose date key based on prazo filter
      let dateKey: string;
      if (item.origem === "tarefa") {
        // Cada ocorrência recorrente já recebe sua data efetiva em data_inicio.
        // Usar data_vencimento/data_fatal aqui agrupava todas na data do registro-pai.
        if (item.recorrencia_pai_id) {
          dateKey = item.data_inicio.slice(0, 10);
        } else if (painelFiltros.dataFatal && !painelFiltros.dataPrevista && item.data_fatal) {
          dateKey = item.data_fatal.slice(0, 10);
        } else if (painelFiltros.dataPrevista && item.data_vencimento) {
          dateKey = item.data_vencimento.slice(0, 10);
        } else {
          dateKey = item.data_inicio.slice(0, 10);
        }
      } else {
        dateKey = diaBrt(item.data_inicio);
      }

      // O início e o fim dos eventos são convertidos para o dia em Brasília.
      // Sem isso, 23:59:59 em BRT vira o dia seguinte em UTC e um evento de
      // dia inteiro aparece também no dia seguinte no calendário.
      const ehOcorrenciaRecorrente =
        !!item.recorrencia_pai_id || !!item.recorrente || !!item.recorrencia_tipo || String(item.id).includes("::");
      const keys = item.origem === "evento" && !ehOcorrenciaRecorrente
        ? diasEventoAgenda(item.data_inicio, item.data_fim)
        : [dateKey];

      keys.forEach((k) => {
        if (!map.has(k)) map.set(k, []);
        map.get(k)!.push(item);
      });
    });

    // Ordenar: pendentes/atrasados primeiro, concluídos por último
    map.forEach((itens, key) => {
      map.set(key, [
        ...itens.filter(i => !isItemTratado(i)),
        ...itens.filter(i => isItemTratado(i)),
      ]);
    });
    return map;
  }, [itensPainelFiltrados, painelFiltros]);

  // Sem o filtro Com/Sem, o Calendário consulta só os balões que realmente cabem
  // na grade. Ao abrir o dia, DiaAgendaLateral consulta todos os itens dele.
  const itensVisiveisCalendario = useMemo(() => {
    if (viewMode !== "agenda" || painelFiltros.comentarios !== "todas") return [];
    return selecionarItensVisiveisCalendario(itensPorDia);
  }, [viewMode, painelFiltros.comentarios, itensPorDia]);
  const { data: itensComComentariosVisiveis = MAPA_COMENTARIOS_VAZIO } =
    useItensComComentarios(itensVisiveisCalendario);
  const itensComComentariosCalendario = painelFiltros.comentarios === "todas"
    ? itensComComentariosVisiveis
    : itensComComentariosGeral;

  const handleDayClick = (_dia: Date) => {
    // Apenas para visualização
  };

  // ===== ATIVIDADES (subatividades) DOS ITENS NO CALENDÁRIO =====
  // Cada tarefa/prazo/audiência/evento pode ter atividades com data prevista.
  // Elas aparecem no calendário em branco com letras azuis e são independentes
  // da conclusão do item pai (concluir o item NÃO conclui a atividade).
  const itemPorRawId = useMemo(() => {
    const map = new Map<string, ItemAgendaUnificado>();
    // Lista completa (sem filtros): serve apenas para abrir o item pai ao
    // clicar em uma atividade — inclusive quando o pai está concluído/filtrado.
    itensAgenda.forEach((item) => {
      const raw = String(item.id)
        .replace(/^audiencia-det-/, "")
        .replace(/^prazo-tst-/, "")
        .split("::")[0];
      if (raw) map.set(raw, item);
    });
    return map;
  }, [itensAgenda]);

  // As atividades são buscadas pelo PERÍODO exibido no calendário (e não pelos
  // itens filtrados): elas são independentes do item pai, então continuam
  // visíveis mesmo que a tarefa/prazo esteja concluída, cancelada ou filtrada.
  const rangeAtividadesInicio = useMemo(() => format(dataInicio, "yyyy-MM-dd"), [dataInicio]);
  const rangeAtividadesFim = useMemo(() => format(dataFim, "yyyy-MM-dd"), [dataFim]);

  // Escopo de pessoas das atividades: respeita o filtro de responsáveis da tela
  // (e, na falta dele, o escopo da aba/coordenação). Evita ver atividades de terceiros.
  const atividadesScopeIds = useMemo<string[] | null>(() => {
    if (painelFiltros.responsavelIds.length > 0) return painelFiltros.responsavelIds;
    if ((filters as any).fetchAll) return null;
    const ids = (filters as any).responsavelIds as string[] | undefined;
    if (ids && ids.length > 0) return ids;
    return user?.id ? [user.id] : null;
  }, [painelFiltros.responsavelIds, filters, user?.id]);

  const { data: atividadesCalendario = [] } = useQuery({
    queryKey: ["painel-subatividades-calendario", rangeAtividadesInicio, rangeAtividadesFim, atividadesScopeIds],
    queryFn: async () => {
      let q = (supabase as any)
        .from("subatividades_item")
        .select("id, item_id, tipo_item, titulo, situacao, data_prevista, responsavel_id, observacao, criado_por")
        .gte("data_prevista", rangeAtividadesInicio)
        .lte("data_prevista", rangeAtividadesFim);
      if (atividadesScopeIds && atividadesScopeIds.length > 0) {
        q = q.in("responsavel_id", atividadesScopeIds);
      }
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    },
  });

  const idsPaisAtividades = useMemo(
    () => Array.from(new Set((atividadesCalendario as any[])
      .map((a) => String(a?.item_id ?? ""))
      .filter(Boolean))).sort(),
    [atividadesCalendario],
  );

  // O item-pai pode estar fora do mês exibido. Buscamos sua coordenação em
  // lotes para a subatividade não atravessar o filtro de coordenação da tela.
  const { data: coordenacaoPorItemPai = {} as Record<string, string> } = useQuery({
    queryKey: ["painel-subatividades-coordenacoes", adminCoordFilter, idsPaisAtividades],
    enabled: adminCoordFilter !== "todas" && idsPaisAtividades.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const [tarefas, eventos, audiencias] = await Promise.all([
        inChunks(
          (ids) => supabase.from("tarefas").select("id, coordenacao_id").in("id", ids),
          idsPaisAtividades,
          100,
        ),
        inChunks(
          (ids) => supabase.from("eventos_agenda").select("id, coordenacao_id").in("id", ids),
          idsPaisAtividades,
          100,
        ),
        inChunks(
          (ids) => supabase.from("audiencias_detectadas").select("id, coordenacao_id").in("id", ids),
          idsPaisAtividades,
          100,
        ),
      ]);
      const mapa: Record<string, string> = {};
      for (const row of [...tarefas, ...eventos, ...audiencias]) {
        if (row?.id && row?.coordenacao_id) mapa[String(row.id)] = String(row.coordenacao_id);
      }
      return mapa;
    },
  });

  const atividadesPorDia = useMemo(() => {
    const map = new Map<string, any[]>();
    const tiposSel = painelFiltros.classificacoes as string[];
    (atividadesCalendario as any[]).forEach((a) => {
      const key = String(a.data_prevista).slice(0, 10);
      if (!key) return;
      const rawItemId = getItemRawId(String(a.item_id ?? ""));
      const pai = itemPorRawId.get(rawItemId);
      const coordenacaoPai = pai?.coordenacao_id ?? coordenacaoPorItemPai[rawItemId];
      if (!subatividadeNaCoordenacao(adminCoordFilter, coordenacaoPai)) return;
      // Respeita o filtro de tipo das sub-abas (Prazos, Audiências, Tarefas...):
      // as atividades seguem a classificação do item pai.
      if (tiposSel.length > 0) {
        const tipo = pai ? classificarItem(pai) : String(a.tipo_item ?? "");
        if (!tiposSel.includes(tipo)) return;
      }
      // Busca: a atividade só aparece se ela (ou o item pai) casar com o termo.
      if (buscaProcessoDigits.length >= 4 || buscaTexto) {
        if (!pai) return;
        if (!passaFiltrosPainel(pai)) return;
      }
      // Os filtros de comentários e de cobranças também valem para as atividades
      // exibidas no dia, usando sempre o item pai como referência.
      if (
        painelFiltros.comentarios !== "todas" ||
        painelFiltros.cobrancas !== "todas" ||
        somenteCobrados
      ) {
        if (!pai || !itemPassaFiltroComentario(pai)) return;
      }
      // Filtros de situação (rápido e avançado) valem para a situação da
      // própria atividade — antes as atividades pendentes apareciam mesmo
      // filtrando só Protocolado/Baixado.
      const sitAtiv = normalizeAgendaStatus(a.situacao || "pendente");
      const sitMasc = sitAtiv.replace(/ada$/, "ado").replace(/ida$/, "ido");
      const casa = (v: string) => statusCasaSituacao(sitAtiv, v) || statusCasaSituacao(sitMasc, v);
      if (situacoesPainelEfetivas.length > 0 && !situacoesPainelEfetivas.some(casa)) return;
      if (situacaoFilter && situacaoFilter !== "todos" && !casa(situacaoFilter)) return;
      if (painelFiltros.statusGroup && painelFiltros.statusGroup !== "todas") {
        const cancelada = sitMasc === "cancelado";
        const concluida = !cancelada && sitMasc !== "pendente" && sitMasc !== "em_execucao" && sitMasc !== "atrasado";
        if (painelFiltros.statusGroup === "a_concluir" && (concluida || cancelada)) return;
        if (painelFiltros.statusGroup === "concluidas" && !concluida) return;
        if (painelFiltros.statusGroup === "canceladas" && !cancelada) return;
      }
      if (!map.has(key)) map.set(key, []);
      // A atividade mantém a própria situação; concluir o item pai não a conclui.
      map.get(key)!.push(a);
    });
    return map;
  }, [
    atividadesCalendario,
    painelFiltros.classificacoes,
    painelFiltros.comentarios,
    painelFiltros.cobrancas,
    somenteCobrados,
    itemPorRawId,
    buscaProcessoDigits,
    buscaTexto,
    itemPassaFiltroComentario,
    passaFiltrosPainel,
    situacoesPainelEfetivas,
    painelFiltros.statusGroup,
    situacaoFilter,
    adminCoordFilter,
    coordenacaoPorItemPai,
  ]);



  // Cobranças dos itens-pai das atividades: a atividade mostra o selinho
  // quando a cobrança foi feita na tarefa/prazo a que ela pertence.
  const paisDasAtividades = useMemo(() => {
    const set = new Set<string>();
    (atividadesCalendario as any[]).forEach((a) => {
      const pai = String(a?.item_id ?? "");
      if (pai) set.add(pai);
    });
    return Array.from(set).map((id) => ({ id }));
  }, [atividadesCalendario]);
  const { data: mapaCobrancasAtividades } = useCobrancasItens(paisDasAtividades, escopoCobranca);

  const itensComAtividades = useMemo(() => {
    const set = new Set<string>();
    (atividadesCalendario as any[]).forEach((a) => {
      if (a?.item_id) set.add(getItemRawId(a.item_id));
    });
    return set;
  }, [atividadesCalendario]);

  // Itens materializados por Workflow (indicador verde "W")
  const { data: itensDeWorkflow = new Set<string>() } = useItensDeWorkflow(viewMode === "agenda" ? itensAgenda : undefined);

  const { marcarVisto, temNaoVisto } = useComentariosVistos();

  const handleItemClick = (item: ItemAgendaUnificado) => {
    abrirItemCalendario(item);
  };

  const abrirItemCalendario = (item: ItemAgendaUnificado) => {
    setDiaLateralKey(null);
    setSelectedItemCalendario(item);
  };

  // Abre a tarefa/prazo/audiência/evento PAI de uma atividade clicada.
  // Se o pai não estiver na lista carregada (filtrado/concluído), busca no banco.
  const abrirPaiDaAtividade = async (a: any) => {
    const rawId = String(a?.item_id || "");
    if (!rawId) return;
    const pai = itemPorRawId.get(rawId);
    if (pai) {
      abrirItemCalendario(pai);
      return;
    }
    setDiaLateralKey(null);
    const ok = await abrirItemPorReferencia(rawId, true, true);
    if (!ok) toast.error("Não foi possível abrir a tarefa vinculada a esta atividade.");
  };

  // Todos os modos abrem a ficha ampla, igual ao modo Agenda.
  const handleEditItem = (item: ItemAgendaUnificado) => {
    setDiaLateralKey(null);
    setSelectedItemCalendario(item);
  };

  // Abre o item (tarefa/prazo/evento/audiência) vinculado a um alerta recebido
  const abrirItemPorReferencia = async (referenciaId: string, silencioso = false, fichaAmpla = false): Promise<boolean> => {
    const selecionarItem = setSelectedItemCalendario; void fichaAmpla;
    const local = itensPainelFiltrados.find(
      (i) =>
        i.id === referenciaId ||
        String(i.id).startsWith(`${referenciaId}-`) ||
        String(i.id).endsWith(`-${referenciaId}`)
    );
    if (local) {
      selecionarItem(local);
      return true;
    }

    const { data: tarefa } = await supabase
      .from("tarefas")
      .select(
        "*, processo:processos!tarefas_processo_id_fkey(id,numero,assunto,cliente_id,coordenacao_id), responsavel:profiles!tarefas_responsavel_id_fkey(id,nome)"
      )
      .eq("id", referenciaId)
      .maybeSingle();

    if (tarefa) {
      const t = tarefa as any;
      selecionarItem({
        ...t,
        origem: "tarefa",
        tipo: t.tipo_tarefa || "tarefa",
        data_inicio: t.data_vencimento || t.data_fatal || t.created_at,
        data_fim: t.data_fatal ?? null,
        dia_inteiro: true,
        local: null,
        recorrente: !!t.recorrente,
        concluido_em: t.concluido_em ?? null,
      } as ItemAgendaUnificado);
      return true;
    }

    const { data: evento } = await supabase
      .from("eventos_agenda")
      .select("*, processo:processos(id,numero,assunto,cliente_id,coordenacao_id)")
      .eq("id", referenciaId)
      .maybeSingle();

    if (evento) {
      const e = evento as any;
      selecionarItem({
        ...e,
        origem: "evento",
        tipo: e.tipo || "evento",
        data_inicio: e.data_inicio,
        data_fim: e.data_fim ?? null,
        dia_inteiro: !!e.dia_inteiro,
        recorrente: !!e.recorrente,
        concluido_em: e.concluido_em ?? null,
        status: e.status || "pendente",
      } as ItemAgendaUnificado);
      return true;
    }

    const { data: audiencia } = await supabase
      .from("audiencias_detectadas")
      .select(
        "id, titulo, processo_id, processo_numero, data_audiencia, hora, status, observacoes, local_audiencia, forum, criado_por, coordenacao_id, created_at, updated_at"
      )
      .eq("id", referenciaId)
      .maybeSingle();

    if (audiencia) {
      const a = audiencia as any;
      selecionarItem({
        id: `audiencia-det-${a.id}`,
        titulo: a.titulo || `Audiência ${a.processo_numero ?? ""}`.trim(),
        descricao: a.observacoes ?? null,
        tipo: "audiencia",
        origem: "evento",
        data_inicio: dataInicioAudiencia(a.data_audiencia, a) ?? a.data_audiencia,
        data_fim: null,
        dia_inteiro: !a.hora,
        hora_prevista: a.hora ?? null,
        local: a.local_audiencia || a.forum || null,
        recorrente: false,
        status: a.status === "cumprido" ? "concluido" : a.status || "pendente",
        concluido_em: null,
        created_at: a.created_at,
        updated_at: a.updated_at,
        processo_id: a.processo_id ?? null,
        processo: a.processo_numero ? { id: a.processo_id ?? null, numero: a.processo_numero } : null,
        criado_por: a.criado_por,
        coordenacao_id: a.coordenacao_id ?? null,
      } as unknown as ItemAgendaUnificado);
      return true;
    }

    // Parcelas: abrir o evento-pai (parcelamento)
    const { data: parcela } = await supabase
      .from("parcelas_evento")
      .select("id, evento_id")
      .eq("id", referenciaId)
      .maybeSingle();

    if (parcela?.evento_id) {
      const { data: eventoPai } = await supabase
        .from("eventos_agenda")
        .select("*, processo:processos(id,numero,assunto,cliente_id,coordenacao_id)")
        .eq("id", parcela.evento_id)
        .maybeSingle();
      if (eventoPai) {
        const e = eventoPai as any;
        selecionarItem({
          ...e,
          origem: "evento",
          tipo: e.tipo || "parcelamento",
          data_inicio: e.data_inicio,
          data_fim: e.data_fim ?? null,
          dia_inteiro: !!e.dia_inteiro,
          recorrente: !!e.recorrente,
          concluido_em: e.concluido_em ?? null,
          status: e.status || "pendente",
        } as ItemAgendaUnificado);
        return true;
      }
    }

    if (!silencioso) toast.error("Item vinculado a este alerta não foi encontrado");
    return false;
  };

  // Deep link vindo dos e-mails de alerta:
  // /painel-controle?view=notificacoes&item=<id> abre o detalhe do item.
  useEffect(() => {
    if (handledItemParamRef.current) return;
    const itemId = searchParams.get("item");
    if (!itemId) return;
    if (!user) return; // aguarda a sessão para respeitar RLS
    handledItemParamRef.current = true;
    (async () => {
      let ok = await abrirItemPorReferencia(itemId, true);
      // Retentativa curta: em cargas frias o token/cache pode não estar pronto.
      for (let i = 0; i < 3 && !ok; i++) {
        await new Promise((r) => setTimeout(r, 800));
        ok = await abrirItemPorReferencia(itemId, i === 2);
      }
      const next = new URLSearchParams(searchParams);
      next.delete("item");
      setSearchParams(next, { replace: true });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, user]);

  const handleConcluirItem = async (item: ItemAgendaUnificado) => {
    const isConcluido = isItemTratado(item);
    const nextStatus = isConcluido ? "pendente" : "concluido";
    const concluidoEm = isConcluido ? null : new Date().toISOString();

    queryClient.setQueriesData({ queryKey: [AGENDA_INFINITE_QUERY_KEY] }, (oldData: any) => {
      if (!oldData?.pages) return oldData;
      return {
        ...oldData,
        pages: oldData.pages.map((page: ItemAgendaUnificado[]) =>
          page.map((it) =>
            it.id === item.id
              ? { ...it, status: nextStatus, concluido_em: concluidoEm, is_atrasado: nextStatus === "concluido" ? false : it.is_atrasado }
              : it
          )
        ),
      };
    });

    try {
      await updateItemAgenda.mutateAsync({
        id: item.id,
        origem: item.origem,
        status: nextStatus,
        concluido_em: concluidoEm,
      });
    } catch {
      queryClient.invalidateQueries({ queryKey: [AGENDA_INFINITE_QUERY_KEY] });
    }
  };

  const navMes = (delta: number) => {
    setMesAtual((prev) => (delta > 0 ? addMonths(prev, 1) : subMonths(prev, 1)));
  };

  // ===== CARD SUMÁRIO =====
  const SummaryCard = ({
    label,
    total,
    stats,
    ringClass,
  }: {
    label: string;
    total: number;
    stats: { label: string; value: number; highlight?: boolean }[];
    ringClass: string;
  }) => (
    <div className="flex items-center gap-2 md:gap-4 bg-card border border-border rounded-lg px-2 md:px-5 py-2 md:py-4 flex-shrink-0 md:flex-1 min-w-0">
      <div
        className={cn(
          "w-9 h-9 md:w-14 md:h-14 rounded-full border-2 md:border-4 flex items-center justify-center text-base md:text-2xl font-bold flex-shrink-0",
          ringClass
        )}
      >
        {total}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] md:text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5 md:mb-1">
          {label}
        </p>
        <div className="space-y-0">
          {stats.map((s) => (
            <p
              key={s.label}
              className={cn(
                "text-[10px] md:text-xs leading-tight",
                s.highlight && s.value > 0
                  ? "text-destructive font-medium"
                  : "text-muted-foreground"
              )}
            >
              {s.value} {s.label}
            </p>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <MainLayout
      title="Painel de Controle"
      headerActions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMostrarTotalizadores((v) => !v)}
            title={mostrarTotalizadores ? "Ocultar cards totalizadores" : "Mostrar cards totalizadores"}
          >
            {mostrarTotalizadores ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMostrarFiltros((v) => !v)}
            title={mostrarFiltros ? "Ocultar filtros" : "Mostrar filtros"}
            aria-label={mostrarFiltros ? "Ocultar filtros" : "Mostrar filtros"}
          >
            <SlidersHorizontal className={`w-4 h-4 ${mostrarFiltros ? "" : "opacity-50"}`} />
          </Button>
          {/* Alertas fica sempre visível, mesmo com os filtros ocultos */}
          <Button
            size="sm"
            variant={viewMode === "notificacoes" ? "default" : "destructive"}
            className="gap-1 whitespace-nowrap"
            onClick={() => setViewMode("notificacoes")}
            title="Central de notificações (mantém menu e filtros)"
          >
            <Bell className="w-4 h-4" />
            Alertas{totalNaoLidas > 0 ? ` (${totalNaoLidas})` : ""}
          </Button>
          {/* Remanejar fica sempre visível, mesmo com os filtros ocultos */}
          {podeRemanejar && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="gap-1 whitespace-nowrap"
                onClick={() => setRemanejamentoOpen(true)}
                title="Alterar datas e responsáveis de vários itens"
              >
                <ArrowRightLeft className="w-4 h-4" />
                Remanejar
              </Button>
              <RemanejamentoTarefasSheet open={remanejamentoOpen} onOpenChange={setRemanejamentoOpen} />
            </>
          )}
          <Button variant="outline" size="sm" onClick={() => setRelatorioAudOpen(true)} title="Relatório de audiências por usuário/situação" className="whitespace-nowrap">
            <BarChart3 className="w-4 h-4 mr-1" /> Rel. Audiências
          </Button>
          <Button
            size="sm"
            onClick={() => setExportAudSheetOpen(true)}
            title="Exportar audiências em Excel (planilha de controle), obedecendo os filtros do painel"
            className="whitespace-nowrap bg-green-700 hover:bg-green-800 text-white"
          >
            <Download className="w-4 h-4 mr-1" />
            Exportar Audiências
          </Button>
          {false && isAdmin && (
            <Button asChild variant="outline" size="sm">
              <Link to="/painel-intimacoes">Painel Intimações</Link>
            </Button>
          )}
        </div>
      }
    >
    <div className={`flex flex-col min-w-0 -m-4 md:-m-6 ${viewMode === "lista" ? "md:min-h-[calc(100vh-64px)]" : "md:h-[calc(100vh-64px)]"}`}>
        {/* Header */}
        <div className="px-4 md:px-6 py-3 md:py-4 bg-card border-b border-border flex-shrink-0 space-y-2">
          {relatorioAudOpen && (
            <RelatorioAudienciasDialog
              open={relatorioAudOpen}
              onOpenChange={setRelatorioAudOpen}
              coordenacaoId={adminCoordFilter !== "todas" ? adminCoordFilter : undefined}
              periodoInicio={rangeInicioStr}
              periodoFim={rangeFimStr}
            />
          )}
          <ExportarAudienciasSheet
            open={exportAudSheetOpen}
            onOpenChange={setExportAudSheetOpen}
            periodoInicio={painelFiltros.periodoInicio || rangeInicioStr}
            periodoFim={painelFiltros.periodoFim || rangeFimStr}
            coordenacaoId={adminCoordFilter !== "todas" ? adminCoordFilter : undefined}
            exportando={exportandoAud}
            onContar={async (ini, fim, coord) => (await buscarItensAudienciasExport(ini, fim, coord)).length}
            onExportar={async (ini, fim, coord) => { await exportarAudienciasPlanilha(ini, fim, coord); }}
          />
          {mostrarFiltros && (<>
          <div className="flex items-center gap-2 md:gap-3 flex-wrap">
            <div className="flex gap-1 flex-shrink-0">
              <Button
                size="sm"
                variant={tabMode === "pessoal" ? "default" : "outline"}
                className="h-7 px-2 text-[11px]"
                onClick={() => setTabMode("pessoal")}
              >
                Pessoal
              </Button>
              <Button
                size="sm"
                variant={tabMode === "escritorio" ? "default" : "outline"}
                className="h-7 px-2 text-[11px]"
                onClick={() => setTabMode("escritorio")}
              >
                Escritório
              </Button>
            </div>
            <Select value={situacaoFilter} onValueChange={setSituacaoFilter}>
              <SelectTrigger className="h-7 w-[190px] text-xs" title="Filtrar por situação">
                <SelectValue placeholder="Situação" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos" className="[&>span:last-child]:flex-1">
                  <span className="flex w-full items-center justify-between gap-5">
                    <span>Todos</span>
                    <span className="font-semibold text-muted-foreground">{totalTodasSituacoes}</span>
                  </span>
                </SelectItem>
                {situacoesOptions.map((s) => (
                  <SelectItem key={s.value} value={s.value} className="[&>span:last-child]:flex-1">
                    <span className="flex w-full items-center justify-between gap-5">
                      <span>{s.label}</span>
                      <span className="font-semibold text-muted-foreground">
                        {contagensPorSituacao[s.value] ?? 0}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs"
              onClick={limparFiltrosPainel}
              title="Limpar todos os filtros do painel"
            >
              <FilterX className="w-3.5 h-3.5 mr-1" />
              Limpar filtros
            </Button>
            {/* Filtro de coordenação para admin no modo escritório - desktop inline */}
            {tabMode === "escritorio" && coordsFiltroEscritorio.length > 0 && (
              <div className="block min-w-0 shrink-0">
                <Select value={adminCoordFilter} onValueChange={setAdminCoordFilter}>
                  <SelectTrigger className="h-7 w-auto min-w-[13rem] max-w-none whitespace-nowrap text-xs">
                    <SelectValue placeholder="Coordenação" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas as coordenações</SelectItem>
                    {coordsFiltroEscritorio.map((coord) => (
                      <SelectItem key={coord.id} value={coord.id}>{coord.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="md:ml-auto flex items-center gap-1.5 flex-wrap min-w-0">

              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2 text-xs gap-1"
                onClick={() => setExportOpen(true)}
                title="Exportar atividades por período e tipo"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar Atividade
              </Button>

              <BaixaRapidaDialog
                item={itemBaixaRapida}
                open={!!itemBaixaRapida}
                onOpenChange={(o) => { if (!o) setItemBaixaRapida(null); }}
                onUpdate={() => {
                  queryClient.invalidateQueries({ queryKey: [AGENDA_INFINITE_QUERY_KEY] });
                }}
              />
              <ExportarAtividadesDialog
                open={exportOpen}
                onOpenChange={setExportOpen}
                onExportar={exportarAtividades}
                coordenacoes={coordsFiltroEscritorio}
                situacoes={situacoesOptions}
              />
              {isAdminOrCoordinator && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs gap-1"
                    onClick={() => setPessoasLoteOpen(true)}
                    title="Acrescentar responsáveis/envolvidos em lote"
                  >
                    <UsersRound className="w-3.5 h-3.5" />
                    Pessoas em lote
                  </Button>
                  <PessoasEmLoteDialog open={pessoasLoteOpen} onOpenChange={setPessoasLoteOpen} />
                </>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" className="h-7 px-3 text-xs gap-1">
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem onClick={() => { setSelectedItem(null); setViewMode("agenda"); setNovoItemData(null); setNovoItemTipo("tarefa"); }}>
                    <ClipboardList className="w-4 h-4 mr-2" /> Tarefa
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setSelectedItem(null); setViewMode("agenda"); setNovoItemData(null); setNovoItemTipo("ata"); }}>
                    <FileText className="w-4 h-4 mr-2" /> Ata
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setSelectedItem(null); setViewMode("agenda"); setNovoItemData(null); setNovoItemTipo("evento"); }}>
                    <CalendarPlus className="w-4 h-4 mr-2" /> Evento
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setSelectedItem(null); setViewMode("agenda"); setNovoItemData(null); setNovoItemTipo("prazo"); }}>
                    <Clock className="w-4 h-4 mr-2" /> Prazo
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setSelectedItem(null); setViewMode("agenda"); setNovoItemData(null); setNovoItemTipo("audiencia"); }}>
                    <Gavel className="w-4 h-4 mr-2" /> Audiência
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setSelectedItem(null); setViewMode("agenda"); setNovoItemData(null); setNovoItemTipo("parcelamento"); }}>
                    <Coins className="w-4 h-4 mr-2" /> Parcelamento recorrente
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setWorkflowOpen(true)}>
                    <GitBranch className="w-4 h-4 mr-2" /> Workflow
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          {/* Filtro de coordenação para admin no modo escritório - mobile linha separada */}
          {tabMode === "escritorio" && coordsFiltroEscritorio.length > 0 && (
            <div className="md:hidden">
              <Select value={adminCoordFilter} onValueChange={setAdminCoordFilter}>
                <SelectTrigger className="h-8 w-full text-xs">
                  <SelectValue placeholder="Coordenação" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as coordenações</SelectItem>
                  {coordsFiltroEscritorio.map((coord) => (
                    <SelectItem key={coord.id} value={coord.id}>{coord.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          </>)}
        </div>

        {/* Cards de Resumo — compactos no mobile */}
        <div className={cn("relative flex-shrink-0 px-3 md:px-6 py-2 md:py-3 border-b border-border bg-card transition-opacity", agendaQuery.isPlaceholderData && "opacity-50")}>
          {agendaQuery.isFetching && !isLoading && !agendaQuery.isFetchingNextPage && (
            <span className="absolute right-3 top-0.5 text-[10px] text-muted-foreground animate-pulse">atualizando…</span>
          )}
          {!mostrarTotalizadores ? null : isLoading ? (
            <div className="flex gap-2">
              {[...Array(8)].map((_, i) => (
                <Skeleton key={i} className="h-9 md:h-10 flex-1 rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5 md:gap-2">
              {/* Data Atual */}
              <button
                type="button"
                title="Ver todas as atividades de hoje"
                onClick={() => {
                  setSelectedItem(null);
                  setNovoItemTipo(null);
                  setViewMode("agenda");
                  setDiaLateralKey(format(nowBrt, "yyyy-MM-dd"));
                }}
                className="flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-lg px-2 py-1 transition-opacity hover:opacity-90 cursor-pointer"
              >
                <p className="text-lg md:text-xl font-bold leading-none">
                  {format(nowBrt, "dd")}
                </p>
                <p className="text-[10px] md:text-xs font-semibold opacity-80 truncate">
                  <span className="uppercase tracking-wider">{format(nowBrt, "MMM", { locale: ptBR })}</span>
                  <span className="mx-1 opacity-60">·</span>
                  <span className="capitalize font-normal">{format(nowBrt, "EEEE", { locale: ptBR })}</span>
                </p>
              </button>

              <Card
                onClick={() =>
                  setPainelFiltros((f) => ({
                    ...f,
                    classificacoes: f.classificacoes.includes("tarefa") ? [] : ["tarefa"],
                  }))
                }
                className={cn(
                  "cursor-pointer transition-shadow hover:shadow-md",
                  "bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/50 dark:to-blue-900/30 border-blue-200 dark:border-blue-800",
                  painelFiltros.classificacoes.includes("tarefa") && "ring-2 ring-blue-500",
                )}
              >
                <CardContent className="px-2 py-1 md:px-3 md:py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <p className="text-lg md:text-xl font-bold leading-none text-blue-700 dark:text-blue-300">{totalCard(contagensFiltradas.tarefa, "tarefa")}</p>
                      <p className="text-[11px] md:text-xs font-medium leading-none text-blue-600 dark:text-blue-400 truncate">Tarefas</p>
                    </div>
                    <ClipboardList className="w-4 h-4 md:w-5 md:h-5 text-blue-500/50 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>

              <Card
                onClick={() =>
                  setPainelFiltros((f) => ({
                    ...f,
                    classificacoes: f.classificacoes.includes("ata") ? [] : ["ata"],
                  }))
                }
                className={cn(
                  "cursor-pointer transition-shadow hover:shadow-md",
                  "bg-gradient-to-br from-violet-50 to-violet-100 dark:from-violet-950/50 dark:to-violet-900/30 border-violet-200 dark:border-violet-800",
                  painelFiltros.classificacoes.includes("ata") && "ring-2 ring-violet-500",
                )}
              >
                <CardContent className="px-2 py-1 md:px-3 md:py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <p className="text-lg md:text-xl font-bold leading-none text-violet-700 dark:text-violet-300">{totalCard(contagensFiltradas.ata, "ata")}</p>
                      <p className="text-[11px] md:text-xs font-medium leading-none text-violet-600 dark:text-violet-400 truncate">Atas</p>
                    </div>
                    <FileText className="w-4 h-4 md:w-5 md:h-5 text-violet-500/50 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>

              <Card
                onClick={() => setPainelFiltros(f => ({ ...f, classificacoes: f.classificacoes.includes("defesa") ? [] : ["defesa"] }))}
                className={cn("cursor-pointer transition-shadow hover:shadow-md bg-muted/40", painelFiltros.classificacoes.includes("defesa") && "ring-2 ring-primary")}
              >
                <CardContent className="px-2 py-1 md:px-3 md:py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <p className="text-lg md:text-xl font-bold leading-none">{totalCard(contagensFiltradas.defesa, "defesa")}</p>
                      <p className="text-[11px] md:text-xs font-medium leading-none truncate">Defesas</p>
                    </div>
                    <FileText className="w-4 h-4 md:w-5 md:h-5 text-muted-foreground flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>

              <Card
                onClick={() =>
                  setPainelFiltros((f) => ({
                    ...f,
                    classificacoes: f.classificacoes.includes("evento") ? [] : ["evento"],
                  }))
                }
                className={cn(
                  "cursor-pointer transition-shadow hover:shadow-md",
                  "bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/50 dark:to-green-900/30 border-green-200 dark:border-green-800",
                  painelFiltros.classificacoes.includes("evento") && "ring-2 ring-green-500",
                )}
              >
                <CardContent className="px-2 py-1 md:px-3 md:py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <p className="text-lg md:text-xl font-bold leading-none text-green-700 dark:text-green-300">{totalCard(contagensFiltradas.evento, "evento")}</p>
                      <p className="text-[11px] md:text-xs font-medium leading-none text-green-700 dark:text-green-400 truncate">Eventos</p>
                    </div>
                    <CalendarPlus className="w-4 h-4 md:w-5 md:h-5 text-green-500/50 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>

              <Card
                onClick={() =>
                  setPainelFiltros((f) => ({
                    ...f,
                    classificacoes: f.classificacoes.includes("prazo") ? [] : ["prazo"],
                  }))
                }
                className={cn(
                  "cursor-pointer transition-shadow hover:shadow-md",
                  "bg-gradient-to-br from-red-50 to-red-100 dark:from-red-950/50 dark:to-red-900/30 border-red-200 dark:border-red-800",
                  painelFiltros.classificacoes.includes("prazo") && "ring-2 ring-red-500",
                )}
              >
                <CardContent className="px-2 py-1 md:px-3 md:py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <p className="text-lg md:text-xl font-bold leading-none text-red-700 dark:text-red-300">{totalCard(contagensFiltradas.prazo, "prazo")}</p>
                      <p className="text-[11px] md:text-xs font-medium leading-none text-red-600 dark:text-red-400 truncate">Prazos</p>
                    </div>
                    <Clock className="w-4 h-4 md:w-5 md:h-5 text-red-500/50 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>

              <Card
                onClick={() =>
                  setPainelFiltros((f) => ({
                    ...f,
                    classificacoes: f.classificacoes.includes("audiencia") ? [] : ["audiencia"],
                  }))
                }
                className={cn(
                  "cursor-pointer transition-shadow hover:shadow-md",
                  "bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-950/50 dark:to-yellow-900/30 border-yellow-200 dark:border-yellow-800",
                  painelFiltros.classificacoes.includes("audiencia") && "ring-2 ring-yellow-500",
                )}
              >
                <CardContent className="px-2 py-1 md:px-3 md:py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <p className="text-lg md:text-xl font-bold leading-none text-yellow-700 dark:text-yellow-300">{totalCard(contagensFiltradas.audiencia, "audiencia")}</p>
                      <p className="text-[11px] md:text-xs font-medium leading-none text-yellow-700 dark:text-yellow-400 truncate">Audiências</p>
                    </div>
                    <Gavel className="w-4 h-4 md:w-5 md:h-5 text-yellow-500/50 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>

              <Card
                onClick={() =>
                  setPainelFiltros((f) => ({
                    ...f,
                    classificacoes: f.classificacoes.includes("parcelamento") ? [] : ["parcelamento"],
                  }))
                }
                className={cn(
                  "cursor-pointer transition-shadow hover:shadow-md",
                  "bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950/50 dark:to-emerald-900/30 border-emerald-200 dark:border-emerald-800",
                  painelFiltros.classificacoes.includes("parcelamento") && "ring-2 ring-emerald-500",
                )}
              >
                <CardContent className="px-2 py-1 md:px-3 md:py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <p className="text-lg md:text-xl font-bold leading-none text-emerald-700 dark:text-emerald-300">{totalCard(contagensFiltradas.parcelamento, "parcelamento")}</p>
                      <p className="text-[11px] md:text-xs font-medium leading-none text-emerald-600 dark:text-emerald-400 truncate">Parcelamentos</p>
                    </div>
                    <Coins className="w-4 h-4 md:w-5 md:h-5 text-emerald-500/50 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Barra de visões, tipos e busca */}
        <div className="flex-shrink-0 px-3 md:px-6 py-2 border-b border-border bg-card">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <div className="flex flex-wrap gap-1 mr-1">
                <Button
                  size="sm"
                  variant={viewMode === "agenda" ? "default" : "outline"}
                  className="h-7 px-2 text-[11px]"
                  onClick={() => setViewMode("agenda")}
                  title="Visão em agenda"
                >
                  Agenda
                </Button>
                <Button
                  size="sm"
                  variant={viewMode === "lista" ? "default" : "outline"}
                  className="h-7 px-2 text-[11px]"
                  onClick={() => setViewMode("lista")}
                  title="Visão em lista"
                >
                  Lista
                </Button>
                <Button
                  size="sm"
                  variant={viewMode === "kanban" ? "default" : "outline"}
                  className="h-7 px-2 text-[11px]"
                  onClick={() => setViewMode("kanban")}
                  title="Visão em Kanban (obedece os filtros)"
                >
                  Kanban
                </Button>
                <Button
                  size="sm"
                  variant={viewMode === "atividades" ? "default" : "outline"}
                  className="h-7 px-2 text-[11px]"
                  onClick={() => setViewMode("atividades")}
                  title="Lista de atividades (igual ao Projuris)"
                >
                  Atividades
                </Button>
                <Button
                  size="sm"
                  variant={viewMode === "equipe" ? "default" : "outline"}
                  className="h-7 px-2 text-[11px]"
                  onClick={() => setViewMode("equipe")}
                  title="Painel da Equipe (obedece os filtros)"
                >
                  Equipe
                </Button>
                {podeVerProtocoladosBaixados && (
                  <Button
                    size="sm"
                    variant={modoProtocoladosBaixados ? "default" : "outline"}
                    className="h-7 px-2 text-[11px]"
                    onClick={toggleProtocoladosBaixados}
                    title="Lista de todos os itens nas situações Protocolado ou Baixado"
                  >
                    Protocolados/Baixados
                  </Button>
                )}
                {([

                  { key: "prazo",         label: "Prazos" },
                  { key: "audiencia",     label: "Audiências" },
                  { key: "tarefa",        label: "Tarefas" },
                  { key: "ata",           label: "Atas" },
                  { key: "defesa",        label: "Defesas" },
                  { key: "evento",        label: "Eventos" },
                  { key: "parcelamento",  label: "Parcelamentos" },
                ] as const).map((f) => {
                  const active =
                    painelFiltros.classificacoes.length === 1 &&
                    painelFiltros.classificacoes[0] === f.key;
                  return (
                    <Button
                      key={f.key}
                      size="sm"
                      variant={active ? "default" : "outline"}
                      className="h-7 px-2 text-[11px]"
                      onClick={() =>
                        setPainelFiltros((s) => ({
                          ...s,
                          classificacoes: active ? [] : [f.key],
                        }))
                      }
                      title={`Somente ${f.label}`}
                    >
                      {f.label}
                    </Button>
                  );
                })}
                <Button
                  size="sm"
                  variant={painelFiltros.classificacoes.length === 0 ? "default" : "outline"}
                  className="h-7 px-2 text-[11px]"
                  onClick={() =>
                    setPainelFiltros((s) => ({ ...s, classificacoes: [] }))
                  }
                  title="Todos os tipos"
                >
                  Tudo
                </Button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={buscaProcesso}
                  onChange={(e) => setBuscaProcesso(e.target.value)}
                  placeholder="Buscar processo ou palavra..."
                  title="Digite o número do processo para ver apenas as tarefas e atividades dele"
                  className="h-7 w-[290px] min-w-[220px] pl-7 pr-7 text-xs font-mono"
                />
                {buscaProcesso && (
                  <button
                    type="button"
                    onClick={() => setBuscaProcesso("")}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    title="Limpar busca"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <Button
                variant={somenteCobrados ? "default" : "outline"}
                size="sm"
                className="h-8 gap-1.5 text-xs"
                title="Clique para ver somente os itens cobrados: primeiro os seus, depois os da equipe, e de novo para ver todos"
                onClick={() => {
                  // Ciclo: todos → somente minhas cobranças → somente cobranças da equipe → todos
                  if (!somenteCobrados) {
                    setSomenteCobrados(true);
                    setEscopoCobranca("minhas");
                    setEscopoCobrancaPreferido("minhas");
                  } else if (escopoCobranca === "minhas") {
                    setEscopoCobranca("equipe");
                    setEscopoCobrancaPreferido("equipe");
                  } else {
                    setSomenteCobrados(false);
                  }
                }}
              >
                <CobrancaBadge hoje />
                {!somenteCobrados
                  ? "Cobranças"
                  : escopoCobranca === "minhas"
                    ? "Somente minhas cobranças"
                    : "Somente cobranças da equipe"}
              </Button>
              <PainelFiltros
                filtros={painelFiltros}
                onChange={setPainelFiltros}
                atividadesOpcoes={atividadesOpcoes}
                coordenacaoId={coordenacaoSituacoesPainel}
              />

          </div>
        </div>

        {/* Corpo principal: calendário + painel detalhe OU lista de atividades */}
        {viewMode === "lista" ? (
          <div className="flex flex-col">
            {modoProtocoladosBaixados && (
              <div className="mx-4 mt-3 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="flex items-center gap-1.5 mr-1">
                    <span className="text-xs font-semibold text-foreground">Protocolados/Baixados</span>
                    <Badge variant="secondary">{itensListaEquipe.length} itens</Badge>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground">Data inicial</p>
                    <Input
                      type="date"
                      value={painelFiltros.periodoInicio}
                      onChange={(e) =>
                        setPainelFiltros((s) => ({ ...s, periodoInicio: e.target.value }))
                      }
                      className="h-8 w-[150px] text-xs px-2"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground">Data final</p>
                    <Input
                      type="date"
                      value={painelFiltros.periodoFim}
                      onChange={(e) =>
                        setPainelFiltros((s) => ({ ...s, periodoFim: e.target.value }))
                      }
                      className="h-8 w-[150px] text-xs px-2"
                    />
                  </div>
                  <div className="min-w-[240px] flex-1">
                    <p className="text-[10px] text-muted-foreground">Responsáveis</p>
                    <PeoplePicker
                      selectedIds={painelFiltros.responsavelIds}
                      onChange={(ids) => setPainelFiltros((s) => ({ ...s, responsavelIds: ids }))}
                      placeholder="Filtrar por responsável"
                      emptyLabel="Todos os responsáveis"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2"
                    onClick={() =>
                      setPainelFiltros((s) => ({
                        ...s,
                        periodoInicio: "",
                        periodoFim: "",
                        responsavelIds: [],
                      }))
                    }
                  >
                    <X className="w-3 h-3 mr-1" /> Limpar
                  </Button>
                </div>
              </div>
            )}
            {drill && (
              <div className="mx-4 mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs">
                <span className="font-semibold text-foreground">Ranking:</span>
                <Badge variant="secondary">{RANKING_METRICA_LABELS[drill.metrica]}</Badge>
                {drillNomeResp && <span className="text-muted-foreground">{drillNomeResp}</span>}
                {(drill.de || drill.ate) && (
                  <span className="text-muted-foreground">
                    {drill.de} — {drill.ate}
                  </span>
                )}
                <span className="text-muted-foreground">({itensListaEquipe.length} itens)</span>
                <Button variant="ghost" size="sm" className="h-6 px-2 ml-auto" onClick={limparDrill}>
                  <X className="w-3 h-3 mr-1" /> Limpar
                </Button>
              </div>
            )}
            {drill?.metrica === "perdidos" && (
              <div className="mx-4 mt-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs space-y-2">
                <p className="text-muted-foreground">
                  Regra: conta como <strong>prazo perdido</strong> apenas o item cujo prazo (data fatal, vencimento ou
                  prevista) venceu e continua <strong>em aberto</strong>. Itens enviados para <strong>revisão</strong>,
                  protocolados, baixados, concluídos ou cancelados já foram tratados e não contam; itens concluídos
                  após o prazo entram em "Atraso", e itens vindos de importações não são contabilizados.
                </p>
                {itensListaEquipe.length === 0 ? (
                  <p className="font-medium text-emerald-700 dark:text-emerald-300">
                    Nenhum prazo perdido no período — nada a justificar.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {itensListaEquipe.map((item: any) => (
                      <li key={`${item.origem}:${item.id}`} className="border-t border-border/50 pt-1">
                        <span className="font-medium text-foreground">{item.titulo}</span>
                        <span className="block text-muted-foreground">
                          {justificativaPrazoPerdido(item, hoje_str)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {!modoProtocoladosBaixados && (
            <div className="mx-4 mt-3 rounded-lg border bg-card px-3 py-2 space-y-2">
              {listaPorDia && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => navDiaLista(-1)} aria-label="Dia anterior">
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Input type="date" value={diaListaEfetivo} onChange={(e) => { if (e.target.value) { setDiaLista(e.target.value); const d = new Date(`${e.target.value}T12:00:00`); if (d.getMonth() !== mesAtual.getMonth() || d.getFullYear() !== mesAtual.getFullYear()) setMesAtual(d); } }} className="h-7 w-[150px] text-xs px-2" />
                  <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => navDiaLista(1)} aria-label="Próximo dia">
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                  {diaListaEfetivo !== hoje_str && (
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setDiaLista("")}>Hoje</Button>
                  )}
                  <Select value={refDiaLista} onValueChange={(v) => setRefDiaLista(v as ReferenciaDiaLista)}>
                    <SelectTrigger className="h-7 w-[190px] text-xs px-2" aria-label="Mostrar por">
                      <span className="text-muted-foreground mr-1">Mostrar por:</span>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(ROTULO_REFERENCIA_DIA) as ReferenciaDiaLista[]).map((r) => (
                        <SelectItem key={r} value={r} className="text-xs">{ROTULO_REFERENCIA_DIA[r]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {([
                    ["Cadastradas por mim", listaSoMinhas, setListaSoMinhas, "Só o que você mesmo cadastrou, mesmo sem ser responsável"],
                    ["Sem processo", listaSemProcesso, setListaSemProcesso, "Só atividades sem processo vinculado"],
                  ] as const).map(([rotulo, ativo, alterar, dica]) => (
                    <button
                      key={rotulo}
                      type="button"
                      title={dica}
                      aria-pressed={ativo}
                      onClick={() => alterar(!ativo)}
                      className={cn(
                        "h-7 px-2.5 rounded-full text-xs font-medium transition-colors border",
                        ativo
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {rotulo}
                    </button>
                  ))}
                  <div className="ml-auto flex items-center gap-2 min-w-0 flex-wrap">
                    <EtiquetaFilter
                      modulo="itens"
                      coordenacaoId={listaForcedCoordenacaoId && listaForcedCoordenacaoId !== "all" ? listaForcedCoordenacaoId : undefined}
                      estrito
                      value={listaEtiquetas}
                      onChange={setListaEtiquetas}
                    />
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {listaRefCarregando
                        ? "Buscando…"
                        : `${itensListaVisiveis.length} ${refDiaLista === "limite" ? "itens no dia" : refDiaLista === "todas" ? "itens com data limite, fatal, data-base ou cadastro neste dia" : `itens com ${ROTULO_REFERENCIA_DIA[refDiaLista].toLowerCase()} neste dia`}`}
                    </span>
                  </div>
                </div>
              )}
              {listaRefAtiva && listaRefQuery.isError && (
                <p className="text-xs text-destructive">Não foi possível buscar as atividades deste dia. Tente novamente.</p>
              )}
              {listaRefAtiva && listaRefQuery.data?.parcial && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  Há atividades demais para este dia: a lista pode estar incompleta. Marque "Cadastradas por mim" ou escolha uma coordenação para reduzir.
                </p>
              )}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-[11px] font-semibold text-muted-foreground">Atividades na agenda</p>
                  {!listaPorDia && (
                    <EtiquetaFilter
                      modulo="itens"
                      coordenacaoId={listaForcedCoordenacaoId && listaForcedCoordenacaoId !== "all" ? listaForcedCoordenacaoId : undefined}
                      estrito
                      value={listaEtiquetas}
                      onChange={setListaEtiquetas}
                    />
                  )}
                </div>
                <AtividadesDaAgendaChips
                  compacto
                  opcoes={atividadesOpcoes}
                  carregando={listaRefCarregando}
                  selecionadas={painelFiltros.atividadesSelecionadas ?? []}
                  onChange={(v) => setPainelFiltros((s) => ({ ...s, atividadesSelecionadas: v }))}
                />
              </div>
            </div>
            )}
            <div>
            <ListaAtividadesView
              embedded
              onItemClick={handleItemClick}
              onRequestNovo={() => { setSelectedItem(null); setViewMode("agenda"); setNovoItemData(null); setNovoItemTipo("tarefa"); }}
              externalItems={comDataPublicacao(itensListaVisiveis)}
              externalLoading={cargaLista.esqueleto}
              externalCompletando={cargaLista.completando}
              forcedCoordenacaoId={listaForcedCoordenacaoId}
              forcedResponsavelId={tabMode === "pessoal" ? (user?.id ?? undefined) : undefined}
              etiquetasValue={listaEtiquetas}
              onEtiquetasChange={setListaEtiquetas}
              ocultarFiltroEtiquetas={!modoProtocoladosBaixados}
              processosAcompanhados={processosAcompanhados}
              dataApoio={listaPorDia && (refDiaLista === "base" || refDiaLista === "cadastro") ? refDiaLista : undefined}
            />
            </div>
          </div>
        ) : viewMode === "prazos" ? (
          <div className="flex-1 min-h-0 overflow-auto p-4 md:p-6">
            <TstPrazos embedded />
          </div>
        ) : viewMode === "kanban" ? (
          <div className="flex-1 min-h-0 overflow-auto p-4 md:p-6">
            <KanbanItensAgenda
              itens={comDataPublicacao(itensPainelFiltrados)}
              escopoPaginacao={JSON.stringify([user?.id, tabMode, adminCoordFilter, mesAtual.getFullYear(), mesAtual.getMonth(), situacaoFilter, painelFiltros, buscaProcesso, somenteHoje, somenteCobrados, escopoCobranca])}
              onItemClick={handleItemClick}
              processosAcompanhados={processosAcompanhados}
            />
          </div>
        ) : viewMode === "atividades" ? (
          <div className="flex-1 min-h-0 overflow-auto p-4 md:p-6">
            <ListaAtividadesProjuris
              itens={comDataPublicacao(itensPainelFiltrados)}
              onItemClick={handleItemClick}
              processosAcompanhados={processosAcompanhados}
            />
          </div>
        ) : viewMode === "equipe" ? (
            <div className="flex-1 min-h-0 overflow-auto p-4 md:p-6">
              <EquipeItensAgenda
                itens={comDataPublicacao(itensListaEquipe)}
                onItemClick={handleItemClick}
                selectedMembro={equipeMembro}
                onSelectedMembroChange={setEquipeMembro}
                search={equipeSearch}
                onSearchChange={setEquipeSearch}
                pagina={equipePagina}
                onPaginaChange={setEquipePagina}
                statusFilter={equipeStatus}
                onStatusFilterChange={setEquipeStatus}
                processosAcompanhados={processosAcompanhados}
              />
            </div>
        ) : viewMode === "audiencias" ? (
          <div className="flex-1 min-h-0 overflow-auto p-4 md:p-6">
            <PainelAudiencias embedded statusFilter={situacaoFilter} onStatusFilterChange={setSituacaoFilter} />
          </div>
        ) : viewMode === "notificacoes" ? (
          <div className="flex-1 min-h-0 overflow-auto p-4 md:p-6">
            <MinhasMensagensRecebidas
              coordenacaoId={adminCoordFilter}
              todosDestinatarios={tabMode === "escritorio" && isAdminOrCoordinator}
              onAbrirItem={abrirItemPorReferencia}
              periodoInicio={
                somenteHoje
                  ? new Date(new Date().setHours(0, 0, 0, 0))
                  : painelFiltros.periodoInicio
                    ? new Date(`${painelFiltros.periodoInicio}T00:00:00`)
                    : undefined
              }
              periodoFim={
                somenteHoje
                  ? new Date(new Date().setHours(0, 0, 0, 0))
                  : painelFiltros.periodoFim
                    ? new Date(`${painelFiltros.periodoFim}T00:00:00`)
                    : undefined
              }
            />
          </div>
        ) : (
        <div className="flex flex-1 min-h-0 overflow-hidden relative">

          {/* Calendário Mensal */}
          <div
            className={cn(
              "flex-col border-r border-border bg-card flex-1 min-w-0 lg:flex",
              "flex"
            )}
          >
            {/* Cabeçalho calendário */}
            <div className="flex items-center gap-2 px-3 md:px-4 py-2 md:py-3 border-b border-border flex-shrink-0">
              <h2 className="text-sm md:text-base font-bold text-foreground flex-1">Agenda</h2>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label="Mês anterior" onClick={() => navMes(-1)}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs font-semibold"
                  onClick={() => setMesAtual(new Date())}
                >
                  Hoje
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label="Próximo mês" onClick={() => navMes(1)}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
              <span className="text-xs md:text-sm font-semibold text-foreground capitalize min-w-[100px] md:min-w-[140px] text-center">
                {format(mesAtual, "MMM 'de' yyyy", { locale: ptBR })}
              </span>
            </div>

            {/* Aviso: pesquisa com ocorrências fora do mês exibido */}
            {buscaForaDoMesCount > 0 && (
              <div className="flex items-center gap-2 px-3 md:px-4 py-2 border-b border-border bg-accent/60 text-xs md:text-sm flex-shrink-0">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span className="flex-1 text-foreground">
                  Esta pesquisa encontrou <strong>{buscaForaDoMesCount}</strong>{" "}
                  {buscaForaDoMesCount === 1 ? "ocorrência fora" : "ocorrências fora"} deste mês.
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setViewMode("lista")}
                >
                  Ver no modo Lista
                </Button>
              </div>
            )}

            {/* Grade do calendário */}
            <div className="flex-1 overflow-auto">
              {/* Dias da semana */}
              <div className="grid grid-cols-7 border-b border-border">
                {diasDaSemana.map((d) => (
                  <div
                    key={d}
                    className="text-center py-1.5 md:py-2 text-[10px] md:text-xs font-semibold text-muted-foreground uppercase tracking-wider border-r border-border last:border-r-0"
                  >
                    {d}
                  </div>
                ))}
              </div>

              {/* Semanas */}
              {Array.from({ length: Math.ceil(diasDoCalendario.length / 7) }).map(
                (_, semanaIdx) => (
                  <div
                    key={semanaIdx}
                    className="grid grid-cols-7 border-b border-border last:border-b-0"
                    style={{ minHeight: "60px" }}
                  >
                    {diasDoCalendario
                      .slice(semanaIdx * 7, semanaIdx * 7 + 7)
                      .map((dia, i) => {
                        const key = format(dia, "yyyy-MM-dd");
                        const itens = itensPorDia.get(key) || [];
                        const atividadesDia = atividadesPorDia.get(key) || [];
                        const ehHoje = isToday(dia);
                        const ehMesAtual = isSameMonth(dia, mesAtual);
                        const MAX_VISIBLE = MAX_ITENS_VISIVEIS_DIA;
                        const visiveis = itens.slice(0, MAX_VISIBLE);
                        const extras = itens.length - MAX_VISIBLE;

                        return (
                          <div
                            key={i}
                            className={cn(
                              "border-r border-border last:border-r-0 p-0.5 md:p-1 transition-colors cursor-pointer hover:bg-muted/30",
                              !ehMesAtual && "bg-muted/10",
                              ehHoje && "bg-primary/5"
                            )}
                             onClick={() => {
                               setSelectedItem(null);
                               setNovoItemTipo(null);
                               setDiaLateralKey(key);
                             }}
                             title="Clique para ver todas as atividades do dia"
                          >
                            {/* Número do dia */}
                            <div className="flex justify-start mb-0.5 md:mb-1">
                              <span
                                className={cn(
                                  "text-[10px] md:text-xs font-medium w-4 h-4 md:w-5 md:h-5 flex items-center justify-center rounded-full",
                                  ehHoje
                                    ? "bg-primary text-primary-foreground font-bold"
                                    : ehMesAtual
                                    ? "text-foreground"
                                    : "text-muted-foreground/40"
                                )}
                              >
                                {format(dia, "d")}
                              </span>
                            </div>

                            {/* Itens do dia */}
                            <div className="space-y-0.5">
                              {visiveis.map((item) => {
                                const isConcluido = isItemTratado(item);
                                const isCancelado = isItemCancelado(item);
                                const temAtividade = itensComAtividades.has(getItemRawId(item.id));
                                const veioDeWorkflow = itensDeWorkflow.has(getItemRawId(item.id));
                                const veioDePublicacao = !!itensDePublicacao?.has(getItemRawId(item.id));
                                const temComentario = temComentarioItem(itensComComentariosCalendario, item);
                                const infoCobranca = infoCobrancaItem(mapaCobrancas, item);

                                return (
                                <div
                                  key={item.id}
                                  className={cn(
                                    "text-[9px] md:text-[10px] leading-tight px-0.5 md:px-1 py-0.5 rounded truncate cursor-pointer font-medium flex items-center gap-0.5",
                                    isCancelado
                                      ? "bg-muted border border-foreground/60 text-foreground"
                                      : isItemConcluidoComSucesso(item)
                                      ? "bg-emerald-700/20 border border-emerald-700 text-emerald-800 dark:text-emerald-300"
                                      : TIPO_CORES[corKeyItem(item)] || "bg-muted border border-border text-muted-foreground"
                                  )}
                                  style={(() => {
                                    const cor = modeloPorTarefa?.get(getItemRawId(item.id))?.cor;
                                    return cor && !isCancelado ? { borderLeft: `6px solid ${cor}` } : undefined;
                                  })()}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    abrirItemCalendario(item);
                                  }}
                                  title={(() => {
                                    const nomeModelo = modeloPorTarefa?.get(getItemRawId(item.id))?.nome;
                                    return nomeModelo ? `${item.titulo} — Tipo: ${nomeModelo}` : item.titulo;
                                  })()}
                                >
                                  {isConcluido ? (
                                    <TratadoCheck tratado size={10} className="text-green-600 dark:text-green-400" />
                                  ) : (
                                    <FileText className="w-2 h-2 md:w-2.5 md:h-2.5 flex-shrink-0 opacity-90" />
                                  )}
                                  <span className={cn(
                                    "truncate flex-1 min-w-0",
                                    (isItemRiscado(item) || isCancelado) && "line-through",
                                    isItemConcluidoComSucesso(item) && "!text-emerald-800 dark:!text-emerald-300"
                                  )}>
                                    {item.titulo || TIPO_LABELS[corKeyItem(item)]}
                                  </span>
                                  {/* Selos sempre encostados à direita da célula */}
                                  <span className="ml-auto flex items-center gap-0.5 shrink-0">
                                  {(item.anexos_count ?? 0) > 0 && (
                                    <AnexoBadge className="w-3 h-3 md:w-3.5 md:h-3.5" />
                                  )}
                                  {temAtividade && (
                                    <AtividadeBadge className="w-3 h-3 md:w-3.5 md:h-3.5 text-[8px]" />
                                  )}
                                  {veioDeWorkflow && (
                                    <WorkflowBadge className="w-3 h-3 md:w-3.5 md:h-3.5 text-[8px]" />
                                  )}
                                  {veioDePublicacao && (
                                    <PublicacaoBadge className="w-3 h-3 md:w-3.5 md:h-3.5 text-[8px]" />
                                  )}
                                  {itemEmAcompanhamentoEspecial(item, processosAcompanhados) && (
                                    <AcompanhamentoEspecialBadge className="w-3 h-3 md:w-3.5 md:h-3.5 text-[8px]" />
                                  )}
                                  {temComentario && (
                                    <ComentarioBadge className="w-3 h-3 md:w-3.5 md:h-3.5 text-[8px]" autoria={autoriaComentarioItem(itensComComentariosCalendario, item)} />
                                  )}
                                  {infoCobranca && (
                                    <CobrancaBadge
                                      simbolo={infoCobranca.simbolo}
                                      hoje={infoCobranca.hoje}
                                      title={tituloCobranca(infoCobranca)}
                                      className="w-3 h-3 md:w-3.5 md:h-3.5 text-[8px]"
                                    />
                                  )}
                                  </span>

                                </div>
                              )})}
                              {atividadesDia.map((a: any) => {
                                const infoCobrancaAtiv =
                                  infoCobrancaItem(mapaCobrancasAtividades, { id: String(a.item_id ?? "") }) ||
                                  infoCobrancaItem(mapaCobrancas, { id: String(a.item_id ?? "") });
                                // Risco somente quando a atividade está cancelada;
                                // concluída recebe o V verde, sem risco.
                                const situacaoAtiv = (a.situacao ?? "")
                                  .normalize("NFD")
                                  .replace(/[\u0300-\u036f]/g, "")
                                  .trim()
                                  .toLowerCase();
                                const ativCancelada = situacaoAtiv === "cancelada" || situacaoAtiv === "cancelado";
                                const ativConcluida = atividadeConcluida(a.situacao);
                                return (
                                <div
                                  key={`ativ-${a.id}`}
                                  className={cn(
                                    "text-[9px] md:text-[10px] leading-tight px-0.5 md:px-1 py-0.5 rounded truncate cursor-pointer font-medium flex items-center gap-0.5",
                                    "bg-background border border-blue-500/60 text-blue-600 dark:text-blue-400",
                                    ativCancelada && "line-through opacity-70",
                                    !ativCancelada && (ativConcluida || ["baixado", "baixada", "protocolado", "protocolada"].includes(situacaoAtiv)) && "line-through",
                                    !ativCancelada && ativConcluida && "!bg-emerald-700/20 !border-emerald-700 !text-emerald-800 dark:!text-emerald-300",
                                  )}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void abrirPaiDaAtividade(a);
                                  }}
                                  title={`Atividade: ${a.titulo} — ${labelSituacaoAtividade(a.situacao)}`}
                                >
                                  {ativConcluida ? (
                                    <TratadoCheck tratado size={10} className="text-green-600 dark:text-green-400" />
                                  ) : (
                                    <ListChecks className="w-2 h-2 md:w-2.5 md:h-2.5 flex-shrink-0" />
                                  )}
                                  <span className="truncate flex-1 min-w-0">{a.titulo}</span>
                                  <span className="ml-auto flex items-center gap-0.5 shrink-0">
                                  {infoCobrancaAtiv && (
                                    <CobrancaBadge
                                      simbolo={infoCobrancaAtiv.simbolo}
                                      hoje={infoCobrancaAtiv.hoje}
                                      title={tituloCobranca(infoCobrancaAtiv)}
                                      className="w-3 h-3 md:w-3.5 md:h-3.5 text-[8px]"
                                    />
                                  )}
                                  </span>
                                </div>
                              );})}
                              {extras > 0 && (
                                <button
                                  className="text-[9px] md:text-[10px] text-primary font-semibold px-0.5 md:px-1 hover:underline cursor-pointer w-full text-left"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedItem(null);
                                    setNovoItemTipo(null);
                                    setDiaLateralKey(key);
                                  }}
                                >
                                  +{extras} mais
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )
              )}
            </div>
          </div>

          <Sheet open={!selectedItem && !novoItemTipo && !!diaLateralKey} onOpenChange={(o) => { if (!o) setDiaLateralKey(null); }}>
            <SheetContent side="right" className="w-full sm:max-w-[720px] p-0 flex flex-col gap-0 [&>button.absolute]:hidden">
              <SheetTitle className="sr-only">Atividades do dia</SheetTitle>
              {diaLateralKey && <DiaAgendaLateral
                dia={new Date(`${diaLateralKey}T12:00:00`)}
                itens={itensPorDia.get(diaLateralKey) || []}
                userId={user?.id}
                atividades={atividadesPorDia.get(diaLateralKey) || []}
                onSelectItem={abrirItemCalendario}
                onSelectAtividade={(a) => {
                  void abrirPaiDaAtividade(a);
                }}
                onBaixarItem={(it) => setItemBaixaRapida(it)}
                modeloPorTarefa={modeloPorTarefa}
                processosAcompanhados={processosAcompanhados}
                onCriarNesteDia={(tipo) => {
                  setSelectedItem(null);
                  setNovoItemData(diaLateralKey);
                  setNovoItemTipo(tipo);
                  setDiaLateralKey(null);
                }}
                onClose={() => setDiaLateralKey(null)}
              />}
            </SheetContent>
          </Sheet>

        </div>
        )}
      </div>

      {/* Ficha ampla dos itens abertos pelo calendário ou pela lista do dia */}
      <ItemCalendarioResponsabilidade
        item={selectedItemCalendario}
        onClose={() => setSelectedItemCalendario(null)}
        onUpdate={async () => {
          await queryClient.invalidateQueries({ queryKey: [AGENDA_INFINITE_QUERY_KEY] });
        }}
        onItemChange={(itemAtualizado) => {
          setSelectedItemCalendario((atual) => atual?.id === itemAtualizado.id ? itemAtualizado : atual);
        }}
      />

      {/* Painel sobreposto: edição do item selecionado */}
      <ItemDrawer
        open={!!selectedItem}
        onOpenChange={(o) => { if (!o) setSelectedItem(null); }}
        titulo={selectedItem?.titulo || "Detalhe do item"}
        processoId={selectedItem?.processo?.id ?? selectedItem?.processo_id ?? null}
        processoNumero={selectedItem?.processo?.numero ?? null}
        partes={partesItemSelecionado}
        corHeader={selectedItem ? corHeaderItem(selectedItem) : undefined}
      >
        {selectedItem && (
          <EdicaoItemPanel
            key={selectedItem.id}
            item={selectedItem}
            hideHeader
            onClose={() => setSelectedItem(null)}
            onUpdate={() => {
              queryClient.invalidateQueries({ queryKey: [AGENDA_INFINITE_QUERY_KEY] });
            }}
          />
        )}
      </ItemDrawer>

      {/* Painel sobreposto: iniciar workflow */}
      <ItemDrawer
        open={workflowOpen}
        onOpenChange={setWorkflowOpen}
        titulo="Iniciar Workflow"
        subtitulo={null}
      >
        {workflowOpen && (
          <IniciarWorkflowDialog
            inline
            onDone={async () => {
              await queryClient.invalidateQueries({ queryKey: [AGENDA_INFINITE_QUERY_KEY] });
              setWorkflowOpen(false);
            }}
          />
        )}
      </ItemDrawer>

      {/* Painel sobreposto: novo item */}
      <ItemDrawer
        open={!selectedItem && !!novoItemTipo}
        onOpenChange={(o) => { if (!o) { setNovoItemTipo(null); setNovoItemData(null); } }}
        titulo={
          novoItemTipo === "evento" ? "Novo evento"
            : novoItemTipo === "prazo" ? "Novo prazo"
            : novoItemTipo === "audiencia" ? "Nova audiência"
            : novoItemTipo === "parcelamento" ? "Novo parcelamento"
            : novoItemTipo === "ata" ? "Nova ata"
            : "Nova tarefa"
        }
        subtitulo={novoItemData}
      >
        {novoItemTipo && (
          <NovoItemPanel
            tipo={novoItemTipo}
            dataPadrao={novoItemData ?? undefined}
            hideHeader
            onTrocarTipo={setNovoItemTipo}
            onClose={() => { setNovoItemTipo(null); setNovoItemData(null); }}
            onSuccess={async () => {
              setNovoItemTipo(null);
              setNovoItemData(null);
              await queryClient.invalidateQueries({ queryKey: [AGENDA_INFINITE_QUERY_KEY] });
              await queryClient.invalidateQueries({ queryKey: ["audiencias-detectadas"] });
              await queryClient.invalidateQueries({ queryKey: ["eventos-agenda"] });
            }}
          />
        )}
      </ItemDrawer>

      {/* EventoDialog para edição de eventos */}
      {dialogOpen && <EventoDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setSelectedEvento(null);
        }}
        evento={selectedEvento}
      />}

      {/* GerarParcelasDialog para parcelamentos */}
      {parcelasDialogOpen && <GerarParcelasDialog
        open={parcelasDialogOpen}
        onOpenChange={(open) => {
          setParcelasDialogOpen(open);
          if (!open) setSelectedParcelamento(null);
        }}
        evento={selectedParcelamento}
      />}
    </MainLayout>
  );
}

function NovaTarefaDialogWrapper({
  open,
  onOpenChange,
  tarefaParaEditar,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tarefaParaEditar?: any | null;
}) {
  const { user } = useAuth();
  const { isAdmin } = useUserRole();

  // Buscar coordenações que o usuário pertence (para não-admins)
  const { data: membrosCoordenacoes = [] } = useQuery({
    queryKey: ["membros-coordenacoes-nova-tarefa", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("membros_coordenacao")
        .select("coordenacao_id")
        .eq("usuario_id", user.id);
      if (error) throw error;
      return (data || []).map((m) => m.coordenacao_id);
    },
    enabled: open && !!user?.id && !isAdmin,
  });

  const { data: coordenacoes = [] } = useQuery({
    queryKey: ["coordenacoes-nova-tarefa-painel", isAdmin, membrosCoordenacoes],
    queryFn: async () => {
      let query = supabase
        .from("coordenacoes")
        .select("id, nome, area")
        .order("nome");

      // Não-admins só veem as coordenações que pertencem
      if (!isAdmin && membrosCoordenacoes.length > 0) {
        query = query.in("id", membrosCoordenacoes);
      } else if (!isAdmin && membrosCoordenacoes.length === 0) {
        return [];
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    enabled: open && (isAdmin || membrosCoordenacoes.length > 0),
  });

  return (
    <NovaTarefaDialog
      open={open}
      onOpenChange={onOpenChange}
      coordenacoes={coordenacoes}
      tarefaParaEditar={tarefaParaEditar}
    />
  );
}

function NovoItemPanel({
  tipo,
  dataPadrao,
  onClose,
  onSuccess,
  hideHeader,
  onTrocarTipo,
}: {
  tipo: "tarefa" | "ata" | "evento" | "prazo" | "audiencia" | "parcelamento";
  onTrocarTipo?: (t: "tarefa" | "ata" | "evento" | "prazo" | "audiencia" | "parcelamento") => void;
  dataPadrao?: string;
  onClose: () => void;
  onSuccess: () => void | Promise<void>;
  hideHeader?: boolean;
}) {
  const { user } = useAuth();
  const { isAdmin } = useUserRole();

  const { data: membrosCoordenacoes = [] } = useQuery({
    queryKey: ["membros-coordenacoes-novo-item-painel", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("membros_coordenacao")
        .select("coordenacao_id")
        .eq("usuario_id", user.id);
      if (error) throw error;
      return (data || []).map((m) => m.coordenacao_id);
    },
    enabled: !!user?.id && !isAdmin && (tipo === "tarefa" || tipo === "ata"),
  });

  const { data: coordenacoes = [] } = useQuery({
    queryKey: ["coordenacoes-novo-item-painel", isAdmin, membrosCoordenacoes],
    queryFn: async () => {
      let query = supabase
        .from("coordenacoes")
        .select("id, nome, area")
        .order("nome");
      if (!isAdmin && membrosCoordenacoes.length > 0) {
        query = query.in("id", membrosCoordenacoes);
      } else if (!isAdmin && membrosCoordenacoes.length === 0) {
        return [];
      }
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    enabled: (tipo === "tarefa" || tipo === "ata") && (isAdmin || membrosCoordenacoes.length > 0),
  });

  const handleOpenChange = (o: boolean) => {
    if (!o) onClose();
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {!hideHeader && (
        <div className="flex items-center justify-end px-2 py-1.5 border-b bg-card flex-shrink-0">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose} title="Fechar">
            <span className="sr-only">Fechar</span>
            ×
          </Button>
        </div>
      )}
      {onTrocarTipo && <SeletorTipoItem tipo={tipo} onChange={onTrocarTipo} />}
      <div key={tipo} className="flex-1 min-h-0 overflow-hidden">
        {(tipo === "tarefa" || tipo === "ata") && (
          <NovaTarefaDialog
            inline
            tipoTarefa={tipo === "ata" ? "ATA" : undefined}
            dataPadrao={dataPadrao}
            open
            onOpenChange={handleOpenChange}
            coordenacoes={coordenacoes}
            onSuccess={() => { void onSuccess(); }}
          />
        )}
        {tipo === "evento" && (
          <EventoDialog
            inline
            dataPadrao={dataPadrao}
            open
            onOpenChange={(o) => { handleOpenChange(o); if (!o) void onSuccess(); }}
            evento={null}
          />
        )}
        {tipo === "prazo" && (
          <PrazoDialog
            inline
            dataPadrao={dataPadrao}
            open
            onOpenChange={(o) => { handleOpenChange(o); if (!o) void onSuccess(); }}
            prazo={null}
          />
        )}
        {tipo === "audiencia" && (
          <div className="h-full flex flex-col">
            <div className="px-4 pt-4 sm:px-6 sm:pt-5 pb-3 shrink-0 border-b">
              <h3 className="text-base font-semibold">Audiência</h3>
            </div>
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
              <AudienciaFormSimplificado
                hideTitleHeader
                onSuccess={() => { void onSuccess(); }}
                onCancel={onClose}
              />
            </div>
          </div>
        )}
        {tipo === "parcelamento" && (
          <GerarParcelasDialog
            inline
            open
            onOpenChange={(o) => { handleOpenChange(o); if (!o) void onSuccess(); }}
            evento={null}
          />
        )}
      </div>
    </div>
  );
}
