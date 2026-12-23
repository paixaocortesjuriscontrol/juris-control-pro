import { camposMarcacaoDefesa, tituloContemDefesa } from "@/lib/prazoDefesa";
import { useLembretePersonalizado } from "@/hooks/useLembretePersonalizado";
import { LembretePersonalizadoCard } from "@/components/shared/LembretePersonalizadoCard";
import { AudienciasVinculadasPrazo } from "./AudienciasVinculadasPrazo";
import { toast as toastSonner } from "sonner";
import { lerAjusteDiaUtil, montarRrule, salvarAjusteDiaUtilItem, type AjusteDiaUtil } from "@/lib/recorrenciaDiaUtil";
import { limparCamposAutomaticosPrazo } from "@/lib/camposEdicaoPrazo";
import { WorkflowEtapasDoItem } from "@/components/workflows/WorkflowEtapasDoItem";
import { sincronizarParticipantesTarefa } from "@/lib/sincronizarParticipantesTarefa";
import { useCoordenacaoPadrao } from "@/hooks/useCoordenacaoPadrao";
import { ehDataPassada, avisoSeDataPassada, resumoDatas, textoDatasGravadas } from "@/lib/dataPassada";
import { useAvisoDatasNaoSalvas } from "@/hooks/useAvisoDatasNaoSalvas";
import { ConfirmacaoDatasAlerta } from "@/components/shared/ConfirmacaoDatasAlerta";
import { invalidarItensAgenda } from "@/lib/invalidarItensAgenda";
import { modeloParaTituloEditado } from "@/lib/modeloDoTitulo";
import { decidirPassoPosSalvacaoPrazo } from "@/lib/prazoFluxoPosSalvacao";
import { situacoesDisponiveis } from "@/constants/situacoesItem";
import { usePermissoesSituacao } from "@/hooks/usePermissoesSituacao";
import { ModeloTituloPicker } from "@/components/modelos/ModeloTituloPicker";
import { aplicarPessoasModelo } from "@/lib/pessoasModelo";
import { EtiquetaPicker } from "@/components/etiquetas/EtiquetaPicker";
import { aplicarEtiquetasNovoItem } from "@/hooks/useEtiquetas";
import { resolverPadroes, resolverPrazoModelo } from "@/lib/aplicarPadroesModelo";
import { fatalAcompanhando } from "@/lib/datasBase";
import { usePodeCancelarItens } from "@/hooks/usePodeCancelarItens";
import { useIsMobile } from "@/hooks/use-mobile";
import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ItemAbas } from "@/components/comum/ItemAbas";
import { type ItemAnexosHandle } from "@/components/comum/ItemAnexos";
import { CalendarIcon, Loader2, FileText, Tag, AlertTriangle, Search, X, ExternalLink } from "lucide-react";
import { format, parseISO, addDays, addWeeks, addMonths, addYears } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useCreatePrazo, useUpdatePrazo, type Prazo } from "@/hooks/usePrazos";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { PublicacaoVinculadaCollapsible } from "@/components/shared/PublicacaoVinculadaCollapsible";
import { PeoplePicker } from "@/components/shared/PeoplePicker";
import { useCoordenadoresDaCoordenacao, useEnvolvidosFixosDaCoordenacao } from "@/hooks/useCoordenadoresDaCoordenacao";
import { PublicacaoUnificada } from "@/hooks/usePublicacoesDjenUnificadas";
import { formatConteudoParaExibicao, conteudoDisplayClasses, parseDataPublicacaoLocal } from "@/utils/formatConteudo";
import { BotaoPreencherIA } from "@/components/tarefas/BotaoPreencherIA";
import { CoordenacaoSelect } from "@/components/shared/CoordenacaoSelect";
import { useCoordenacoesDoUsuario } from "@/hooks/useCoordenacoesDoUsuario";
import { aplicarMascaraCnj } from "@/utils/cnjMask";
import { SeletorTipoProcesso } from "@/components/shared/SeletorTipoProcesso";
import {
  formatarBuscaProcessoAoSair,
  formatarBuscaProcessoDigitacao,
  placeholderNumeroProcesso,
  variantesBuscaNumeroProcesso,
  type TipoProcessoNumero,
} from "@/lib/tipoProcessoNumero";
import { AlertasConfigCard } from "@/components/shared/AlertasConfigCard";
import { ensureProcessoFromPublicacao } from "@/lib/ensureProcessoFromPublicacao";
import { ProcessoResumoInline } from "@/components/processos/ProcessoResumoInline";
import { usePodeAlterarDatas } from "@/hooks/usePodeAlterarDatas";
import { camposTipoTarefa, camposTipoSeAlterado } from "@/lib/conversaoTipoItem";
import { somarDiasUteis } from "@/lib/feriados";
import { calcularDataFatal } from "@/lib/datasBase";
import { mensagemPessoasObrigatorias } from "@/lib/pessoasAtividadeObrigatoria";

type Unidade = "uteis" | "corridos";

function subBusinessDays(start: Date, days: number): Date {
  let remaining = days;
  const d = new Date(start);
  while (remaining > 0) {
    d.setDate(d.getDate() - 1);
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) remaining--;
  }
  return d;
}

function computeDataLimite(
  base: Date | undefined,
  dias: number,
  unidade: Unidade,
  coordenacaoId?: string | null,
): Date | undefined {
  if (!base || !dias || dias <= 0) return undefined;
  return unidade === "uteis" ? somarDiasUteis(base, dias, coordenacaoId) : addDays(base, dias);
}

type PrazoDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prazo?: Prazo | null;
  defaultProcessoId?: string;
  defaultCoordenacaoId?: string;
  defaultTarefaRelacionadaId?: string;
  publicacao?: PublicacaoUnificada | null;
  inline?: boolean;
  embedded?: boolean;
  /** Data (yyyy-MM-dd) usada como data limite padrão ao criar um novo prazo. */
  dataPadrao?: string;
  /**
   * Quando `true`, oculta o card verde expansível "Publicação DJEN vinculada"
   * dentro do formulário. Usado pelo layout side-by-side da tela Análise DJEN,
   * onde a publicação já é exibida em um painel lateral fixo à esquerda.
   */
  hidePublicacaoCollapsible?: boolean;
  /**
   * Item recorrente: a situação é gerenciada pela barra "Somente esta / Toda a
   * série", então o campo Situação é ocultado e o salvar não altera o status
   * do registro-pai da recorrência.
   */
  ocultarSituacao?: boolean;
  secondarySave?: {
    label: string;
    onAfterSuccess: () => Promise<void> | void;
  };
  /**
   * Botão adicional (ex.: "Salvar e fechar" na Análise DJEN). Igual ao
   * secondarySave mas renderizado como um terceiro botão no rodapé.
   */
  tertiarySave?: {
    label: string;
    onAfterSuccess: () => Promise<void> | void;
  };
  /**
   * Chamado após criar (não editar) o prazo com sucesso. Recebe o id
   * e o título salvos. Usado pela Análise DJEN para popular o card verde
   * de "Itens criados a partir desta publicação".
   */
  onAfterCreate?: (info: { id: string; titulo: string }) => void;
  /** Ao converter um item existente, força a classificação escolhida no painel. */
  tipoTarefa?: string;
  /** Oculta o vínculo no formulário quando ele é gerenciado na aba Processo. */
  processoNaAba?: boolean;
  /** Seletor de tipo integrado ao cabeçalho na ficha de Minhas Responsabilidades. */
  seletorTipo?: React.ReactNode;
};

export function PrazoDialog({
  open,
  onOpenChange,
  prazo,
  defaultProcessoId,
  defaultCoordenacaoId,
  defaultTarefaRelacionadaId,
  publicacao,
  inline = false,
  embedded = false,
  dataPadrao,
  ocultarSituacao = false,
  hidePublicacaoCollapsible = false,
  secondarySave,
  tertiarySave,
  onAfterCreate,
  tipoTarefa,
  processoNaAba = false,
  seletorTipo,
}: PrazoDialogProps) {
  const isMobile = useIsMobile();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const createPrazo = useCreatePrazo();
  const updatePrazo = useUpdatePrazo();
  const secondaryClickedRef = useRef(false);
  const etiquetasNovasRef = useRef<string[]>([]);
  const tertiaryClickedRef = useRef(false);
  const outroPrazoClickedRef = useRef(false);
  const anexosRef = useRef<ItemAnexosHandle>(null);
  const { precisaSelecionar, unicaCoordenacaoId } = useCoordenacoesDoUsuario();

  // Perfis bloqueados e quem não pode reagendar não alteram datas de itens existentes.

  // Quando editando um prazo existente, carregar publicação vinculada (se houver)
  // para mostrar no card esquerdo do dialog.
  const { data: publicacaoVinculada } = useQuery({
    queryKey: ["prazo-publicacao-vinculada", prazo?.id],
    enabled: !!prazo?.id && open && !publicacao,
    queryFn: async (): Promise<PublicacaoUnificada | null> => {
      if (!prazo?.id) return null;
      // 1) vínculo com publicacoes_djen (termo)
      const { data: vTermo } = await supabase
        .from("tarefas_publicacoes")
        .select("publicacao_id")
        .eq("tarefa_id", prazo.id)
        .maybeSingle();
      if (vTermo?.publicacao_id) {
        const { data: p } = await supabase
          .from("publicacoes_djen")
          .select("*")
          .eq("id", vTermo.publicacao_id)
          .maybeSingle();
        if (p) {
          return {
            id: p.id,
            tipo_origem: "termo",
            processo_id: (p as any).processo_id ?? null,
            processo_numero: (p as any).processo_numero ?? null,
            conteudo: (p as any).conteudo ?? null,
            data_publicacao: (p as any).data_publicacao ?? null,
            data_disponibilizacao: (p as any).data_disponibilizacao ?? null,
            fonte: (p as any).fonte ?? null,
            lida: true,
            created_at: (p as any).created_at ?? new Date().toISOString(),
            monitoramento_id: (p as any).monitoramento_id ?? null,
            monitoramento_termo: null,
            monitoramento_descricao: null,
            monitoramento_tipo: null,
            monitoramento_oab: null,
            monitoramento_uf: null,
            coordenacao_id: null,
            coordenacao_nome: null,
            polo_ativo: (p as any).polo_ativo ?? null,
            polo_passivo: (p as any).polo_passivo ?? null,
            tribunal: (p as any).tribunal ?? null,
            tipo_comunicacao: (p as any).tipo_comunicacao ?? null,
          } as PublicacaoUnificada;
        }
      }
      // 2) vínculo com publicacoes_djen_processos
      const { data: vProc } = await supabase
        .from("tarefas_publicacoes_processos")
        .select("publicacao_processo_id")
        .eq("tarefa_id", prazo.id)
        .maybeSingle();
      if (vProc?.publicacao_processo_id) {
        const { data: p } = await supabase
          .from("publicacoes_djen_processos")
          .select("*")
          .eq("id", vProc.publicacao_processo_id)
          .maybeSingle();
        if (p) {
          return {
            id: p.id,
            tipo_origem: "processo",
            processo_id: (p as any).processo_id ?? null,
            processo_numero: (p as any).processo_numero ?? null,
            conteudo: (p as any).conteudo ?? null,
            data_publicacao: (p as any).data_publicacao ?? null,
            data_disponibilizacao: (p as any).data_disponibilizacao ?? null,
            fonte: (p as any).fonte ?? null,
            lida: true,
            created_at: (p as any).created_at ?? new Date().toISOString(),
            monitoramento_id: null,
            monitoramento_termo: null,
            monitoramento_descricao: null,
            monitoramento_tipo: null,
            monitoramento_oab: null,
            monitoramento_uf: null,
            coordenacao_id: null,
            coordenacao_nome: null,
            polo_ativo: (p as any).polo_ativo ?? null,
            polo_passivo: (p as any).polo_passivo ?? null,
            tribunal: (p as any).tribunal ?? null,
            tipo_comunicacao: (p as any).tipo_comunicacao ?? null,
          } as PublicacaoUnificada;
        }
      }
      return null;
    },
  });

  const publicacaoEfetiva = publicacao || publicacaoVinculada || null;

  const [titulo, setTitulo] = useState("");
  const [ehDefesa, setEhDefesa] = useState(false);
  // Fichas antigas podem trazer apenas parte do registro. Nunca presumir Não
  // nem sobrescrever a marcação antes de conferir seu valor salvo.
  const precisaLerDefesa = !!prazo?.id && prazo.eh_defesa === undefined;
  const defesaSalva = useQuery({
    queryKey: ["prazo-defesa", user?.id, prazo?.id],
    enabled: !!open && !!user && precisaLerDefesa,
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("tarefas").select("eh_defesa").eq("id", prazo!.id).single();
      if (error) throw error;
      return data.eh_defesa;
    },
  });
  useEffect(() => {
    if (precisaLerDefesa && defesaSalva.data !== undefined) setEhDefesa(defesaSalva.data);
  }, [precisaLerDefesa, defesaSalva.data, prazo?.id]);
  const [prazoDias, setPrazoDias] = useState<number>(0);
  const [prazoUnidade, setPrazoUnidade] = useState<Unidade>("uteis");
  const [dataLimite, setDataLimite] = useState<Date | undefined>(undefined);
  const [dataLimiteEditadaManualmente, setDataLimiteEditadaManualmente] = useState(false);
  const [responsaveisIds, setResponsaveisIds] = useState<string[]>([]);
  const [envolvidosIds, setEnvolvidosIds] = useState<string[]>([]);
  const [mostrarEnvolvidos, setMostrarEnvolvidos] = useState(false);
  const [observacoes, setObservacoes] = useState("");
  const [dataFatal, setDataFatal] = useState<Date | undefined>(undefined);
  // Data base editável: vazia = usar a data da publicação (ou hoje).
  const [dataBaseManual, setDataBaseManual] = useState<string>("");
  // Último modelo escolhido, para recalcular as datas quando a base muda.
  const modeloSelecionadoRef = useRef<any>(null);
  const [coordenacaoId, setCoordenacaoId] = useState<string>("");
  // Item novo: já vem com a coordenação padrão do usuário, sem esperar a lista.
  const { data: coordPadraoNovo } = useCoordenacaoPadrao();
  useEffect(() => {
    if (open === false || !!prazo || coordenacaoId) return;
    // Prazo gerado de publicação: usa a coordenação da publicação.
    const coordPub = (publicacao as any)?.coordenacao_id as string | undefined;
    const escolhida = defaultCoordenacaoId || coordPub || unicaCoordenacaoId || coordPadraoNovo;
    if (escolhida) setCoordenacaoId(escolhida);
  }, [open, !!prazo, coordenacaoId, defaultCoordenacaoId, coordPadraoNovo, unicaCoordenacaoId, (publicacao as any)?.coordenacao_id]);
  const { datasBloqueadas, motivoBloqueio } = usePodeAlterarDatas(((prazo as any)?.coordenacao_id as string) || coordenacaoId || null, "PRAZO");
  const travarDatas = datasBloqueadas && !!prazo;
  const [situacao, setSituacao] = useState<string>("pendente");
  const [situacaoInicial, setSituacaoInicial] = useState<string>("pendente");
  const [comentarioSituacao, setComentarioSituacao] = useState("");
  /** Padrões aplicados pelo último modelo escolhido (para limpar ao trocar) */
  const modeloPadroesRef = useRef<Record<string, string> | null>(null);
  // Reagendamento: nova data obrigatória quando a situação passa para "reagendado"
  const [novaDataReagendamento, setNovaDataReagendamento] = useState<string>("");
  const dataLembrete = situacao === "reagendado" && novaDataReagendamento ? (dataFatal && format(dataFatal,"yyyy-MM-dd") >= novaDataReagendamento ? format(dataFatal,"yyyy-MM-dd") : novaDataReagendamento) : (dataFatal || dataLimite) ? format((dataFatal || dataLimite)!,"yyyy-MM-dd") : "";
  const lembrete = useLembretePersonalizado("tarefas", prazo?.id, open, dataLembrete, coordenacaoId, tipoTarefa || prazo?.tipo_tarefa || "PRAZO");
  const { podeCancelar } = usePodeCancelarItens();
  // Processo resolvido a partir da publicação (quando não há defaultProcessoId)
  const [resolvedProcessoId, setResolvedProcessoId] = useState<string>("");
  // Recorrência
  const [recorrenciaTipo, setRecorrenciaTipo] = useState<string>("nenhuma");
  const [recorrenciaIntervalo, setRecorrenciaIntervalo] = useState<number>(1);
  const [recorrenciaOcorrencias, setRecorrenciaOcorrencias] = useState<string>("");
  const [recorrenciaFim, setRecorrenciaFim] = useState<string>("");
  const [ajusteDiaUtil, setAjusteDiaUtil] = useState<AjusteDiaUtil>("nenhum");

  // Ao abrir com publicação sem processo_id resolvido, garantir criação/vínculo do processo.

  const qcAjuste = useQueryClient();
  const mudarAjusteDiaUtil = async (v: AjusteDiaUtil) => {
    setAjusteDiaUtil(v);
    const id = prazo?.id;
    if (!id || recorrenciaTipo !== "monthly") return;
    try {
      await salvarAjusteDiaUtilItem(id, recorrenciaTipo, recorrenciaIntervalo, recorrenciaFim, v);
      await qcAjuste.invalidateQueries();
      toastSonner.success(v === "nenhum" ? "Repetição volta a cair sempre no mesmo dia." : "Repetição ajustada para dias úteis em toda a série.");
    } catch (e: any) {
      toastSonner.error(e?.message ?? "Erro ao salvar a opção de dias úteis.");
    }
  };
  useEffect(() => {
    if (!open) { setResolvedProcessoId(""); return; }
    if (prazo) return;
    if (defaultProcessoId) return;
    if (!publicacao || !user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const proc = await ensureProcessoFromPublicacao(
          publicacao,
          user.id,
          null,
          unicaCoordenacaoId || null,
        );
        if (!cancelled && proc?.id) setResolvedProcessoId(proc.id);
      } catch (err) {
        console.error("[PrazoDialog] ensureProcesso falhou:", err);
      }
    })();
    return () => { cancelled = true; };
  }, [open, prazo, defaultProcessoId, publicacao?.id, user?.id]);

  const [processoManualId, setProcessoManualId] = useState<string | null>(null);
  const [processoBuscaNumero, setProcessoBuscaNumero] = useState("");
  const [tipoProcessoBusca, setTipoProcessoBusca] = useState<TipoProcessoNumero>("judicial");
  const [buscandoProcesso, setBuscandoProcesso] = useState(false);
  const [processoRemovido, setProcessoRemovido] = useState(false);

  useEffect(() => {
    if (!open) {
      setProcessoManualId(null);
      setProcessoBuscaNumero("");
      setTipoProcessoBusca("judicial");
      setProcessoRemovido(false);
    }
  }, [open]);

  const processoIdEfetivo =
    defaultProcessoId ||
    (processoRemovido ? processoManualId : resolvedProcessoId || prazo?.processo_id || processoManualId) ||
    null;

  // Permite vincular/desvincular processo manualmente (sem publicação e sem processo de origem)
  const podeVincularProcessoManual = !publicacao && !defaultProcessoId;

  const buscarProcessoManual = async () => {
    const numero = processoBuscaNumero.trim();
    if (!numero) return;
    setBuscandoProcesso(true);
    try {
      const candidatos = variantesBuscaNumeroProcesso(numero, tipoProcessoBusca);
      const orExpr = candidatos.map((c) => `numero.ilike.%${c}%`).join(",");
      const { data, error } = await supabase
        .from("processos")
        .select("id, numero, coordenacao_id, tipo_processo")
        .or(orExpr)
        .limit(50);
      if (error) throw error;
      const encontrados = data || [];
      if (encontrados.length === 0) {
        toast.error("Processo não encontrado");
        return;
      }
      // O mesmo número pode estar cadastrado em várias coordenações:
      // priorizar o processo da(s) coordenação(ões) do usuário logado.
      let escolhido = encontrados[0];
      if (encontrados.length > 1 && user?.id) {
        const { data: membros } = await supabase
          .from("membros_coordenacao")
          .select("coordenacao_id")
          .eq("usuario_id", user.id);
        const minhas = new Set((membros || []).map((m: any) => m.coordenacao_id));
        const preferido = encontrados.find((p: any) => p.coordenacao_id && minhas.has(p.coordenacao_id));
        if (preferido) escolhido = preferido;
      }
      setProcessoManualId(escolhido.id);
      if (escolhido.tipo_processo === "judicial" || escolhido.tipo_processo === "administrativo" || escolhido.tipo_processo === "outro") {
        setTipoProcessoBusca(escolhido.tipo_processo);
      }
      setProcessoRemovido(false);
      setProcessoBuscaNumero("");
      toast.success("Processo vinculado");
    } catch (err: any) {
      toast.error("Erro ao buscar processo: " + (err?.message || err));
    } finally {
      setBuscandoProcesso(false);
    }
  };

  // Processo vinculado (para exibir no formulário quando não há publicação)
  const { data: processoVinculado } = useQuery({
    queryKey: ["prazo-dialog-processo", processoIdEfetivo],
    enabled: !!open && !!processoIdEfetivo && !processoNaAba,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("processos")
        .select("id, numero, reclamante, reclamados, autor, requerido")
        .eq("id", processoIdEfetivo as string)
        .maybeSingle();
      if (error) throw error;
      return data as any;
    },
  });

  // data base = a escolhida na tela; na falta dela, a data da PUBLICAÇÃO
  // (data_publicacao); fallback: disponibilização; ou hoje.
  const dataBase = useMemo<Date>(() => {
    if (dataBaseManual) {
      const [y, m, d] = dataBaseManual.split("-").map(Number);
      if (y && m && d) return new Date(y, m - 1, d, 12, 0, 0);
    }
    const pub = parseDataPublicacaoLocal(publicacaoEfetiva?.data_publicacao);
    if (pub) return pub;
    const disp = parseDataPublicacaoLocal(publicacaoEfetiva?.data_disponibilizacao);
    if (disp) return disp;
    return new Date();
  }, [dataBaseManual, publicacaoEfetiva?.data_publicacao, publicacaoEfetiva?.data_disponibilizacao]);

  // Reset do formulário para "novo prazo". Reutilizado pelo useEffect de abertura
  // e pelo pós-Save quando o wrapper deve permanecer aberto para cadastrar outro item.
  const resetFormForNew = () => {
    setTitulo("");
    setEhDefesa(false);
    setPrazoDias(0);
    setPrazoUnidade("uteis");
    setDataBaseManual("");
    modeloSelecionadoRef.current = null;
    setDataLimite(dataPadrao ? new Date(`${dataPadrao}T12:00:00`) : undefined);
    setDataLimiteEditadaManualmente(false);
    setResponsaveisIds([]);
    setEnvolvidosIds([]);
    setMostrarEnvolvidos(false);
    setObservacoes("");
    setDataFatal(undefined);
    // Mantém a coordenação já escolhida ao cadastrar outro prazo.
    setCoordenacaoId((prev) => prev || (publicacao as any)?.coordenacao_id || unicaCoordenacaoId || coordPadraoNovo || "");
    setSituacao("pendente");
    setSituacaoInicial("pendente");
    setComentarioSituacao("");
    setRecorrenciaTipo("nenhuma"); setAjusteDiaUtil("nenhum");
    setRecorrenciaIntervalo(1);
    setRecorrenciaOcorrencias("");
    setRecorrenciaFim("");
  };

  // Reset / preload state on open
  useEffect(() => {
    if (!open) return;
    if (prazo) {
      setTitulo(prazo.titulo || "");
      setEhDefesa((prazo.eh_defesa ?? defesaSalva.data) === true);
      setPrazoDias((prazo as any).prazo_dias ?? 0);
      setPrazoUnidade(((prazo as any).prazo_unidade as Unidade) || "uteis");
      setDataLimite(prazo.data_vencimento ? parseISO(prazo.data_vencimento) : undefined);
      setDataLimiteEditadaManualmente(true);
      setObservacoes(prazo.observacoes || "");
      setDataFatal((prazo as any).data_fatal ? parseISO((prazo as any).data_fatal) : undefined);
      setDataBaseManual((prazo as any).data_base ? String((prazo as any).data_base).slice(0, 10) : "");
      setCoordenacaoId(((prazo as any).coordenacao_id as string) || "");
      setSituacao(((prazo as any).status as any) || "pendente");
      setSituacaoInicial(((prazo as any).status as any) || "pendente");
      setComentarioSituacao("");
      setRecorrenciaTipo(((prazo as any).recorrencia_tipo as string) || "nenhuma");
      setAjusteDiaUtil(lerAjusteDiaUtil((prazo as any).recorrencia_rrule));
      setRecorrenciaIntervalo(((prazo as any).recorrencia_intervalo as number) || 1);
      setRecorrenciaFim(((prazo as any).recorrencia_fim ? String((prazo as any).recorrencia_fim).slice(0, 10) : ""));
      setRecorrenciaOcorrencias("");
      (async () => {
        const [{ data: resps }, { data: envs }] = await Promise.all([
          supabase
            .from("tarefa_responsaveis")
            .select("usuario_id, created_at")
            .eq("tarefa_id", prazo.id)
            .order("created_at", { ascending: true }),
          supabase.from("tarefa_envolvidos").select("usuario_id").eq("tarefa_id", prazo.id),
        ]);
        // Mantém o responsável principal atual sempre na primeira posição para que
        // uma edição não troque o responsável "sozinho".
        const respIdsRaw = (resps || []).map((r: any) => r.usuario_id);
        const respIds = prazo.responsavel_id && respIdsRaw.includes(prazo.responsavel_id)
          ? [prazo.responsavel_id, ...respIdsRaw.filter((id: string) => id !== prazo.responsavel_id)]
          : respIdsRaw;
        setResponsaveisIds(respIds.length > 0 ? respIds : (prazo.responsavel_id ? [prazo.responsavel_id] : []));
        const envIds = (envs || []).map((e: any) => e.usuario_id);
        setEnvolvidosIds(envIds);
        setMostrarEnvolvidos(envIds.length > 0);
        // Nunca herdar a coordenação do processo: usar a gravada no item.
        if (!(prazo as any).coordenacao_id || !(prazo as any).data_base) {
          const { data: row } = await supabase
            .from("tarefas")
            .select("coordenacao_id, data_base")
            .eq("id", prazo.id)
            .maybeSingle();
          setCoordenacaoId((prev) => prev || (row as any)?.coordenacao_id || unicaCoordenacaoId || "");
          if (!(prazo as any).data_base && (row as any)?.data_base) {
            setDataBaseManual(String((row as any).data_base).slice(0, 10));
          }
        }
      })();
    } else {
      resetFormForNew();
    }
  }, [open, prazo?.id, unicaCoordenacaoId]);

  // Auto-calcular data limite quando Prazo (dias) muda
  // Responsáveis definidos na configuração da coordenação para o tipo Prazo
  const { data: coordenadoresIds = [] } = useCoordenadoresDaCoordenacao(coordenacaoId || null, "PRAZO");
  const { podeUsarSituacao, situacaoAtiva, comentarioObrigatorio } = usePermissoesSituacao(
    coordenacaoId || null,
    "PRAZO",
  );

  useEffect(() => {
    if (coordenadoresIds.length === 0) return;
    const faltando = coordenadoresIds.filter((id) => !responsaveisIds.includes(id));
    if (faltando.length === 0) return;
    setResponsaveisIds((prev) => Array.from(new Set([...prev, ...coordenadoresIds])));
  }, [JSON.stringify(coordenadoresIds), JSON.stringify(responsaveisIds)]);

  // Envolvidos fixos definidos na configuração da coordenação para o tipo Prazo
  const { data: envolvidosFixosIds = [] } = useEnvolvidosFixosDaCoordenacao(
    coordenacaoId || null,
    "PRAZO",
  );

  useEffect(() => {
    if (envolvidosFixosIds.length === 0) return;
    const faltando = envolvidosFixosIds.filter((id) => !envolvidosIds.includes(id));
    if (faltando.length === 0) return;
    setMostrarEnvolvidos(true);
    setEnvolvidosIds((prev) => Array.from(new Set([...prev, ...envolvidosFixosIds])));
  }, [JSON.stringify(envolvidosFixosIds), JSON.stringify(envolvidosIds)]);

  useEffect(() => {
    if (prazo) return;
    if (dataLimiteEditadaManualmente) return;
    const calc = computeDataLimite(dataBase, prazoDias, prazoUnidade, coordenacaoId);
    if (calc) {
      setDataLimite(calc);
      acompanharFatal(calc);
      return;
    }
    // Sem prazo cadastrado: a data base é a própria data prevista.
    if (dataBaseManual) setDataLimite(dataBase);
  }, [prazo, prazoDias, prazoUnidade, dataBase, dataBaseManual, dataLimiteEditadaManualmente]);

  // A data fatal acompanha a limite quando estava igual a ela (ou vazia).
  const acompanharFatal = (novaLimite?: Date | null) => {
    if (!novaLimite) return;
    const iso = (d?: Date | null) => (d ? format(d, "yyyy-MM-dd") : "");
    const r = fatalAcompanhando(iso(dataLimite), iso(dataFatal), iso(novaLimite));
    if (r && r !== iso(dataFatal)) setDataFatal(new Date(`${r}T12:00:00`));
  };

  const datasConfirmadasRef = useRef<string | null>(null);
  const [confirmacaoDatas, setConfirmacaoDatas] = useState<{ chave: string; texto: string; reenviar: () => void } | null>(null);
  const datasPendentes = useAvisoDatasNaoSalvas({
    open,
    pendente: !!confirmacaoDatas,
    titulo,
    limpar: () => setConfirmacaoDatas(null),
    fechar: () => onOpenChange(false),
  });
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent | undefined)?.submitter as HTMLElement | null | undefined;
    if (submitter?.dataset?.acao === "outro-prazo") outroPrazoClickedRef.current = true;
    else if (submitter) outroPrazoClickedRef.current = false;
    const tituloFinal = titulo.trim();
    if (recorrenciaTipo !== "nenhuma" && !recorrenciaFim) {
      window.alert("Para criar um item com repetição, é obrigatório informar a data fim (campo \"Ou até a data\") ou a quantidade de vezes que deve aparecer.\n\nAssim o item não se repete para sempre no calendário.");
      return;
    }
    if (!prazo && recorrenciaTipo !== "nenhuma" && !window.confirm("Atenção: este item será criado repetidas vezes no calendário ("+({daily:"todo dia",weekdays:"todo dia útil",weekly:"toda semana",monthly:"todo mês",yearly:"todo ano"} as any)[recorrenciaTipo]+")"+(recorrenciaFim?" até "+String(recorrenciaFim).split("-").reverse().join("/"):", SEM data para terminar")+".\n\nSe não quer repetição, clique em Cancelar e escolha \"Não repete\".\n\nDeseja continuar?")) return;
    if (!tituloFinal) {
      toast.error("Informe o título do prazo");
      return;
    }
    if (!dataLimite) {
      toast.error("Informe a data limite");
      return;
    }
    if (!prazo) {
      const aviso = avisoSeDataPassada([dataLimite, dataFatal]);
      if (aviso) toast.warning(aviso);
    }
    const erroPessoas = mensagemPessoasObrigatorias(
      [...coordenadoresIds, ...responsaveisIds],
      [...envolvidosFixosIds, ...envolvidosIds],
    );
    if (erroPessoas) {
      toast.error(erroPessoas);
      return;
    }
    setConfirmacaoDatas(null);
    let datasAlteradas = false;
    {
      const r = resumoDatas(dataBase, dataLimite, dataFatal);
      const original = prazo
        ? resumoDatas((prazo as any).data_base || dataBase, prazo.data_vencimento, (prazo as any).data_fatal).chave
        : null;
      datasAlteradas = r.chave !== original;
      // Só pede confirmação quando as datas foram de fato alteradas (ou ao criar).
      if (r.chave !== original && datasConfirmadasRef.current !== r.chave) {
        const formEl = e.currentTarget as HTMLFormElement;
        const sub = submitter;
        const texto = recorrenciaTipo !== "nenhuma" && prazo
          ? `${r.texto}\nAs datas de todas as repetições serão alteradas.`
          : r.texto;
        const reenviar = () => formEl.requestSubmit(sub instanceof HTMLButtonElement ? sub : undefined);
        setConfirmacaoDatas({ chave: r.chave, texto, reenviar });
        // O quadro do rodapé não é visto em janelas longas: o aviso no topo
        // também confirma, senão a data nova se perde sem erro.
        toast.warning("Confirme as datas", {
          id: "confirmacao-datas",
          description: <span className="whitespace-pre-line">{texto}</span>,
          duration: Infinity,
          action: { label: "Confirmar e salvar", onClick: () => { datasConfirmadasRef.current = r.chave; setConfirmacaoDatas(null); reenviar(); } },
        });
        return;
      }
    }
    if (precisaSelecionar && !coordenacaoId) {
      toast.error("Selecione a coordenação");
      return;
    }
    const situacaoMudou = situacao !== situacaoInicial;
    if (situacaoMudou && comentarioObrigatorio && !comentarioSituacao.trim()) {
      toast.error("Comentário obrigatório para mudar a situação");
      return;
    }

    // Reagendamento: se uma nova data for informada, move o prazo para ela;
    // caso contrário, mantém a data atual e apenas marca a situação como
    // reagendado, garantindo que o item continue visível no painel.
    let dataLimiteFinal = dataLimite;
    let dataFatalFinal = dataFatal;
    if (situacao === "reagendado" && situacaoMudou && novaDataReagendamento) {
      dataLimiteFinal = parseISO(`${novaDataReagendamento}T12:00:00`);
      if (dataFatal && dataFatal < dataLimiteFinal) dataFatalFinal = dataLimiteFinal;
    }


    // Responsável principal: preserva o atual (se continua na lista); caso contrário
    // usa o primeiro responsável que NÃO seja um responsável fixo da coordenação,
    // para que o coordenador fixo não "roube" a titularidade do prazo.
    const responsavelPrincipal =
      (prazo?.responsavel_id && responsaveisIds.includes(prazo.responsavel_id))
        ? prazo.responsavel_id
        : (responsaveisIds.find((id) => !coordenadoresIds.includes(id)) || responsaveisIds[0] || null);


    let processoIdParaSalvar = processoIdEfetivo;
    if (publicacao && user?.id) {
      try {
        const proc = await ensureProcessoFromPublicacao(
          publicacao,
          user.id,
          null,
          coordenacaoId || unicaCoordenacaoId || null,
        );
        if (proc?.id) {
          processoIdParaSalvar = proc.id;
          setResolvedProcessoId(proc.id);
        }
      } catch (err: any) {
        toast.error("Erro ao vincular processo da publicação: " + (err?.message || err));
        return;
      }
    }

    if (precisaLerDefesa && (defesaSalva.isFetching || defesaSalva.isError || defesaSalva.data === undefined)) {
      toast.error("Aguarde conferir a marcação de defesa antes de salvar.");
      return;
    }
    const payload = {
      ...camposMarcacaoDefesa(ehDefesa, prazo?.id ? (prazo.eh_defesa ?? defesaSalva.data) : undefined),
      titulo: tituloFinal,
      data_vencimento: format(dataLimiteFinal, "yyyy-MM-dd"),
      prioridade: "media" as const,
      processo_id: processoIdParaSalvar,
      responsavel_id: responsavelPrincipal,
      observacoes: observacoes.trim() || undefined,
      // Recorrente: situação é dada pela barra de baixa por ocorrência
      ...(ocultarSituacao
        ? {}
        : {
            status: situacao as any,
            data_cumprimento: situacao === "cumprido" ? new Date().toISOString() : null,
          }),
      // Preserva o tipo em uma edição comum; uma conversão explícita atualiza
      // os dois campos para o item continuar nas listagens e contagens corretas.
      ...(prazo?.id
        ? camposTipoSeAlterado(tipoTarefa || prazo?.tipo_tarefa || "PRAZO", prazo?.tipo_tarefa)
        : camposTipoTarefa(tipoTarefa || "PRAZO")),
      data_base: format(dataBase, "yyyy-MM-dd"),
      prazo_dias: prazoDias > 0 ? prazoDias : null,
      prazo_unidade: prazoDias > 0 ? prazoUnidade : null,
      alerta_dias: null,
      alerta_unidade: null,
      data_fatal: dataFatalFinal ? format(dataFatalFinal, "yyyy-MM-dd") : null,
      coordenacao_id: coordenacaoId || null,
      recorrente: recorrenciaTipo !== "nenhuma",
      recorrencia_tipo: recorrenciaTipo !== "nenhuma" ? recorrenciaTipo : null,
      recorrencia_intervalo: recorrenciaTipo !== "nenhuma" ? recorrenciaIntervalo : null,
      recorrencia_fim: recorrenciaTipo !== "nenhuma" && recorrenciaFim ? recorrenciaFim : null,
      recorrencia_rrule:
        montarRrule(recorrenciaTipo, recorrenciaIntervalo, recorrenciaFim, ajusteDiaUtil),
    };

    try {
      Object.assign(payload, await lembrete.campos());
      let tarefaId: string | null = null;
      if (prazo) {
        // Envia só o que mudou: campos fixos do formulário (prioridade, alertas,
        // data base recalculada) não podem sobrescrever o registro nem esbarrar
        // na regra da coordenação que só libera mudar a situação.
        const original = prazo as any;
        const { prioridade: _p, alerta_dias: _ad, alerta_unidade: _au, ...resto } = payload as any;
        const baseOriginal = original.data_base ? String(original.data_base).slice(0, 10) : null;
        const baseNova = resto.data_base ? String(resto.data_base).slice(0, 10) : null;
        if (baseOriginal === baseNova) delete resto.data_base;
        // Sem repetição antes e depois: campos de recorrência não mudam (o banco guarda intervalo 1 por padrão).
        if (!resto.recorrente && !original.recorrente) {
          delete resto.recorrencia_tipo; delete resto.recorrencia_intervalo; delete resto.recorrencia_fim; delete resto.recorrencia_rrule;
        }
        const norm = (v: any) => (v === undefined || v === "" ? null : typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : v);
        const mudancas: Record<string, any> = {};
        for (const [k, v] of Object.entries(resto)) {
          if (!(k in original) || norm(v) !== norm(original[k])) mudancas[k] = v;
        }
        // Nome alterado: o prazo passa a pertencer ao modelo do nome novo.
        const modeloNovo = await modeloParaTituloEditado({
          tituloNovo: resto.titulo,
          tituloAnterior: original.titulo,
          tipo: resto.tipo_tarefa || original.tipo_tarefa || "PRAZO",
          coordenacaoId: resto.coordenacao_id || original.coordenacao_id,
          modeloAtualId: original.modelo_tarefa_id,
          modeloEscolhidoId: modeloSelecionadoRef.current?.id,
        });
        if (modeloNovo) mudancas.modelo_tarefa_id = modeloNovo;
        await updatePrazo.mutateAsync({ id: prazo.id, ...limparCamposAutomaticosPrazo(original, mudancas) } as any);
        tarefaId = prazo.id;
      } else {
        const result = await createPrazo.mutateAsync({ ...payload, criado_por: user?.id });
        tarefaId = result?.id || null;
        await aplicarEtiquetasNovoItem("prazo", tarefaId, etiquetasNovasRef.current);
      }

      if (tarefaId) {
        await anexosRef.current?.uploadPendentes(tarefaId, processoIdParaSalvar);
        // Comentário obrigatório da mudança de situação → histórico do item
        if (situacaoMudou && comentarioSituacao.trim() && user?.id) {
          const { error: comErr } = await supabase.from("comentarios_tarefas").insert({
            tarefa_id: tarefaId,
            autor_id: user.id,
            conteudo: `[Situação: ${situacaoInicial} → ${situacao}] ${comentarioSituacao.trim()}`,
          });
          if (comErr) console.error("Falha ao gravar comentário da situação:", comErr);
        }
        // A coordenação do item é sempre a do usuário logado; nunca alterar a do processo.

        const responsaveisFinal = Array.from(new Set([...coordenadoresIds, ...responsaveisIds]));
        const envolvidosFinal = Array.from(new Set([...envolvidosFixosIds, ...envolvidosIds]));
        await sincronizarParticipantesTarefa(tarefaId, "tarefa_responsaveis", responsaveisFinal);
        await sincronizarParticipantesTarefa(tarefaId, "tarefa_envolvidos", envolvidosFinal);

        if (defaultTarefaRelacionadaId && user?.id && !prazo) {
          await supabase.from("tarefas_relacionadas").insert({
            tarefa_origem_id: defaultTarefaRelacionadaId,
            tarefa_relacionada_id: tarefaId,
            criado_por: user.id,
          });
        }

        // Vincular à publicação (se aplicável)
        if (publicacao?.id && !prazo) {
          try {
            const { vincularItemPublicacao } = await import("@/lib/vincularItemPublicacao");
            await vincularItemPublicacao(
              { id: tarefaId, tipo: "prazo" },
              { tipo: publicacao.tipo_origem, id: publicacao.id },
            );
          } catch (err) {
            console.warn("Falha ao vincular prazo à publicação", err);
            toast.error("O prazo foi salvo, mas não foi possível ligá-lo à publicação.");
          }
        }
      }

      // Invalidar caches de processos para que processos recém-criados/atualizados
      // pelo botão "Adicionar" da Análise DJEN apareçam na tela Processos sem refresh.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tarefas-processo"] }),
        queryClient.invalidateQueries({ queryKey: ["processo"] }),
      ]);
      // Listas grandes (publicações, processos, pastas): marcadas como
      // obsoletas sem esperar o recarregamento — atualizam em segundo plano.
      queryClient.invalidateQueries({ queryKey: ["publicacoes-unificadas"], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["publicacoes-djen-processo"], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["processos"], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["processos-paginados"], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["pastas"], refetchType: "none" });
      await invalidarItensAgenda(queryClient);
      await queryClient.invalidateQueries({ queryKey: ["prazo-defesa"] });


      const outroPrazoAntecipado = outroPrazoClickedRef.current && !prazo;
      if (outroPrazoAntecipado) { secondaryClickedRef.current = false; tertiaryClickedRef.current = false; }
      if (secondaryClickedRef.current) {
        try { await secondarySave?.onAfterSuccess(); }
        catch (err) { console.error("secondarySave.onAfterSuccess falhou:", err); }
        finally { secondaryClickedRef.current = false; }
      }
      // Se é um create novo e o consumidor forneceu onAfterCreate, avisa-o com
      // os metadados do prazo recém-criado. Deve rodar ANTES do tertiary para
      // que "Salvar e fechar" possa limpar corretamente o estado do wrapper.
      if (!prazo && tarefaId && onAfterCreate) {
        try { onAfterCreate({ id: tarefaId, titulo: (payload as any).titulo || "Prazo" }); }
        catch (err) { console.warn("onAfterCreate falhou:", err); }
      }
      const tertiaryWasClicked = tertiaryClickedRef.current;
      if (tertiaryWasClicked) {
        try { await tertiarySave?.onAfterSuccess(); }
        catch (err) { console.error("tertiarySave.onAfterSuccess falhou:", err); }
        finally { tertiaryClickedRef.current = false; }
      }
      // Se estamos no fluxo "criar múltiplos itens a partir da mesma publicação"
      // (Análise DJEN: onAfterCreate fornecido) e o usuário clicou no Salvar
      // primário — mantém o formulário aberto e reseta para novo cadastro.
      const outroPrazoClicado = outroPrazoClickedRef.current;
      outroPrazoClickedRef.current = false;
      const passo = decidirPassoPosSalvacaoPrazo({
        isNovo: !prazo,
        clicouOutroPrazo: outroPrazoClicado,
        clicouSalvarEFechar: tertiaryWasClicked,
        temAvisoDeCriacao: !!onAfterCreate,
      });
      if (passo === "continuar-aberto") {
        // Mantém processo, coordenação, pessoas e início; limpa o restante.
        setTitulo("");
        setEhDefesa(false);
        setPrazoDias(0);
        // A data do próximo prazo volta a ser o dia de referência da tela
        // (dataPadrao, no Painel de Controle) ou a data base (hoje ou a data
        // da publicação DJEN) — nunca fica em branco, para não atrasar o
        // próximo cadastro. "Editada manualmente" impede o efeito automático
        // de apagar esse valor antes de o usuário digitar os dias.
        setDataLimite(dataPadrao ? new Date(`${dataPadrao}T12:00:00`) : new Date(dataBase));
        setDataLimiteEditadaManualmente(true);
        setDataFatal(undefined);
        setObservacoes("");
        setRecorrenciaTipo("nenhuma"); setAjusteDiaUtil("nenhum");
        setRecorrenciaIntervalo(1);
        setRecorrenciaOcorrencias("");
        setRecorrenciaFim("");
        secondaryClickedRef.current = false;
        tertiaryClickedRef.current = false;
        toast.success("Prazo salvo! O formulário continua aberto para o próximo prazo.");
        setTimeout(() => {
          const form = document.getElementById("prazo-form-content");
          form?.querySelector<HTMLElement>(".overflow-y-auto")?.scrollTo({ top: 0, behavior: "smooth" });
          const campo = form?.querySelector<HTMLInputElement>("input#titulo, input[name='titulo']");
          campo?.focus();
        }, 50);
      } else if (passo === "continuar-publicacao") {
        toast.success("Prazo salvo. Você pode cadastrar outro item para esta publicação.");
        resetFormForNew();
      } else {
        // Mostra as datas que ficaram gravadas, para a pessoa conferir sem reabrir a ficha.
        if (datasAlteradas) toast.success(textoDatasGravadas("limite", dataLimiteFinal, dataFatalFinal), { duration: 8000 });
        onOpenChange(false);
      }
    } catch (error: any) {
      toast.error("Erro ao salvar prazo: " + error.message);
    }
  };

  // Trava anti-duplo-envio: dois cliques rápidos (ou clicar de novo porque a tela
  // demorou) criavam o mesmo item duas vezes; `isPending` só vale após o re-render.
  const envioEmAndamentoRef = useRef(false);
  const handleSubmitSeguro = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (envioEmAndamentoRef.current) return;
    envioEmAndamentoRef.current = true;
    try { await handleSubmit(e); } finally { envioEmAndamentoRef.current = false; }
  };


  const handleAlterarStatus = async (status: "pendente" | "cumprido" | "cancelado") => {
    if (!prazo?.id) return;
    await updatePrazo.mutateAsync({
      id: prazo.id,
      status: status as any,
      data_cumprimento: status === "cumprido" ? new Date().toISOString() : null,
    });
    onOpenChange(false);
  };

  const isLoading = createPrazo.isPending || updatePrazo.isPending;
  const hasPublicacao = !!publicacaoEfetiva;

  const FormContent = (
    <form id="prazo-form-content" onSubmit={handleSubmitSeguro} className={embedded ? "flex flex-col" : "flex flex-col h-full"}>
      <div className={embedded ? "p-5 space-y-4" : "flex-1 overflow-y-auto p-5 space-y-4"}>
        <AudienciasVinculadasPrazo prazoId={prazo?.id} />
        <div className={embedded ? "flex flex-wrap items-center justify-between gap-3" : "sticky -top-5 z-20 -mx-5 -mt-5 flex flex-wrap items-center justify-between gap-3 border-b bg-background px-5 py-3"}>
          <h3 className="shrink-0 text-sm font-bold uppercase tracking-wide text-foreground">
            Prazo
          </h3>
          {seletorTipo}
          <div className="ml-auto flex items-center gap-2">
            {!ocultarSituacao && (
            <>
            <Label className="text-xs text-muted-foreground">Situação</Label>
            <Select value={situacao} onValueChange={(v) => setSituacao(v as any)}>
              <SelectTrigger className="h-9 w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {situacoesDisponiveis("prazo", { podeGerenciar: podeCancelar, atual: situacao }).filter((s) => s.value === situacao || (situacaoAtiva(s.value) && podeUsarSituacao(s.value))).map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            </>
            )}
            {!ocultarSituacao && (
              <Button
                type="submit"
                form="prazo-form-content"
                size="sm"
                disabled={isLoading}
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Salvar
              </Button>
            )}
          {hasPublicacao ? (
            <BotaoPreencherIA
              conteudo={publicacaoEfetiva?.conteudo}
              tipoTarefa="PRAZO"
              processoNumero={publicacaoEfetiva?.processo_numero}
              dataPublicacao={publicacaoEfetiva?.data_publicacao}
              size="sm"
              onResultado={(resultado) => {
                if (resultado.titulo) setTitulo(resultado.titulo);
                if (resultado.observacoes) setObservacoes(resultado.observacoes);
                const dias = (resultado as any).dias_prazo as number | undefined;
                if (travarDatas) {
                  // usuário sem autorização não pode alterar prazos/datas
                } else if (dias && dias > 0) {
                  setPrazoDias(dias);
                  setPrazoUnidade("uteis");
                  setDataLimiteEditadaManualmente(false);
                } else if (resultado.data_vencimento) {
                  try {
                    setDataLimite(parseISO(resultado.data_vencimento));
                    setDataLimiteEditadaManualmente(true);
                  } catch {}
                }
              }}
            />
          ) : (
            <Tag className="h-4 w-4 text-muted-foreground" />
          )}
          </div>
        </div>

        {prazo?.id && <WorkflowEtapasDoItem itemId={prazo.id} />}
        {!ocultarSituacao && situacao !== situacaoInicial && (
          <div className="space-y-1.5 rounded-md border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
            {situacao === "reagendado" && (
              <div className="space-y-1.5 pb-2">
                <Label className="text-xs font-semibold">
                  Nova data do reagendamento (opcional)
                </Label>
                <Input
                  type="date"
                  value={novaDataReagendamento}
                  onChange={(e) => setNovaDataReagendamento(e.target.value)}
                  disabled={travarDatas}
                  title={travarDatas ? motivoBloqueio : undefined}
                  className="h-9 w-[180px] text-sm"
                />
                <p className="text-[11px] text-muted-foreground">
                  Se preenchido, o prazo será movido para esta data no painel. Se deixado em branco, permanece na data atual.
                </p>
              </div>
            )}

            <Label className="text-xs font-semibold">
              Comentário da mudança de situação{comentarioObrigatorio ? " (obrigatório)" : " (opcional)"}
            </Label>
            <Textarea
              value={comentarioSituacao}
              onChange={(e) => setComentarioSituacao(e.target.value)}
              placeholder="Explique o motivo da mudança de situação..."
              className="min-h-[64px] text-sm"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-sm">
              Título do prazo<span className="text-destructive">*</span>
            </Label>
            <div className="flex items-center gap-1.5">
              <EtiquetaPicker
                entidade="prazo"
                entidadeId={prazo?.id}
                coordenacaoId={coordenacaoId}
                compact
                onSelecaoLocalChange={prazo?.id ? undefined : (ids) => { etiquetasNovasRef.current = ids; }}
                processoId={processoIdEfetivo || null}
              />
              <ModeloTituloPicker
              tipo="prazo"
              coordenacaoId={coordenacaoId}
              onSelect={(m) => {
                modeloSelecionadoRef.current = m;
                aplicarPessoasModelo(m, setResponsaveisIds, setEnvolvidosIds);
                const anterior = modeloPadroesRef.current;
                const p = resolverPadroes(m, dataBase);
                setTitulo(m.titulo);
                const obsNova = p.observacoes || m.descricao || "";
                const obsAnterior = anterior?.observacoes || "";
                setObservacoes((prev) => {
                  const base = obsAnterior && prev.trim() === obsAnterior.trim() ? "" : prev;
                  return base.trim() ? base : obsNova;
                });
                modeloPadroesRef.current = { ...p, observacoes: obsNova };
                if (travarDatas) return;
                // Prazo pré-programado no modelo: aplica sempre a partir da data base
                // (data da publicação vinculada; senão hoje), inclusive em edição.
                const dias = p.prazo_dias ? Number(p.prazo_dias) : 0;
                const unidade = (p.prazo_unidade as Unidade) || prazoUnidade;
                if (dias > 0) {
                  setPrazoDias(dias);
                  setPrazoUnidade(unidade);
                  const calc = computeDataLimite(dataBase, dias, unidade, coordenacaoId);
                  if (calc) {
                    setDataLimite(calc);
                    setDataLimiteEditadaManualmente(true);
                  }
                } else if (p.data_limite) {
                  setDataLimite(new Date(`${p.data_limite}T12:00:00`));
                  setDataLimiteEditadaManualmente(true);
                } else if (anterior && (anterior.prazo_dias || anterior.data_limite)) {
                  // Modelo novo sem prazo: desfaz o prazo aplicado pelo modelo anterior
                  setPrazoDias(0);
                  setDataLimiteEditadaManualmente(false);
                }
                if (p.data_fatal) {
                  setDataFatal(new Date(`${p.data_fatal}T12:00:00`));
                } else if (anterior?.data_fatal) {
                  setDataFatal(null);
                }
              }}
              />
            </div>
          </div>
          <Input
            name="titulo"
            value={titulo}
            onChange={(e) => {
              const novoTitulo = e.target.value;
              setTitulo(novoTitulo);
              if (tituloContemDefesa(novoTitulo)) setEhDefesa(true);
            }}
            placeholder="Digite o título do prazo"
            className="h-10"
            autoFocus={!isMobile}
          />
        </div>

        <div className="flex items-center gap-3">
          <Label htmlFor="prazo-eh-defesa">É uma defesa?</Label>
          <Select value={ehDefesa ? "sim" : "nao"} onValueChange={v => setEhDefesa(v === "sim")}
            disabled={travarDatas || (precisaLerDefesa && (defesaSalva.isFetching || defesaSalva.isError || defesaSalva.data === undefined))}>
            <SelectTrigger id="prazo-eh-defesa" className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="nao">Não</SelectItem><SelectItem value="sim">Sim</SelectItem></SelectContent>
          </Select>
          {precisaLerDefesa && defesaSalva.isFetching && <span className="text-xs text-muted-foreground">Conferindo…</span>}
          {precisaLerDefesa && defesaSalva.isError && <Button type="button" variant="outline" onClick={() => void defesaSalva.refetch()}>Tentar conferir defesa</Button>}
        </div>

        {hasPublicacao && !hidePublicacaoCollapsible && (
          <PublicacaoVinculadaCollapsible publicacao={publicacaoEfetiva as any} />
        )}

        {!processoNaAba && !hasPublicacao && processoVinculado && (
          <div className="rounded-md border border-border bg-muted/40 p-3">
            <div className="flex items-start gap-2">
              <FileText className="mt-0.5 h-4 w-4 text-muted-foreground" />
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-medium text-muted-foreground">Processo vinculado</p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-sm font-semibold text-foreground break-all">
                    {processoVinculado.numero ? aplicarMascaraCnj(String(processoVinculado.numero)) : "—"}
                  </p>
                  {processoVinculado.id && (
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      className="h-6 px-1 text-xs"
                      title="Abrir em Processos e Casos"
                      onClick={() => {
                        onOpenChange(false);
                        navigate(`/processos/${processoVinculado.id}`);
                      }}
                    >
                      <ExternalLink className="mr-1 h-3 w-3" />
                      Ver processo
                    </Button>
                  )}
                  {processoVinculado.id && (
                    <ProcessoResumoInline processoId={String(processoVinculado.id)} />
                  )}
                </div>
                {(processoVinculado.reclamante || processoVinculado.autor || processoVinculado.reclamados || processoVinculado.requerido) && (
                  <p className="text-xs text-muted-foreground break-words">
                    {[processoVinculado.reclamante || processoVinculado.autor, processoVinculado.reclamados || processoVinculado.requerido]
                      .filter(Boolean)
                      .join(" X ")}
                  </p>
                )}
              </div>
              {podeVincularProcessoManual && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="ml-auto h-7 w-7 shrink-0"
                  title="Desvincular processo"
                  onClick={() => {
                    setProcessoManualId(null);
                    setResolvedProcessoId("");
                    setProcessoRemovido(true);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        )}

        {!processoNaAba && podeVincularProcessoManual && !processoIdEfetivo && (
          <div className="space-y-1.5">
            <SeletorTipoProcesso value={tipoProcessoBusca} onChange={setTipoProcessoBusca} />
            <Label className="text-sm">Processo (opcional)</Label>
            <div className="flex gap-2 min-w-0">
              <Input
                value={processoBuscaNumero}
                onChange={(e) => setProcessoBuscaNumero(formatarBuscaProcessoDigitacao(e.target.value, tipoProcessoBusca))}
                onBlur={(e) => setProcessoBuscaNumero(formatarBuscaProcessoAoSair(e.target.value, tipoProcessoBusca))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    buscarProcessoManual();
                  }
                }}
                placeholder={placeholderNumeroProcesso(tipoProcessoBusca)}
                className="h-10 flex-1 min-w-0 font-mono"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-10 w-10 shrink-0"
                onClick={buscarProcessoManual}
                disabled={buscandoProcesso}
                title="Buscar e vincular processo"
              >
                {buscandoProcesso ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Deixe em branco para criar o prazo sem processo vinculado.
            </p>
          </div>
        )}


        <div className={processoNaAba ? "grid grid-cols-1 gap-4 md:grid-cols-3" : "space-y-4"}>
        <div className={cn("space-y-1.5", processoNaAba && "md:order-1")}>
          <Label className="text-sm">Data base</Label>
          <Input
            type="date"
            value={dataBaseManual || format(dataBase, "yyyy-MM-dd")}
            disabled={travarDatas}
            title={travarDatas ? motivoBloqueio : undefined}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) return;
              setDataBaseManual(v);
              const [y, m, d] = v.split("-").map(Number);
              const base = new Date(y, m - 1, d, 12, 0, 0);
              const calc = computeDataLimite(base, prazoDias, prazoUnidade, coordenacaoId);
              const prevista = calc || base;
              setDataLimite(prevista);
              setDataLimiteEditadaManualmente(false);
              // Fatal: a do modelo quando ele definiu uma; senão, o próprio previsto.
              const p = modeloSelecionadoRef.current
                ? resolverPadroes(modeloSelecionadoRef.current, base)
                : null;
              const fatalModelo = p?.data_fatal || modeloPadroesRef.current?.data_fatal;
              setDataFatal(calcularDataFatal(base, prazoDias, prazoUnidade, coordenacaoId, fatalModelo));
            }}
            className="h-10"
          />
          <p className="text-xs text-muted-foreground">
            A data base calcula a data prevista e a fatal. Você ainda pode editar as duas.
          </p>
        </div>

        <div className={processoNaAba ? "contents" : "grid grid-cols-2 gap-4"}>
          <div className={cn("space-y-1.5", processoNaAba && "md:order-4")}>
            <Label className="text-sm">Prazo</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                min={0}
                value={prazoDias}
                disabled={travarDatas}
                title={travarDatas ? motivoBloqueio : undefined}
                onChange={(e) => {
                  const dias = parseInt(e.target.value || "0", 10);
                  setPrazoDias(dias);
                  { const c = computeDataLimite(dataBase, dias, prazoUnidade, coordenacaoId); if (prazo) setDataLimite(c); acompanharFatal(c); }
                  setDataLimiteEditadaManualmente(false);
                }}
                className="h-10 w-20"
              />
              <Select
                value={prazoUnidade}
                disabled={travarDatas}
                onValueChange={(v) => {
                  const unidade = v as Unidade;
                  setPrazoUnidade(unidade);
                  { const c = computeDataLimite(dataBase, prazoDias, unidade, coordenacaoId); if (prazo) setDataLimite(c); acompanharFatal(c); }
                  setDataLimiteEditadaManualmente(false);
                }}
              >
                <SelectTrigger className="h-10 flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="uteis">Dias úteis</SelectItem>
                  <SelectItem value="corridos">Dias corridos</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className={cn("space-y-1.5", processoNaAba && "md:order-2")}>
            <Label className="text-sm">
              Data limite<span className="text-destructive">*</span>
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  disabled={travarDatas}
                  title={travarDatas ? motivoBloqueio : undefined}
                  className={cn(
                    "h-10 w-full justify-start text-left font-normal",
                    !dataLimite && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dataLimite ? format(dataLimite, "dd/MM/yyyy", { locale: ptBR }) : "__/__/____"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={dataLimite}
                  onSelect={(d) => {
                    setDataLimite(d);
                    setDataLimiteEditadaManualmente(true);
                  }}
                  locale={ptBR}
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <div className={processoNaAba ? "contents" : "grid grid-cols-2 gap-4"}>
          <div className={cn("space-y-1.5", processoNaAba && "md:order-3")}>
            <Label className="text-sm flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
              Prazo Fatal
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  disabled={travarDatas}
                  title={travarDatas ? motivoBloqueio : undefined}
                  className={cn(
                    "h-10 w-full justify-start text-left font-normal",
                    !dataFatal && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dataFatal ? format(dataFatal, "dd/MM/yyyy", { locale: ptBR }) : "__/__/____"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={dataFatal}
                  onSelect={(d) => setDataFatal(d)}
                  locale={ptBR}
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
          </div>
          {precisaSelecionar && (
            <CoordenacaoSelect
 delegacao
              autoSelect={!prazo}
              value={coordenacaoId}
              onChange={setCoordenacaoId}
              className={cn("space-y-1.5", processoNaAba && "md:order-5")}
            />
          )}
        </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm">
            Responsáveis ou envolvidos<span className="text-destructive">*</span>
          </Label>
          <PeoplePicker
            coordenacaoId={coordenacaoId || null}
            selectedIds={responsaveisIds}
            onChange={setResponsaveisIds}
            placeholder="Adicionar responsável"
            emptyLabel="Nenhum responsável selecionado"
            lockedIds={coordenadoresIds}
          />
          {coordenadoresIds.length > 0 && (
            <p className="text-[11px] text-muted-foreground">
              Responsáveis fixos configurados para Prazo não podem ser removidos.
            </p>
          )}
          {!mostrarEnvolvidos && (
            <button
              type="button"
              onClick={() => setMostrarEnvolvidos(true)}
              className="text-xs text-primary hover:underline"
            >
              + Envolver mais pessoas
            </button>
          )}
        </div>

        {mostrarEnvolvidos && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-sm">Envolvidos (acompanham)</Label>
              {envolvidosFixosIds.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  setMostrarEnvolvidos(false);
                  setEnvolvidosIds([]);
                }}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Ocultar
              </button>
              )}
            </div>
            <PeoplePicker
              coordenacaoId={coordenacaoId || null}
              selectedIds={envolvidosIds}
              onChange={(ids) => setEnvolvidosIds(Array.from(new Set([...envolvidosFixosIds, ...ids])))}
              placeholder="Adicionar envolvido"
              emptyLabel="Apenas para acompanhamento"
              icon="users"
              lockedIds={envolvidosFixosIds}
            />
            {envolvidosFixosIds.length > 0 && (
              <p className="text-[11px] text-muted-foreground">
                Envolvidos fixos configurados para Prazo não podem ser removidos.
              </p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label className="text-sm">Observações</Label>
          <Textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            placeholder="Digite observações sobre o prazo"
            rows={4}
          />
        </div>

        <ItemAbas
          ref={anexosRef}
          tipo="prazo"
          tipoComentario="tarefa"
          itemId={prazo?.id}
          processoId={processoIdEfetivo}
        />
        <LembretePersonalizadoCard controle={lembrete} />
        <AlertasConfigCard />

        {/* Recorrência */}
        <div className="rounded-md border p-3 space-y-3">
          <Label className="text-sm font-medium">Recorrência</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Frequência</Label>
              <Select
                value={recorrenciaTipo}
                disabled={travarDatas}
                onValueChange={(v) => {
                  setRecorrenciaTipo(v);
                  setRecorrenciaIntervalo(1);
                }}
              >
                <SelectTrigger className="mt-1 h-10" title={travarDatas ? motivoBloqueio : undefined}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhuma">Não se repete</SelectItem>
                  <SelectItem value="daily">Dias corridos</SelectItem>
                  <SelectItem value="weekdays">Dias úteis (Seg–Sex)</SelectItem>
                  <SelectItem value="weekly">Semanalmente</SelectItem>
                  <SelectItem value="monthly">Mensalmente</SelectItem>
                  <SelectItem value="yearly">Anualmente</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {recorrenciaTipo === "monthly" && (
            <div className="rounded-md border border-dashed p-2 space-y-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={ajusteDiaUtil !== "nenhum"} onChange={(e) => mudarAjusteDiaUtil(e.target.checked ? "antes" : "nenhum")} />
                Somente em dias úteis
              </label>
              {ajusteDiaUtil !== "nenhum" && (
                <Select value={ajusteDiaUtil} onValueChange={(v) => mudarAjusteDiaUtil(v as AjusteDiaUtil)}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="antes">Fim de semana/feriado: antecipar para o dia útil anterior</SelectItem>
                    <SelectItem value="depois">Fim de semana/feriado: adiar para o próximo dia útil</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
          )}
          {recorrenciaTipo !== "nenhuma" && (
              <div>
                <Label className="text-xs text-muted-foreground">Quantas vezes deve aparecer?</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="Ex.: 9"
                  value={recorrenciaOcorrencias}
                  disabled={travarDatas}
                  title={travarDatas ? motivoBloqueio : undefined}
                  onChange={(e) => {
                    const v = e.target.value;
                    setRecorrenciaOcorrencias(v);
                    const n = parseInt(v);
                    if (n && n > 0 && dataLimite) {
                      const base = dataLimite;
                      const offset = n - 1;
                      let fim = base;
                      if (recorrenciaTipo === "daily") fim = addDays(base, offset);
                      else if (recorrenciaTipo === "weekdays") {
                        let count = 0;
                        fim = base;
                        while (count < offset) {
                          fim = addDays(fim, 1);
                          const dow = fim.getDay();
                          if (dow !== 0 && dow !== 6) count++;
                        }
                      } else if (recorrenciaTipo === "weekly") fim = addWeeks(base, offset);
                      else if (recorrenciaTipo === "monthly") fim = addMonths(base, offset);
                      else if (recorrenciaTipo === "yearly") fim = addYears(base, offset);
                      setRecorrenciaFim(format(fim, "yyyy-MM-dd"));
                    }
                  }}
                  className="mt-1 h-10"
                />
              </div>
            )}
          </div>
          {recorrenciaTipo !== "nenhuma" && (
            <div>
              <Label className="text-xs text-muted-foreground">Ou até a data <span className="text-destructive">*</span> (obrigatório com repetição)</Label>
              <Input
                type="date"
                value={recorrenciaFim}
                onChange={(e) => {
                  setRecorrenciaFim(e.target.value);
                  setRecorrenciaOcorrencias("");
                }}
                disabled={travarDatas}
                className="mt-1 h-10"
              />
            </div>
          )}
        </div>


      </div>

         {confirmacaoDatas && (
          <ConfirmacaoDatasAlerta
            texto={confirmacaoDatas.texto}
            tentouFechar={datasPendentes.tentouFechar}
            onVoltar={() => { setConfirmacaoDatas(null); toast.dismiss("confirmacao-datas"); toast.dismiss("datas-nao-salvas"); }}
            onConfirmar={() => { const c = confirmacaoDatas!; datasConfirmadasRef.current = c.chave; setConfirmacaoDatas(null); toast.dismiss("confirmacao-datas"); toast.dismiss("datas-nao-salvas"); c.reenviar(); }}
            onFecharSemSalvar={datasPendentes.fecharSemSalvar}
          />
        )}
      {ocultarSituacao && prazo?.id && (
       <div className="flex justify-end gap-2 px-5 py-3 border-t bg-muted/30">
         <Button
           type="submit"
           disabled={isLoading}
           onClick={() => { secondaryClickedRef.current = false; tertiaryClickedRef.current = false; outroPrazoClickedRef.current = false; }}
         >
           {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
           Salvar alterações da série
         </Button>
       </div>
      )}
      {!ocultarSituacao && (
       <div className="flex justify-end gap-2 px-5 py-3 border-t bg-muted/30">
         <Button type="button" variant="ghost" onClick={datasPendentes.pedirFechar}>
           Cancelar
         </Button>
         {prazo?.id && prazo.status !== "pendente" && (
           <Button type="button" variant="outline" onClick={() => handleAlterarStatus("pendente")} disabled={isLoading}>
             Reabrir
           </Button>
         )}
         <Button
           type="submit"
           disabled={isLoading}
            onClick={() => { secondaryClickedRef.current = false; tertiaryClickedRef.current = false; outroPrazoClickedRef.current = false; }}
         >
           {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
           Salvar
         </Button>
         {!prazo?.id && (
           <Button
             type="submit"
             variant="outline"
             disabled={isLoading}
             data-acao="outro-prazo"
             onClick={() => { secondaryClickedRef.current = false; tertiaryClickedRef.current = false; outroPrazoClickedRef.current = true; }}
           >
             {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
             Salvar e agendar outro prazo
           </Button>
         )}
         {secondarySave && !prazo?.id && (
           <Button
             type="submit"
             variant="secondary"
             disabled={isLoading}
             onClick={() => { secondaryClickedRef.current = true; tertiaryClickedRef.current = false; outroPrazoClickedRef.current = false; }}
           >
             {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
             {secondarySave.label}
           </Button>
         )}
         {tertiarySave && !prazo?.id && (
           <Button
             type="submit"
             variant="secondary"
             disabled={isLoading}
             onClick={() => { secondaryClickedRef.current = false; tertiaryClickedRef.current = true; outroPrazoClickedRef.current = false; }}
           >
             {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
             {tertiarySave.label}
           </Button>
         )}
       </div>
       )}
    </form>
  );

  if (inline) {
    return <div className={embedded ? "w-full flex flex-col bg-background" : "h-full w-full flex flex-col bg-background overflow-hidden"}>{FormContent}</div>;
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(o) : datasPendentes.pedirFechar())}>
      <DialogContent
        className={cn(
          "p-0 gap-0 overflow-hidden flex flex-col",
          "sm:max-w-[720px] max-h-[92vh]"
        )}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Prazo</DialogTitle>
        </DialogHeader>
        {FormContent}
      </DialogContent>
    </Dialog>
  );
}