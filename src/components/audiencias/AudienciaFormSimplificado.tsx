import { useLembretePersonalizado } from "@/hooks/useLembretePersonalizado";
import { LembretePersonalizadoCard } from "@/components/shared/LembretePersonalizadoCard";
import { PrazosVinculadosAudiencia, type PrazosAudienciaHandle } from "./PrazosVinculadosAudiencia";
import { WorkflowsVinculadosAudiencia, type WorkflowsAudienciaHandle } from "./WorkflowsVinculadosAudiencia";
import { preservarDataAudiencia } from "@/lib/preservarDataAudiencia";
import { sincronizarParticipantesTarefa } from "@/lib/sincronizarParticipantesTarefa";
import { somenteCamposAlterados } from "@/lib/somenteCamposAlterados";
import { useCoordenacaoPadrao } from "@/hooks/useCoordenacaoPadrao";
import { ehDataPassada, avisoSeDataPassada } from "@/lib/dataPassada";
import { invalidarItensAgenda } from "@/lib/invalidarItensAgenda";
import { situacoesDisponiveis } from "@/constants/situacoesItem";
import { usePermissoesSituacao } from "@/hooks/usePermissoesSituacao";
import { ModeloTituloPicker } from "@/components/modelos/ModeloTituloPicker";
import { aplicarPessoasModelo } from "@/lib/pessoasModelo";
import {
  aplicarPadroesEmObjeto,
  resolverPadroes,
  resolverPrazoModelo,
} from "@/lib/aplicarPadroesModelo";
import { usePodeCancelarItens } from "@/hooks/usePodeCancelarItens";
import { useIsMobile } from "@/hooks/use-mobile";
import { useState, useEffect, useRef } from "react";
import { EtiquetaPicker } from "@/components/etiquetas/EtiquetaPicker";
import { aplicarEtiquetasNovoItem } from "@/hooks/useEtiquetas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AutoResizeTextarea } from "@/components/ui/auto-resize-textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Search, Tag } from "lucide-react";
import { toast } from "sonner";
import { useAudienciasDetectadas, NovaAudiencia } from "@/hooks/useAudienciasDetectadas";
import { PeoplePicker } from "@/components/shared/PeoplePicker";
import { useCoordenadoresDaCoordenacao, useEnvolvidosFixosDaCoordenacao } from "@/hooks/useCoordenadoresDaCoordenacao";
import { supabase } from "@/integrations/supabase/client";
import { formatProcessoNumero } from "@/lib/utils";
import { SeletorTipoProcesso } from "@/components/shared/SeletorTipoProcesso";
import {
  formatarBuscaProcessoAoSair,
  formatarBuscaProcessoDigitacao,
  placeholderNumeroProcesso,
  tipoProcessoNumeroValido,
  variantesBuscaNumeroProcesso,
  type TipoProcessoNumero,
} from "@/lib/tipoProcessoNumero";
import { useCoordenacoesDoUsuario } from "@/hooks/useCoordenacoesDoUsuario";
import { CoordenacaoSelect } from "@/components/shared/CoordenacaoSelect";
import { AlertasConfigCard } from "@/components/shared/AlertasConfigCard";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { mensagemPessoasObrigatorias } from "@/lib/pessoasAtividadeObrigatoria";

import { ItemComentarios } from "@/components/comum/ItemComentarios";
import { ItemAnexos, type ItemAnexosHandle } from "@/components/comum/ItemAnexos";
import { AudienciaPublicacaoVinculada } from "@/components/shared/AudienciaPublicacaoVinculada";
import { VincularAudienciaAnterior } from "./VincularAudienciaAnterior";

type Props = {
  defaultProcessoNumero?: string;
  defaultProcessoId?: string;
  /** Coordenação herdada do contexto (ex.: pasta do processo). */
  defaultCoordenacaoId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
  hideTitleHeader?: boolean;
  showProcessoField?: boolean;
  defaultTitulo?: string;
  defaultObservacoes?: string;
  defaultDataAudiencia?: string;
  publicacaoId?: string;
  publicacaoTipoOrigem?: "termo" | "processo" | "descartada" | "datajud";
  publicacaoConteudo?: string;
  /** Data da publicação vinculada — usada como base do prazo programado nos modelos */
  publicacaoDataBase?: string | null;
  secondarySave?: {
    label: string;
    onAfterSuccess: () => Promise<void> | void;
  };
  tertiarySave?: {
    label: string;
    onAfterSuccess: () => Promise<void> | void;
  };
  onAfterCreate?: (info: { id: string; titulo: string }) => void;
  resolveProcessoBeforeSubmit?: () => Promise<{ id: string; numero: string } | null>;
  audienciaParaEditar?: any | null;
  invalidateKey?: unknown[];
};

const empty = {
  titulo: "",
  data_audiencia: "",
  hora: "",
  hora_fim: "",
  alerta_valor: 0,
  alerta_unidade: "horas_antes",
  forum: "",
  sala_forum: "",
  local_audiencia: "",
  modalidade: "",
  observacoes: "",
  vara_camara: "",
  comarca: "",
  polo_ativo: "",
  cliente: "",
  terceirizado: "",
  preposto: "",
  testemunhas: "",
};


export function AudienciaFormSimplificado({
  defaultProcessoNumero,
  defaultProcessoId,
  defaultCoordenacaoId,
  onSuccess,
  onCancel,
  hideTitleHeader,
  showProcessoField = true,
  defaultTitulo,
  defaultObservacoes,
  defaultDataAudiencia,
  publicacaoId,
  publicacaoTipoOrigem,
  publicacaoConteudo,
  publicacaoDataBase,
  secondarySave,
  tertiarySave,
  onAfterCreate,
  resolveProcessoBeforeSubmit,
  audienciaParaEditar,
  invalidateKey,
}: Props) {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { criarAudiencia } = useAudienciasDetectadas({}, { avisarCriacao: false });
  const isEditing = !!audienciaParaEditar?.id;
  const secondaryClickedRef = useRef(false);
  const etiquetasNovasRef = useRef<string[]>([]);
  const anexosRef = useRef<ItemAnexosHandle>(null);
  const prazosRef = useRef<PrazosAudienciaHandle>(null);
  const workflowsRef = useRef<WorkflowsAudienciaHandle>(null);
  const audienciaSalvaRef = useRef<{ id: string; titulo: string } | null>(null);
  const tertiaryClickedRef = useRef(false);
  const {
    precisaSelecionar,
    unicaCoordenacaoId,
    isAdmin: isAdminCoord,
    coordenacoes: coordenacoesDoUsuario,
  } = useCoordenacoesDoUsuario();
  const toDateInput = (value?: string | null) => value ? value.slice(0, 10) : "";
  const toTimeInput = (value?: string | null) => value ? value.slice(0, 5) : "";
  const [form, setForm] = useState({
    ...empty,
    titulo: audienciaParaEditar?.titulo ?? audienciaParaEditar?.tipo_audiencia ?? defaultTitulo ?? "",
    observacoes: audienciaParaEditar?.observacoes ?? defaultObservacoes ?? "",
    data_audiencia: toDateInput(audienciaParaEditar?.data_audiencia) || defaultDataAudiencia || "",
    hora: toTimeInput(audienciaParaEditar?.hora),
    hora_fim: toTimeInput(audienciaParaEditar?.hora_fim),
    forum: audienciaParaEditar?.forum ?? "",
    sala_forum: audienciaParaEditar?.sala_forum ?? "",
    local_audiencia: audienciaParaEditar?.local_audiencia ?? "",
    modalidade: audienciaParaEditar?.modalidade ?? "",
    vara_camara: audienciaParaEditar?.vara_camara ?? "",
    comarca: audienciaParaEditar?.comarca ?? "",
    polo_ativo: audienciaParaEditar?.polo_ativo ?? "",
    cliente: audienciaParaEditar?.cliente ?? "",
    terceirizado: audienciaParaEditar?.terceirizado ?? "",
    preposto: audienciaParaEditar?.preposto ?? "",
    testemunhas: audienciaParaEditar?.testemunhas ?? "",
  });

  const [situacao, setSituacao] = useState<string>(audienciaParaEditar?.status ?? "pendente");
  const situacaoInicial = audienciaParaEditar?.status ?? "pendente";
  const [comentarioSituacao, setComentarioSituacao] = useState("");
  const { user } = useAuth();

  // Reagendamento: nova data obrigatória para a audiência mudar de dia no painel
  const [novaDataReagendamento, setNovaDataReagendamento] = useState<string>("");
  const { podeCancelar } = usePodeCancelarItens();
  const [processoNumero, setProcessoNumero] = useState(
    audienciaParaEditar?.processo_numero
      ? formatProcessoNumero(audienciaParaEditar.processo_numero)
      : defaultProcessoNumero ? formatProcessoNumero(defaultProcessoNumero) : ""
  );
  const [processoId, setProcessoId] = useState<string | undefined>(audienciaParaEditar?.processo_id ?? defaultProcessoId);
  const [tipoProcessoBusca, setTipoProcessoBusca] = useState<TipoProcessoNumero>("judicial");
  const [responsaveisIds, setResponsaveisIds] = useState<string[]>([]);
  const [originadaDe, setOriginadaDe] = useState<string>(
    (audienciaParaEditar as any)?.originada_de ?? "",
  );
  const [envolvidosIds, setEnvolvidosIds] = useState<string[]>([]);
  // O campo de envolvidos fica sempre visível (junto com os responsáveis)
  const [mostrarEnvolvidos, setMostrarEnvolvidos] = useState(true);
  /** Padrões aplicados pelo último modelo escolhido (para limpar ao trocar) */
  const modeloPadroesRef = useRef<Record<string, string> | null>(null);
  const [coordenacaoId, setCoordenacaoId] = useState<string>(
    audienciaParaEditar?.coordenacao_id ?? ""
  );

  // Item novo: já vem com a coordenação padrão do usuário, sem esperar a lista.
  const { data: coordPadraoNovo } = useCoordenacaoPadrao();
  useEffect(() => {
    if (!isEditing && !coordenacaoId && coordPadraoNovo) setCoordenacaoId(coordPadraoNovo);
  }, [isEditing, coordenacaoId, coordPadraoNovo]);
  const { data: coordenadoresIds = [] } = useCoordenadoresDaCoordenacao(coordenacaoId || null, "AUDIÊNCIA");
  const { podeUsarSituacao, situacaoAtiva, comentarioObrigatorio } = usePermissoesSituacao(coordenacaoId || null, "AUDIÊNCIA");
  // Envolvidos fixos configurados na coordenação para este tipo
  const { data: envolvidosFixosIds = [] } = useEnvolvidosFixosDaCoordenacao(coordenacaoId || null, "AUDIÊNCIA");
  useEffect(() => {
    if (envolvidosFixosIds.length === 0) return;
    const faltando = envolvidosFixosIds.filter((id) => !envolvidosIds.includes(id));
    if (faltando.length === 0) return;
    setMostrarEnvolvidos(true);
    setEnvolvidosIds((prev) => Array.from(new Set([...prev, ...envolvidosFixosIds])));
  }, [JSON.stringify(envolvidosFixosIds), JSON.stringify(envolvidosIds)]);
  useEffect(() => {
    if (coordenadoresIds.length === 0) return;
    const faltando = coordenadoresIds.filter((id) => !responsaveisIds.includes(id));
    if (faltando.length === 0) return;
    setResponsaveisIds((prev) => Array.from(new Set([...prev, ...coordenadoresIds])));
  }, [JSON.stringify(coordenadoresIds), JSON.stringify(responsaveisIds)]);
  const lembrete = useLembretePersonalizado("audiencias_detectadas", audienciaParaEditar?.id, true, novaDataReagendamento || form.data_audiencia, coordenacaoId);
  const [buscando, setBuscando] = useState(false);
  const autoBuscaRef = useRef(false);

  useEffect(() => {
    if (!audienciaParaEditar) return;
    setForm({
      ...empty,
      titulo: audienciaParaEditar.titulo ?? audienciaParaEditar.tipo_audiencia ?? "",
      observacoes: audienciaParaEditar.observacoes ?? "",
      data_audiencia: toDateInput(audienciaParaEditar.data_audiencia),
      hora: toTimeInput(audienciaParaEditar.hora),
      hora_fim: toTimeInput(audienciaParaEditar.hora_fim),
      forum: audienciaParaEditar.forum ?? "",
      sala_forum: audienciaParaEditar.sala_forum ?? "",
      local_audiencia: audienciaParaEditar.local_audiencia ?? "",
      modalidade: audienciaParaEditar.modalidade ?? "",
      vara_camara: audienciaParaEditar.vara_camara ?? "",
      comarca: audienciaParaEditar.comarca ?? "",
      polo_ativo: audienciaParaEditar.polo_ativo ?? "",
      cliente: audienciaParaEditar.cliente ?? "",
      terceirizado: audienciaParaEditar.terceirizado ?? "",
      preposto: audienciaParaEditar.preposto ?? "",
      testemunhas: audienciaParaEditar.testemunhas ?? "",
    });

    setSituacao(audienciaParaEditar.status ?? "pendente");
    setProcessoNumero(audienciaParaEditar.processo_numero ? formatProcessoNumero(audienciaParaEditar.processo_numero) : "");
    setProcessoId(audienciaParaEditar.processo_id ?? undefined);
    setCoordenacaoId(audienciaParaEditar.coordenacao_id ?? "");
  }, [audienciaParaEditar]);

  useEffect(() => {
    if (!audienciaParaEditar?.id) return;
    let cancelled = false;
    const carregarVinculos = async () => {
      const [{ data: advogados }, { data: envolvidos }] = await Promise.all([
        supabase.from("audiencias_advogados").select("advogado_id").eq("audiencia_id", audienciaParaEditar.id),
        supabase.from("audiencia_envolvidos").select("usuario_id").eq("audiencia_id", audienciaParaEditar.id),
      ]);
      if (cancelled) return;
      setResponsaveisIds((advogados || []).map((a: any) => a.advogado_id).filter(Boolean));
      const envolvidosIdsCarregados = (envolvidos || []).map((e: any) => e.usuario_id).filter(Boolean);
      setEnvolvidosIds(envolvidosIdsCarregados);
      setMostrarEnvolvidos(envolvidosIdsCarregados.length > 0);
    };
    carregarVinculos();
    return () => { cancelled = true; };
  }, [audienciaParaEditar?.id]);

  useEffect(() => {
    if (!coordenacaoId && unicaCoordenacaoId) {
      setCoordenacaoId(unicaCoordenacaoId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unicaCoordenacaoId]);

  // Segurança de escopo: a coordenação herdada do processo pode pertencer a outra
  // equipe (processos são compartilhados). O item deve nascer na coordenação do
  // próprio usuário — nunca em uma coordenação da qual ele não participa.
  useEffect(() => {
    if (isEditing || isAdminCoord) return;
    if (coordenacoesDoUsuario.length === 0 || !coordenacaoId) return;
    const permitida = coordenacoesDoUsuario.some((c) => c.id === coordenacaoId);
    if (!permitida) setCoordenacaoId(unicaCoordenacaoId ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coordenacaoId, isAdminCoord, isEditing, JSON.stringify(coordenacoesDoUsuario), unicaCoordenacaoId]);

  // A coordenação nunca é herdada do processo/pasta: usa sempre a do usuário logado
  // (e, com mais de uma, exige escolha explícita no select).

  const set = (field: keyof typeof empty, v: any) =>
    setForm((p) => ({ ...p, [field]: v }));

  const buscarProcesso = async (numero: string, withToast = true) => {
    setBuscando(true);
    try {
      const candidatos = variantesBuscaNumeroProcesso(numero, tipoProcessoBusca);
      const orExpr = candidatos.map((c) => `numero.ilike.%${c}%`).join(",");
      const { data } = await supabase
        .from("processos")
        .select("id, numero, vara, comarca, coordenacao_id, tipo_processo")
        .or(orExpr)
        .limit(1)
        .maybeSingle();
      if (!data) {
        if (withToast) toast.error("Processo não encontrado");
        return;
      }
      setProcessoNumero(formatarBuscaProcessoAoSair(data.numero ?? numero, tipoProcessoBusca));
      setProcessoId(data.id);
      if (tipoProcessoNumeroValido(data.tipo_processo)) setTipoProcessoBusca(data.tipo_processo);
      if (withToast) toast.success("Processo encontrado");
    } finally {
      setBuscando(false);
    }
  };

  useEffect(() => {
    // Quando já temos o id do processo (aberto dentro da pasta), NÃO buscamos por
    // número: o mesmo número pode existir em outra coordenação e o vínculo iria
    // para a pasta errada. Apenas herdamos a coordenação do processo informado.
    const processoIdInicial = defaultProcessoId || audienciaParaEditar?.processo_id;
    if (processoIdInicial && !autoBuscaRef.current) {
      autoBuscaRef.current = true;
      (async () => {
        const { data } = await supabase
          .from("processos")
          .select("id, numero, coordenacao_id, tipo_processo")
          .eq("id", processoIdInicial)
          .maybeSingle();
        if (!data) return;
        setProcessoId(data.id);
        setProcessoNumero(data.numero ?? defaultProcessoNumero ?? "");
        if (tipoProcessoNumeroValido(data.tipo_processo)) setTipoProcessoBusca(data.tipo_processo);
      })();
      return;
    }
    if (defaultProcessoNumero && !autoBuscaRef.current) {
      autoBuscaRef.current = true;
      buscarProcesso(defaultProcessoNumero, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultProcessoNumero, defaultProcessoId, audienciaParaEditar?.processo_id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
    if (audienciaSalvaRef.current) {
      const salva = audienciaSalvaRef.current;
      await prazosRef.current?.salvar(salva.id);
      await workflowsRef.current?.salvar(salva.id);
      await invalidarItensAgenda(queryClient);
      audienciaSalvaRef.current = null;
      prazosRef.current?.limpar();
      workflowsRef.current?.limpar();
      onAfterCreate?.(salva);
      setForm({ ...empty });
      setResponsaveisIds([]);
      setEnvolvidosIds([]);
      if (secondaryClickedRef.current) { await secondarySave?.onAfterSuccess(); secondaryClickedRef.current = false; }
      const fechar = tertiaryClickedRef.current;
      if (fechar) { await tertiarySave?.onAfterSuccess(); tertiaryClickedRef.current = false; }
      toast.success("Audiência e vínculos salvos.");
      if (!onAfterCreate || fechar) onSuccess?.();
      return;
    }
    if (!form.titulo.trim()) {
      toast.error("Informe o título da audiência");
      return;
    }
    if (!form.data_audiencia) {
      toast.error("Informe a data");
      return;
    }
    if (!isEditing) {
      const aviso = avisoSeDataPassada([form.data_audiencia]);
      if (aviso) toast.warning(aviso);
    }
    const situacaoMudou = isEditing && situacao !== situacaoInicial;
    if (situacaoMudou && comentarioObrigatorio && !comentarioSituacao.trim()) {
      toast.error("O comentário da mudança de situação é obrigatório.");
      return;
    }

    const reagendando = situacao === "reagendado" && situacao !== situacaoInicial;
    // Se o usuário não informar nova data, mantém a data atual — o item continua
    // visível no calendário/painel apenas com a situação alterada.
    const dataAudienciaFinal = reagendando && novaDataReagendamento
      ? novaDataReagendamento
      : form.data_audiencia;

    const erroPessoas = mensagemPessoasObrigatorias(
      [...coordenadoresIds, ...responsaveisIds],
      [...envolvidosFixosIds, ...envolvidosIds],
    );
    if (erroPessoas) {
      toast.error(erroPessoas, {
        description: "Escolha ao menos uma pessoa em Responsáveis ou Envolvidos, no final do formulário.",
      });
      return;
    }
    if (precisaSelecionar && !coordenacaoId) {
      toast.error("Selecione a coordenação", {
        description: "Campo obrigatório: 'Coordenação', no início do formulário.",
      });
      return;
    }

    let processoIdParaSalvar = processoId;
    let processoNumeroParaSalvar = processoNumero;
    // Garante que o processo vinculado realmente existe (evita erro de chave
    // estrangeira que fazia o "Salvar" falhar sem salvar nada).
    if (processoIdParaSalvar) {
      const { data: procExiste } = await supabase
        .from("processos")
        .select("id, numero")
        .eq("id", processoIdParaSalvar)
        .maybeSingle();
      if (!procExiste) {
        processoIdParaSalvar = undefined;
        toast.warning("Processo vinculado não encontrado", {
          description: "A audiência será salva sem o vínculo com o processo.",
        });
      }
    }
    if (resolveProcessoBeforeSubmit) {
      try {
        const proc = await resolveProcessoBeforeSubmit();
        if (proc?.id) {
          processoIdParaSalvar = proc.id;
          processoNumeroParaSalvar = formatProcessoNumero(proc.numero);
          setProcessoId(proc.id);
          setProcessoNumero(formatProcessoNumero(proc.numero));
        }
      } catch (err: any) {
        toast.error("Erro ao vincular processo da publicação: " + (err?.message || err));
        return;
      }
    }

    // Reagendamento para uma data em que o processo JÁ tem audiência (ex.: criada
    // a partir da publicação): não move esta para lá — evita duplicata. Mantém a
    // data original como histórico "Reagendado" e liga a existente a esta.
    let dataAudienciaUsar = dataAudienciaFinal;
    let existenteNaNovaData: string | null = null;
    if (isEditing && reagendando && novaDataReagendamento && processoIdParaSalvar) {
      const { data: existentes } = await supabase
        .from("audiencias_detectadas")
        .select("id, status")
        .eq("processo_id", processoIdParaSalvar)
        .neq("id", audienciaParaEditar.id)
        .gte("data_audiencia", `${novaDataReagendamento}T00:00:00-03:00`)
        .lte("data_audiencia", `${novaDataReagendamento}T23:59:59-03:00`);
      const ativa = (existentes || []).find(
        (a: any) => !["cancelado", "cancelado_oculto"].includes(String(a.status || "")),
      );
      if (ativa) {
        const dataBr = novaDataReagendamento.split("-").reverse().join("/");
        const ok = window.confirm(
          `Já existe audiência deste processo em ${dataBr}.\n\nDeseja apenas marcar esta como reagendada (mantendo a data original) e ligá-la à audiência existente?\n\nCancelar = não salvar.`,
        );
        if (!ok) return;
        dataAudienciaUsar = form.data_audiencia;
        existenteNaNovaData = ativa.id;
      }
    }

    // Aviso de audiência já cadastrada no mesmo processo, dia e horário.
    if (!isEditing && (processoIdParaSalvar || processoNumeroParaSalvar) && dataAudienciaUsar) {
      const dia = String(dataAudienciaUsar).slice(0, 10);
      let q: any = (supabase as any)
        .from("audiencias_detectadas")
        .select("id, hora, data_audiencia, created_at, status")
        .gte("data_audiencia", `${dia}T00:00:00-03:00`)
        .lte("data_audiencia", `${dia}T23:59:59-03:00`)
        .neq("status", "cancelado");
      q = processoIdParaSalvar ? q.eq("processo_id", processoIdParaSalvar) : q.eq("processo_numero", processoNumeroParaSalvar);
      const { data: mesmas } = await q;
      const horaNova = (form.hora || "").slice(0, 5);
      const horaDe = (a: any) =>
        (a.hora || "").slice(0, 5) ||
        new Date(a.data_audiencia).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
      const iguais = ((mesmas as any[]) || []).filter((a) => !horaNova || horaDe(a) === horaNova);
      if (iguais.length > 0) {
        const quando = iguais
          .map((a) => new Date(a.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }))
          .join(", ");
        const ok = window.confirm(
          `Já existe ${iguais.length > 1 ? iguais.length + " audiências cadastradas" : "uma audiência cadastrada"} neste processo em ${dia.split("-").reverse().join("/")}${horaNova ? " às " + horaNova : ""} (cadastro em ${quando}).\n\nDeseja cadastrar mesmo assim?`,
        );
        if (!ok) return;
      }
    }

    const payload: NovaAudiencia = {
      ...await lembrete.campos(),
      processo_id: processoIdParaSalvar,
      processo_numero: processoNumeroParaSalvar || "",
      titulo: form.titulo.trim(),
      data_audiencia: dataAudienciaUsar,
      hora: form.hora || undefined,

      hora_fim: form.hora_fim || undefined,
      alerta_valor: form.alerta_valor > 0 ? Number(form.alerta_valor) : undefined,
      alerta_unidade: form.alerta_valor > 0 ? form.alerta_unidade : undefined,
      forum: form.forum || undefined,
      sala_forum: form.sala_forum || undefined,
      local_audiencia: form.local_audiencia || undefined,
      modalidade: form.modalidade || undefined,
      observacoes: form.observacoes || undefined,
      vara_camara: form.vara_camara || undefined,
      comarca: form.comarca || undefined,
      polo_ativo: form.polo_ativo || undefined,
      cliente: form.cliente || undefined,
      terceirizado: form.terceirizado || undefined,
      preposto: form.preposto || undefined,
      testemunhas: form.testemunhas || undefined,

      status: situacao,
      advogados_ids: Array.from(new Set([...coordenadoresIds, ...responsaveisIds])),
      envolvidos_ids: Array.from(new Set([...envolvidosFixosIds, ...envolvidosIds])),
      coordenacao_id: coordenacaoId || undefined,
      // Vínculo com a publicação DJEN que originou a audiência
      // IMPORTANTE: a origem deve permanecer "manual" (regra de segurança da
      // tabela só aceita "manual" ou "detectado"); o vínculo com a publicação
      // é registrado em publicacao_id e nas tabelas de junção.
      origem: undefined,
      originada_de: originadaDe || undefined,
      publicacao_id: publicacaoId && publicacaoTipoOrigem === "termo" ? publicacaoId : undefined,
      conteudo_publicacao: publicacaoConteudo || undefined,
    };

    if (isEditing) {
      const hora = payload.hora_brasilia || payload.hora || "12:00";
      const dataAudienciaISO = `${payload.data_audiencia}T${hora}:00-03:00`;
      const { advogados_ids, envolvidos_ids, ...dadosAudiencia } = payload;
      const { data: original } = await supabase
        .from("audiencias_detectadas")
        .select("*")
        .eq("id", audienciaParaEditar.id)
        .maybeSingle();
      const completo: Record<string, any> = {
        ...dadosAudiencia,
        processo_id: dadosAudiencia.processo_id || (original as any)?.processo_id || null,
        data_audiencia: preservarDataAudiencia(dataAudienciaISO, original as any, hora),
        status: situacao,
        tipo_audiencia: form.titulo.trim(),
      };
      const alterado = somenteCamposAlterados(completo, original as any);
      const { error } = await supabase
        .from("audiencias_detectadas")
        .update((Object.keys(alterado).length ? alterado : { status: situacao }) as any)
        .eq("id", audienciaParaEditar.id);
      if (error) throw error;
      if (existenteNaNovaData) {
        await supabase
          .from("audiencias_detectadas")
          .update({ originada_de: audienciaParaEditar.id } as any)
          .eq("id", existenteNaNovaData)
          .is("originada_de", null);
      }


      await sincronizarParticipantesTarefa(audienciaParaEditar.id, "audiencias_advogados", advogados_ids || []);

      await sincronizarParticipantesTarefa(audienciaParaEditar.id, "audiencia_envolvidos", envolvidos_ids || []);

      await anexosRef.current?.uploadPendentes(audienciaParaEditar.id, dadosAudiencia.processo_id || null);
      if (situacaoMudou && comentarioSituacao.trim() && user?.id) {
        const { error: errComentario } = await supabase.from("comentarios_audiencias").insert({
          audiencia_id: audienciaParaEditar.id,
          autor_id: user.id,
          conteudo: `[Situação: ${situacaoInicial} → ${situacao}] ${comentarioSituacao.trim()}`,
        } as any);
        if (errComentario) console.error("Falha ao gravar comentário da situação:", errComentario);
        setComentarioSituacao("");
      }
      await prazosRef.current?.salvar(audienciaParaEditar.id);
      await workflowsRef.current?.salvar(audienciaParaEditar.id);
      await invalidarItensAgenda(queryClient, invalidateKey ? [invalidateKey] : []);
      toast.success("Audiência atualizada com sucesso!");

    } else {
      const criada: any = await criarAudiencia.mutateAsync(payload);
      if (criada?.id) audienciaSalvaRef.current = { id: criada.id, titulo: payload.titulo || "Audiência" };
      await aplicarEtiquetasNovoItem("audiencia", criada?.id, etiquetasNovasRef.current);
      // Vincular à publicação via tabela de junção correta conforme origem
      if (criada?.id && publicacaoId && publicacaoTipoOrigem) {
        try {
          if (publicacaoTipoOrigem === "termo") {
            await supabase
              .from("audiencias_publicacoes")
              .insert({ audiencia_id: criada.id, publicacao_id: publicacaoId });
          } else if (publicacaoTipoOrigem === "processo") {
            await supabase
              .from("audiencias_publicacoes_processos")
              .insert({ audiencia_id: criada.id, publicacao_processo_id: publicacaoId });
          } else if (publicacaoTipoOrigem === "descartada") {
            await supabase
              .from("audiencias_publicacoes_descartadas")
              .insert({ audiencia_id: criada.id, publicacao_descartada_id: publicacaoId });
          }
        } catch (err) {
          console.warn("Falha ao vincular audiência à publicação:", err);
        }
      }
      if (criada?.id) await prazosRef.current?.salvar(criada.id);
      if (criada?.id) await workflowsRef.current?.salvar(criada.id);
      audienciaSalvaRef.current = null;
      prazosRef.current?.limpar();
      workflowsRef.current?.limpar();
      if (criada?.id && onAfterCreate) {
        try { onAfterCreate({ id: criada.id, titulo: payload.titulo || "Audiência" }); }
        catch (err) { console.warn("onAfterCreate falhou:", err); }
      }
      if (criada?.id) {
        await anexosRef.current?.uploadPendentes(criada.id, payload.processo_id || null);
      }
    }
    if (!isEditing) toast.success("Audiência e vínculos salvos.");
    setForm({ ...empty });
    setResponsaveisIds([]);
    setEnvolvidosIds([]);
    setMostrarEnvolvidos(false);
    if (secondaryClickedRef.current) {
      try { await secondarySave?.onAfterSuccess(); }
      catch (err) { console.error("secondarySave.onAfterSuccess falhou:", err); }
      finally { secondaryClickedRef.current = false; }
    }
    const tertiaryWasClicked = tertiaryClickedRef.current;
    if (tertiaryWasClicked) {
      try { await tertiarySave?.onAfterSuccess(); }
      catch (err) { console.error("tertiarySave.onAfterSuccess falhou:", err); }
      finally { tertiaryClickedRef.current = false; }
    }
    // Análise DJEN: se onAfterCreate foi fornecido e o usuário clicou no Salvar
    // primário (não em "Salvar e fechar"), mantém o form aberto para novo cadastro.
    const manterAbertoParaNovo = !isEditing && !!onAfterCreate && !tertiaryWasClicked;
    if (!manterAbertoParaNovo) {
      onSuccess?.();
    } else {
      toast.success("Audiência salva. Você pode cadastrar outro item para esta publicação.");
    }
    } catch (err: any) {
      console.error("[AudienciaFormSimplificado] falha ao salvar:", err);
      toast.error(audienciaSalvaRef.current ? "Audiência salva, mas os vínculos não foram concluídos. Clique em Salvar para tentar novamente, sem duplicar a audiência." : "Não foi possível salvar a audiência", {
        description: err?.message || String(err),
      });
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


  return (
    <form onSubmit={handleSubmitSeguro} className="space-y-4">
      {isEditing && situacao !== situacaoInicial && (
        <div className="space-y-1.5 rounded-md border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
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
      {situacao === "reagendado" && situacao !== situacaoInicial && (

        <div className="space-y-1.5 rounded-md border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
          <Label className="text-xs font-semibold">
            Nova data do reagendamento (opcional)
          </Label>
          <Input
            type="date"
            value={novaDataReagendamento}
            onChange={(e) => setNovaDataReagendamento(e.target.value)}
            className="h-9 w-[180px] text-sm"
          />
          <p className="text-[11px] text-muted-foreground">
            Se preenchido, a audiência será movida para esta data no painel. Se deixado em branco, permanece na data atual.
          </p>
        </div>
      )}

      {!hideTitleHeader && (
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-sm font-bold uppercase tracking-wide text-foreground flex items-center gap-2">
            <Tag className="h-4 w-4 text-muted-foreground" />
            Audiência
          </h3>
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground">Situação</Label>
            <Select value={situacao} onValueChange={setSituacao}>
              <SelectTrigger className="h-9 w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {situacoesDisponiveis("audiencia", { podeGerenciar: podeCancelar, atual: situacao }).filter((s) => s.value === situacao || (situacaoAtiva(s.value) && podeUsarSituacao(s.value))).map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="submit"
              size="sm"
              disabled={criarAudiencia.isPending}
              onClick={(e) => { secondaryClickedRef.current = false; tertiaryClickedRef.current = false; handleSubmitSeguro(e as any); }}
            >
              {criarAudiencia.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Salvar
            </Button>
            {secondarySave && (
              <Button
                type="submit"
                size="sm"
                variant="secondary"
                disabled={criarAudiencia.isPending}
                onClick={(e) => { secondaryClickedRef.current = true; tertiaryClickedRef.current = false; handleSubmitSeguro(e as any); }}
              >
                {criarAudiencia.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {secondarySave.label}
              </Button>
            )}
            {tertiarySave && !isEditing && (
              <Button
                type="submit"
                size="sm"
                variant="secondary"
                disabled={criarAudiencia.isPending}
                onClick={(e) => { secondaryClickedRef.current = false; tertiaryClickedRef.current = true; handleSubmitSeguro(e as any); }}
              >
                {criarAudiencia.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {tertiarySave.label}
              </Button>
            )}
          </div>
        </div>
      )}

      {isEditing && <AudienciaPublicacaoVinculada audienciaId={audienciaParaEditar?.id} />}

      <div className="space-y-1.5">
        <Label className="text-sm">
          Título da audiência<span className="text-destructive">*</span>
        </Label>
        <div className="mb-1 flex justify-end items-center gap-1.5">
          <EtiquetaPicker
            entidade="audiencia"
            entidadeId={audienciaParaEditar?.id}
            coordenacaoId={coordenacaoId || null}
            compact
            onSelecaoLocalChange={isEditing ? undefined : (ids) => { etiquetasNovasRef.current = ids; }}
            processoId={processoId || null}
          />
          <ModeloTituloPicker
            tipo="audiencia"
            coordenacaoId={coordenacaoId}
            onSelect={(m) => {
                aplicarPessoasModelo(m, setResponsaveisIds, setEnvolvidosIds);
              const anterior = modeloPadroesRef.current || {};
              const p = resolverPadroes(m);
              const prazoCalculado = resolverPrazoModelo(m, publicacaoDataBase || null);
              set("titulo", m.titulo);
              setForm((prev) => {
                const next: any = aplicarPadroesEmObjeto(prev as any, anterior, p, {
                  ignorar: (k) => k === "titulo",
                });
                if (m.descricao && !String(next.observacoes ?? "").trim()) {
                  next.observacoes = m.descricao;
                }
                if (prazoCalculado) next.data_audiencia = prazoCalculado;
                return next;
              });
              modeloPadroesRef.current = {
                ...p,
                ...(prazoCalculado ? { data_audiencia: prazoCalculado } : {}),
              };
            }}
          />
        </div>
        <AutoResizeTextarea
          value={form.titulo}
          onChange={(e) => set("titulo", e.target.value)}
          placeholder="Digite o título da audiência"
          autoFocus={!isMobile}
        />
      </div>

      {precisaSelecionar && (
        <CoordenacaoSelect
 delegacao
              autoSelect={!isEditing}
          value={coordenacaoId}
          onChange={setCoordenacaoId}
          required
        />
      )}

      {showProcessoField && (
        <div className="space-y-1.5">
          <SeletorTipoProcesso value={tipoProcessoBusca} onChange={setTipoProcessoBusca} />
          <Label className="text-sm">Processo</Label>
          <div className="flex gap-2 min-w-0">
            <Input
              value={processoNumero}
              onChange={(e) => setProcessoNumero(formatarBuscaProcessoDigitacao(e.target.value, tipoProcessoBusca))}
              onBlur={(e) => setProcessoNumero(formatarBuscaProcessoAoSair(e.target.value, tipoProcessoBusca))}
              placeholder={placeholderNumeroProcesso(tipoProcessoBusca)}
              className="h-10 flex-1 min-w-0 font-mono"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10 shrink-0"
              onClick={() => processoNumero && buscarProcesso(processoNumero, true)}
              disabled={buscando}
              title="Buscar processo"
            >
              {buscando ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-12 gap-3">
        <div className="col-span-6 space-y-1.5">
          <Label className="text-sm">
            Data<span className="text-destructive">*</span>
          </Label>
          <Input
            type="date"
            value={form.data_audiencia}
            onChange={(e) => set("data_audiencia", e.target.value)}
            className="h-10"
          />
        </div>
        <div className="col-span-3 space-y-1.5">
          <Label className="text-sm">Início</Label>
          <Input
            type="time"
            value={form.hora}
            onChange={(e) => set("hora", e.target.value)}
            className="h-10"
          />
        </div>
        <div className="col-span-3 space-y-1.5">
          <Label className="text-sm">Até</Label>
          <Input
            type="time"
            value={form.hora_fim}
            onChange={(e) => set("hora_fim", e.target.value)}
            className="h-10"
          />
        </div>
      </div>

      <LembretePersonalizadoCard controle={lembrete} />
      <AlertasConfigCard />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-sm">Fórum</Label>
          <Input
            value={form.forum}
            onChange={(e) => set("forum", e.target.value)}
            className="h-10"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm">Sala do fórum</Label>
          <Input
            value={form.sala_forum}
            onChange={(e) => set("sala_forum", e.target.value)}
            className="h-10"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-sm">Vara / Câmara / Turma</Label>
          <Input
            value={form.vara_camara}
            onChange={(e) => set("vara_camara", e.target.value)}
            className="h-10"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm">Comarca</Label>
          <Input
            value={form.comarca}
            onChange={(e) => set("comarca", e.target.value)}
            className="h-10"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label className="text-sm">Polo ativo</Label>
          <Input
            value={form.polo_ativo}
            onChange={(e) => set("polo_ativo", e.target.value)}
            className="h-10"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm">Cliente</Label>
          <Input
            value={form.cliente}
            onChange={(e) => set("cliente", e.target.value)}
            className="h-10"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm">Terceirizada</Label>
          <Input
            value={form.terceirizado}
            onChange={(e) => set("terceirizado", e.target.value)}
            className="h-10"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-sm">Preposto(s)</Label>
          <Textarea
            value={form.preposto}
            onChange={(e) => set("preposto", e.target.value)}
            placeholder="Nome do preposto (separe por vírgula se houver mais de um)"
            rows={2}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm">Testemunha(s)</Label>
          <Textarea
            value={form.testemunhas}
            onChange={(e) => set("testemunhas", e.target.value)}
            placeholder="Nome das testemunhas (separe por vírgula)"
            rows={2}
          />
        </div>
      </div>



      <div className="space-y-1.5">
        <Label className="text-sm">Endereço ou local</Label>
        <Input
          value={form.local_audiencia}
          onChange={(e) => set("local_audiencia", e.target.value)}
          className="h-10"
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm">Modalidade</Label>
        <Select
          value={form.modalidade || ""}
          onValueChange={(v) => set("modalidade", v)}
        >
          <SelectTrigger className="h-10 max-w-xs">
            <SelectValue placeholder="Selecione" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Presencial">Presencial</SelectItem>
            <SelectItem value="Virtual">Virtual</SelectItem>
            <SelectItem value="Híbrida">Híbrida</SelectItem>
          </SelectContent>
        </Select>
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
            Responsáveis fixos configurados para Audiência não podem ser removidos.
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
              Envolvidos fixos configurados para Audiência não podem ser removidos.
            </p>
          )}
        </div>
      )}

      <PrazosVinculadosAudiencia ref={prazosRef} audienciaId={audienciaParaEditar?.id} processoId={processoId} coordenacaoId={coordenacaoId} />

      <WorkflowsVinculadosAudiencia ref={workflowsRef} audienciaId={audienciaParaEditar?.id} processoId={processoId} processoNumero={processoNumero} coordenacaoId={coordenacaoId} />

      <VincularAudienciaAnterior
        processoId={processoId}
        processoNumero={processoNumero}
        audienciaId={audienciaParaEditar?.id ?? null}
        value={originadaDe}
        onChange={setOriginadaDe}
      />

      <div className="space-y-1.5">
        <Label className="text-sm">Observações</Label>
        <Textarea
          value={form.observacoes}
          onChange={(e) => set("observacoes", e.target.value)}
          placeholder="Digite observações sobre a audiência"
          rows={4}
        />
      </div>

      <ItemAnexos
        ref={anexosRef}
        tipo="audiencia"
        itemId={audienciaParaEditar?.id}
        processoId={audienciaParaEditar?.processo_id || defaultProcessoId || null}
      />

      <ItemComentarios tipo="audiencia" itemId={audienciaParaEditar?.id} />

      <div className="flex justify-end gap-2 pt-2 border-t">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button
          type="submit"
          disabled={criarAudiencia.isPending}
          onClick={() => { secondaryClickedRef.current = false; tertiaryClickedRef.current = false; }}
        >
          {criarAudiencia.isPending && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          Salvar
        </Button>
        {secondarySave && (
          <Button
            type="submit"
            variant="secondary"
            disabled={criarAudiencia.isPending}
            onClick={() => { secondaryClickedRef.current = true; tertiaryClickedRef.current = false; }}
          >
            {criarAudiencia.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            {secondarySave.label}
          </Button>
        )}
        {tertiarySave && !isEditing && (
          <Button
            type="submit"
            variant="secondary"
            disabled={criarAudiencia.isPending}
            onClick={() => { secondaryClickedRef.current = false; tertiaryClickedRef.current = true; }}
          >
            {criarAudiencia.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            {tertiarySave.label}
          </Button>
        )}
      </div>
    </form>
  );
}