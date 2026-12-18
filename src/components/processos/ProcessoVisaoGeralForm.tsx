import { RitoProcessualSelect } from "./RitoProcessualSelect";
import { SISTEMAS_JUDICIAIS } from "@/lib/projurisPlanilhaProcessos";
import { useState, useEffect, useMemo, forwardRef, useImperativeHandle, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { CorrigirNumeroProcessoSheet } from "./CorrigirNumeroProcessoSheet";
import { podeCorrigirNumeroProcesso } from "@/lib/podeCorrigirNumeroProcesso";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Save, Loader2, Sparkles, Copy, Bell, Users, Scale, FileText, Building2, DollarSign, Activity, Paperclip, Plus, Flame, ListTodo, Clock, CalendarDays, Gavel, CheckCircle, Pencil, Landmark } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CriarAudienciaProcessoDialog } from "@/components/audiencias/CriarAudienciaProcessoDialog";
import { EventoDialog } from "@/components/agenda/EventoDialog";
import { PrazoDialog } from "@/components/prazos/PrazoDialog";
import { NovaTarefaDialog } from "@/components/delegacao/NovaTarefaDialog";
import { SelecionarResponsaveisProcesso } from "./SelecionarResponsaveisProcesso";
import { MonitoramentoToggle } from "./MonitoramentoToggle";
import { AcompanhamentoEspecialToggle } from "./AcompanhamentoEspecialToggle";
import { UltimoSaneamentoProcesso } from "./saneamento/UltimoSaneamentoProcesso";
import { MonitoramentoDjenTermosProcesso } from "./MonitoramentoDjenTermosProcesso";
import { AVISO_CUSTO_SUPERIORES } from "@/lib/juditCusto";
import { motivoFalhaFuncao } from "@/lib/motivoFalhaFuncao";
import { PendenciasProcessoCard } from "./PendenciasProcessoCard";
import { DepositosRecursaisCard } from "./DepositosRecursaisCard";
import { CustasProcessuaisCard } from "./CustasProcessuaisCard";
import { TestemunhasSection } from "./TestemunhasSection";
import { EtiquetaPicker } from "@/components/etiquetas/EtiquetaPicker";
import type { NovoItemTipo } from "@/components/shared/NovoItemPanel";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { getJuditAttachmentDedupKey } from "@/lib/juditAnexosDedup";
import { extrairCamposDoJuditRaw, extrairStepsDoJuditRaw, extrairPartesDoJuditRaw } from "@/lib/juditRawCampos";
import { obterVariantesCnjBusca, mascararCnjDigitacao } from "@/utils/cnjMask";
import { ConverterCasoProcessoDialog, ehCasoSemProcesso } from "./ConverterCasoProcessoDialog";
import { CurrencyInputBRL } from "@/components/ui/currency-input-brl";
import { CoordenacoesResponsaveisPicker } from "@/components/processos/CoordenacoesResponsaveisPicker";
import { ClienteDialog } from "@/components/clientes/ClienteDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AssuntoPicker } from "@/components/processos/AssuntoPicker";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { ChevronsUpDown, Workflow as WorkflowIcon } from "lucide-react";
import { IniciarWorkflowDialog } from "@/components/workflow/IniciarWorkflowDialog";
import {
  Sheet as WorkflowSheet,
  SheetContent as WorkflowSheetContent,
  SheetDescription as WorkflowSheetDescription,
  SheetHeader as WorkflowSheetHeader,
  SheetTitle as WorkflowSheetTitle,
} from "@/components/ui/sheet";
import { garantirEtiquetaCliente } from "@/lib/etiquetaCliente";

// Rascunho do formulário no modo criação (/processos/novo). Mantém o que a
// Judit preencheu enquanto o usuário navega entre as abas da tela.
const DRAFT_KEY = "processo-novo-form-draft";

// Traduz erros do Postgres para mensagens úteis ao advogado.
function mensagemErroSalvar(err: any): string {
  const msg = String(err?.message || err || "");
  if (err?.code === "23505" || /duplicate key|processos_numero_uidx/i.test(msg)) {
    return "este número de processo já está cadastrado no sistema. Abra o processo existente para completar os dados.";
  }
  return msg;
}

interface Props {
  processo: any;
  audiencias?: any[];
  intimacoes?: any[];
  tarefas?: any[];
  movimentacoes?: any[];
  eventosAgenda?: any[];
  onNavigate?: (section: string) => void;
  onAddItem?: (tipo: NovoItemTipo) => void;
  /**
   * Notifica o container quando o usuário digita/atualiza o número do processo
   * (usado no modo "novo processo" para sincronizar `processo.numero` no pai,
   * habilitando a aba "Análise Judit" que depende desse campo).
   */
  onNumeroChange?: (numero: string) => void;
  /**
   * Modo "Novo Caso": o número do processo é opcional e pode ser incluído
   * depois. Ao salvar sem número, gravamos um identificador provisório
   * (`CASO-<timestamp>`) para satisfazer a coluna obrigatória `numero`.
   */
  modoCaso?: boolean;
  onJuditNovoPreenchido?: () => void;
  /**
   * Quando true, renderiza apenas o cabeçalho com a barra de ações Judit
   * (Sincronizar / Judit c/ anexos / Judit Interno / Análise Judit / Anexos
   * Judit / Salvar). Usado nas seções "analise-judit" e "anexos-judit" para
   * manter os botões sempre visíveis sem renderizar o formulário completo.
   */
  compact?: boolean;
  /**
   * Renderiza APENAS a barra de botões Judit (sem o formulário e sem o botão
   * Salvar). Útil para um toolbar global no topo da tela.
   */
  actionsOnly?: boolean;
  /**
   * Esconde os botões Judit (Sincronizar/Anexos/Interno/Análise) dentro do
   * formulário — usado quando esses botões já estão num toolbar superior.
   */
  hideJuditButtons?: boolean;
}

export type ProcessoVisaoGeralFormHandle = {
  save: (opts?: { silent?: boolean }) => Promise<void>;
  preencherFormularioJudit: (comAnexos?: boolean, presetData?: any) => Promise<void>;
};

// Lista de campos editáveis (whitelist) - todos da tabela processos
const FIELDS = [
  // Identificação
  "assunto", "tipo_processo", "rito_processual", "classe", "natureza", "area", "fase", "status",
  // Tribunal / órgão
  "tribunal", "justica", "instancia", "esfera", "sistema",
  "orgao_julgador", "vara", "comarca", "uf", "materia",
  // Partes
  "polo_ativo", "substituido_nome", "processo_coletivo_origem", "polo_passivo", "terceiro_envolvido", "reclamante", "reclamados", "pedidos",
  // Cliente
  "cliente_id", "nome_cliente_envolvido",
  // Importação Beatriz Costa
  "empresa_terceirizada", "processos_relacionados", "segredo_justica",
  // Datas
  "data_distribuicao", "data_recebimento", "data_citacao",
  // Financeiro / contingenciais
  "valor_causa", "valor_condenacao", "valor_provisionado",
  "ativo_passivo", "responsabilidade_tipo", "risco_atual", "probabilidade", "risco",
  "funcao", "advogado_externo",
  // Pastas
  "pasta_fisica", "pasta_cliente",
  // Coordenação
  "coordenacao_id",
  // Descrição e observação jurídica
  "descricao", "observacao_advogado",
  // Encerramento
  "motivo_encerramento",
  "impactante",
] as const;

const NUMERIC_FIELDS = new Set(["valor_causa", "valor_condenacao", "valor_provisionado"]);
const BOOLEAN_FIELDS = new Set(["segredo_justica"]);
const DATE_FIELDS = new Set(["data_distribuicao", "data_recebimento", "data_citacao"]);

function FormField({
  label,
  children,
  className,
}: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      <Label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">{label}</Label>
      {children}
    </div>
  );
}

function SectionHeader({ icon: Icon, title }: { icon: any; title: string }) {
  return (
    <div className="flex items-center gap-2 pt-1 pb-2 mb-3 border-b">
      <Icon className="w-4 h-4 text-primary" />
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
    </div>
  );
}

export const ProcessoVisaoGeralForm = forwardRef<ProcessoVisaoGeralFormHandle, Props>(function ProcessoVisaoGeralForm({
  processo,
  audiencias = [],
  intimacoes = [],
  tarefas = [],
  movimentacoes = [],
  eventosAgenda = [],
  onNavigate,
  onAddItem,
  compact = false,
  actionsOnly = false,
  hideJuditButtons = false,
  onNumeroChange,
  modoCaso = false,
  onJuditNovoPreenchido,
}, ref) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // Modo criação: quando o processo ainda não tem id, `handleSave` faz INSERT
  // e redireciona para a URL do novo processo.
  const isNovo = !processo?.id;
  const [etiquetasNovo, setEtiquetasNovo] = useState<string[]>([]);
  const [form, setForm] = useState<Record<string, any>>({});
  const [responsaveis, setResponsaveis] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [converterCasoOpen, setConverterCasoOpen] = useState(false);
  // Data/hora do encerramento preenchida automaticamente pelo sistema.
  // Para processos encerrados antes da regra automática, usa data_encerramento
  // (meio-dia) como fallback editável, permitindo ao usuário informar o horário.
  const resolveEncerradoEmInicial = (): string | null => {
    const dh = (processo as any)?.data_hora_encerramento;
    if (dh) return dh;
    const d = (processo as any)?.data_encerramento;
    if (d) return `${String(d).slice(0, 10)}T12:00:00.000Z`;
    return null;
  };
  const [encerradoEm, setEncerradoEm] = useState<string | null>(resolveEncerradoEmInicial());
  useEffect(() => {
    setEncerradoEm(resolveEncerradoEmInicial());
  }, [(processo as any)?.id, (processo as any)?.data_hora_encerramento, (processo as any)?.data_encerramento]);
  const [syncing, setSyncing] = useState(false);
  const [syncingAnexos, setSyncingAnexos] = useState(false);
  const [syncingInterno, setSyncingInterno] = useState(false);
  const [confirmarSuperiores, setConfirmarSuperiores] = useState(false);
  const [comAnexosJudit, setComAnexosJudit] = useState(false);
  const [juditNovoCardVisible, setJuditNovoCardVisible] = useState(false);
  // Diálogo "número já cadastrado" (modo criação)
  const [processoExistente, setProcessoExistente] = useState<any>(null);
  const [adotandoExistente, setAdotandoExistente] = useState(false);
  const [criarAudienciaOpen, setCriarAudienciaOpen] = useState(false);
  const [novaTarefaOpen, setNovaTarefaOpen] = useState(false);
  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [novoEventoOpen, setNovoEventoOpen] = useState(false);
  const [novoPrazoOpen, setNovoPrazoOpen] = useState(false);
  const { user } = useAuth();
  const { isAdmin: isUserAdmin, isAdminOrCoordinator: podeUsarAnexosJudit, role: roleUsuario, cargos: cargosUsuario } = useUserRole();
  const [corrigirNumeroAberto, setCorrigirNumeroAberto] = useState(false);
  const [numeroCorrigido, setNumeroCorrigido] = useState<string | null>(null);
  const { data: membrosCoordenacoes = [] } = useQuery({
    queryKey: ["membros-coordenacoes-processo-adicionar", user?.id],
    queryFn: async () => {
      if (!user?.id) return [] as string[];
      const { data, error } = await supabase
        .from("membros_coordenacao")
        .select("coordenacao_id")
        .eq("usuario_id", user.id);
      if (error) throw error;
      return (data || []).map((m: any) => m.coordenacao_id as string);
    },
    enabled: !!user?.id && !isUserAdmin,
  });
  const { data: coordenacoesTarefa = [] } = useQuery({
    queryKey: ["coordenacoes-basico-rpc-form"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("listar_coordenacoes_basico" as any);
      if (error) throw error;
      return (data as any[]) || [];
    },
  });
  // Criação de tarefa a partir do processo mantém só as coordenações do usuário.
  const { data: coordenacoesMinhas = [] } = useQuery({
    queryKey: ["coordenacoes-processo-adicionar", isUserAdmin, membrosCoordenacoes],
    queryFn: async () => {
      let query = supabase.from("coordenacoes").select("id, nome, area").order("nome");
      if (!isUserAdmin) query = query.in("id", membrosCoordenacoes);
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    enabled: isUserAdmin || membrosCoordenacoes.length > 0,
  });
  const { data: clientesLista = [] } = useQuery({
    queryKey: ["clientes-select-processo"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("id, nome")
        .order("nome");
      if (error) throw error;
      return data || [];
    },
  });
  // Dialog de cadastro/edição rápida de cliente (usado na seção Partes)
  const [clienteDialogOpen, setClienteDialogOpen] = useState(false);
  const [clienteEmEdicao, setClienteEmEdicao] = useState<any>(null);
  const [clienteBuscaOpen, setClienteBuscaOpen] = useState(false);
  const clienteSelecionadoNome = useMemo(
    () => (clientesLista as any[]).find((c) => c.id === form?.cliente_id)?.nome || "",
    [clientesLista, form?.cliente_id],
  );
  // Campos preenchidos pela Judit nesta sessão (para destacar em verde)
  const [juditSessionFields, setJuditSessionFields] = useState<Set<string>>(new Set());
  // Último payload Judit desta sessão. No modo criação não existe `processo.id`,
  // então os andamentos/partes só podem ser gravados depois do INSERT (ou ao
  // adotar um processo já existente).
  const [juditPayloadPendente, setJuditPayloadPendente] = useState<any>(null);
  // Contador ao vivo (segundos decorridos) durante a busca Judit — mesma
  // experiência da tela de Distribuição TST: o usuário vê que algo está
  // acontecendo e não pensa que travou.
  const [juditElapsed, setJuditElapsed] = useState(0);
  const juditBusy = syncing || syncingAnexos || syncingInterno;
  useEffect(() => {
    if (!juditBusy) { setJuditElapsed(0); return; }
    const start = Date.now();
    const id = window.setInterval(() => setJuditElapsed(Math.floor((Date.now() - start) / 1000)), 500);
    return () => window.clearInterval(id);
  }, [juditBusy]);
  // Progresso "suave" 0→95% enquanto aguardamos a Judit (a API não devolve
  // progresso real). Vai para 100% quando termina.
  const juditProgress = juditBusy
    ? Math.min(95, Math.round((1 - Math.exp(-juditElapsed / 12)) * 100))
    : 0;

  // Inicializa form quando processo carregar/trocar
  useEffect(() => {
    if (!processo?.id && !isNovo) return;
    const next: Record<string, any> = {};
    next.numero = (processo as any)?.numero ?? "";
    for (const f of FIELDS) {
      next[f] = BOOLEAN_FIELDS.has(f)
        ? Boolean((processo as any)?.[f])
        : ((processo as any)?.[f] ?? "");
    }
    setForm(next);
    // Recupera campos preenchidos pela Judit em sessões anteriores para
    // manter o destaque verde mesmo após sair e voltar.
    const persisted = (processo as any)?.judit_campos;
    if (Array.isArray(persisted)) {
      setJuditSessionFields(new Set(persisted.filter((s: any) => typeof s === "string")));
    } else {
      setJuditSessionFields(new Set());
    }
    // Modo criação: nada é gravado no banco até o usuário salvar, então
    // restauramos o rascunho (inclusive o que a Judit trouxe) para que a
    // navegação entre abas (Pasta, Andamentos...) não apague o formulário.
    if (isNovo) {
      try {
        const raw = sessionStorage.getItem(DRAFT_KEY);
        if (raw) {
          const draft = JSON.parse(raw);
          if (draft?.form && typeof draft.form === "object") {
            setForm({ ...next, ...draft.form });
          }
          if (Array.isArray(draft?.juditFields)) {
            setJuditSessionFields(new Set(draft.juditFields.filter((s: any) => typeof s === "string")));
          }
        }
      } catch { /* rascunho inválido: ignora */ }
    }
  }, [processo?.id, processo?.updated_at, isNovo]);

  // Salva o rascunho do modo criação a cada alteração do formulário.
  useEffect(() => {
    if (!isNovo) return;
    if (!form || Object.keys(form).length === 0) return;
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ form, juditFields: Array.from(juditSessionFields) }),
      );
    } catch { /* storage cheio: ignora */ }
  }, [isNovo, form, juditSessionFields]);

  // Acompanhamento Especial escolhido antes do primeiro Salvar (modo criação).
  const acompNovoRef = useRef<Record<string, unknown>>({});
  const update = (field: string, value: any) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const getNumeroProcessoAtual = () => {
    const numeroRaw = String(form.numero || processo?.numero || "").trim();
    const cnjMatch = numeroRaw.match(/\d{7}-?\d{2}\.?\d{4}\.?\d\.?\d{2}\.?\d{4}/);
    return cnjMatch ? cnjMatch[0] : numeroRaw;
  };

  /**
   * Procura um processo já cadastrado com o mesmo número (comparando as
   * variantes com/sem máscara). Usado no modo criação para evitar o erro de
   * chave duplicada do índice único global de número.
   */
  const buscarProcessoPorNumero = async (numero: string) => {
    const variantes = obterVariantesCnjBusca(numero);
    if (variantes.length === 0) return null;
    const { data, error } = await supabase
      .from("processos")
      .select("id, numero, coordenacao_id, created_at")
      .in("numero", variantes)
      .limit(1);
    if (error) return null;
    return data && data.length > 0 ? data[0] : null;
  };

  /**
   * "Abrir e completar o processo existente": grava no processo já cadastrado
   * apenas os campos que estão vazios lá, preservando tudo o que já existe, e
   * navega para ele.
   */
  const adotarProcessoExistente = async () => {
    if (!processoExistente?.id) return;
    setAdotandoExistente(true);
    try {
      const { data: atual, error: errAtual } = await supabase
        .from("processos")
        .select("*")
        .eq("id", processoExistente.id)
        .single();
      if (errAtual) throw errAtual;

      const patch: Record<string, any> = {};
      for (const f of FIELDS) {
        if (BOOLEAN_FIELDS.has(f)) continue;
        const atualVal = (atual as any)?.[f];
        const vazioNoBanco = atualVal === null || atualVal === undefined || atualVal === "";
        if (!vazioNoBanco) continue;
        const novoVal = form[f];
        if (novoVal === "" || novoVal === null || novoVal === undefined) continue;
        patch[f] = NUMERIC_FIELDS.has(f) ? Number(novoVal) : novoVal;
      }

      if (Object.keys(patch).length > 0) {
        const { error } = await supabase
          .from("processos")
          .update(patch as any)
          .eq("id", processoExistente.id);
        if (error) throw error;
      }

      // Andamentos/partes recuperados da Judit antes do processo existir no
      // formulário só podem ser gravados agora que temos um processo_id.
      if (juditPayloadPendente) {
        const { data: userData } = await supabase.auth.getUser();
        await persistirMovimentacoesJudit(processoExistente.id, juditPayloadPendente);
        await persistirPartesJudit(processoExistente.id, juditPayloadPendente, userData?.user?.id || null);
        setJuditPayloadPendente(null);
      }

      try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignora */ }
      await queryClient.invalidateQueries({ queryKey: ["processos"] });
      await queryClient.invalidateQueries({ queryKey: ["processo"] });
      toast.success(
        Object.keys(patch).length > 0
          ? `Processo existente completado (${Object.keys(patch).length} campo(s) preenchido(s)).`
          : "Processo existente aberto — nenhum campo vazio para completar.",
      );
      const destino = processoExistente.id;
      setProcessoExistente(null);
      navigate(`/processos/${destino}`, { replace: true });
    } catch (e: any) {
      toast.error("Falha ao completar o processo existente: " + mensagemErroSalvar(e));
    } finally {
      setAdotandoExistente(false);
    }
  };

  const handleSave = async (opts?: { silent?: boolean }) => {
    const silent = !!opts?.silent;
    if (form.status === "encerrado" && !String(form.motivo_encerramento || "").trim()) {
      if (!silent) toast.error("Informe o motivo do encerramento antes de salvar.");
      return;
    }
    // Validação mínima para criação
    if (isNovo) {
      // O número/identificador NÃO é obrigatório — quando em branco, o sistema
      // gera um identificador interno único (SEM-NUMERO-<timestamp>) para
      // satisfazer a coluna `numero` (NOT NULL) e o índice único global.
      if (!String(form.area || "").trim()) {
        if (!silent) toast.error("Selecione a área do processo antes de salvar.");
        return;
      }
    }
    setSaving(true);
    try {
      const payload: Record<string, any> = {};
      for (const f of FIELDS) {
        const v = form[f];
        if (BOOLEAN_FIELDS.has(f)) {
          payload[f] = Boolean(v);
        } else if (NUMERIC_FIELDS.has(f)) {
          payload[f] = v === "" || v == null ? null : Number(v);
        } else {
          payload[f] = v === "" || v == null ? null : v;
        }
      }

      // Encerramento: o sistema registra automaticamente a data/hora em que o
      // contrato passou para "Encerrado" (e limpa quando volta a ficar ativo).
      let novoEncerradoEm: string | null = encerradoEm;
      if (form.status === "encerrado") {
        if (!novoEncerradoEm) novoEncerradoEm = new Date().toISOString();
        payload.data_hora_encerramento = novoEncerradoEm;
        payload.data_encerramento = novoEncerradoEm.slice(0, 10);
      } else {
        novoEncerradoEm = null;
        payload.data_hora_encerramento = null;
      }



      if (isNovo) {
        // Modo criação: INSERT e redireciona para a página do novo processo.
        const numeroInformado = String(form.numero || "").trim();
        // Quando em branco, gera um identificador interno único — a coluna
        // `numero` é NOT NULL e tem índice único global.
        payload.numero = numeroInformado || `SEM-NUMERO-${Date.now()}`;

        // Antes de inserir, verifica se o número já existe no sistema — o
        // índice único global (`processos_numero_uidx`) recusaria o INSERT com
        // uma mensagem técnica de "duplicate key".
        const existente = numeroInformado
          ? await buscarProcessoPorNumero(payload.numero)
          : null;
        if (existente) {
          setProcessoExistente(existente);
          if (!silent) {
            toast.error("Este número de processo já está cadastrado no sistema.");
          }
          return;
        }
        // Remove chaves nulas para permitir que os DEFAULTs do banco
        // preencham colunas NOT NULL (impactante, status, acompanhamento_*,
        // monitorar_andamentos, judit_campos, etc.).
        for (const k of Object.keys(payload)) {
          if (payload[k] === null || payload[k] === undefined) delete payload[k];
        }
        Object.assign(payload, acompNovoRef.current);
        const { data: novo, error: errInsert } = await supabase
          .from("processos")
          .insert(payload as any)
          .select("id")
          .single();
        if (errInsert) throw errInsert;

        if (novo?.id && etiquetasNovo.length > 0) {
          const { data: u } = await supabase.auth.getUser();
          const { error: errEt } = await supabase.from("etiquetas_itens").insert(
            etiquetasNovo.map((etiqueta_id) => ({ etiqueta_id, entidade: "processo", entidade_id: novo.id, created_by: u.user?.id })) as any,
          );
          if (errEt) toast.error("Processo criado, mas as etiquetas não foram gravadas: " + errEt.message);
          setEtiquetasNovo([]);
          await queryClient.invalidateQueries({ queryKey: ["etiquetas-itens"] });
        }

        // Grava na aba "Andamentos" (e em partes) o que a Judit já devolveu
        // durante o preenchimento — no modo criação ainda não havia processo_id.
        if (novo?.id && juditPayloadPendente) {
          const { data: userData } = await supabase.auth.getUser();
          await persistirMovimentacoesJudit(novo.id, juditPayloadPendente);
          await persistirPartesJudit(novo.id, juditPayloadPendente, userData?.user?.id || null);
          setJuditPayloadPendente(null);
        }

        if (responsaveis.length > 0 && novo?.id) {
          const inserts = responsaveis.map((r: any) => ({
            processo_id: novo.id,
            usuario_id: r.usuario_id,
            coordenacao_id: r.coordenacao_id || null,
            papel: r.papel || "responsavel",
            ativo: true,
          }));
          await supabase
            .from("processos_responsaveis")
            .insert(inserts as any);
        }

        await queryClient.invalidateQueries({ queryKey: ["processos"] });
        try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignora */ }
        if (!silent) toast.success("Processo criado com sucesso!");
        navigate(`/processos/${novo.id}`, { replace: true });
        return;
      }

      const { data: updated, error } = await supabase
        .from("processos")
        .update(payload as any)
        .eq("id", processo.id)
        .select("id");
      if (error) throw error;
      // Se nenhuma linha voltou, o banco recusou a gravação (permissão) —
      // não podemos exibir "salvo com sucesso" nesse caso.
      if (!updated || updated.length === 0) {
        throw new Error("Nenhuma alteração foi gravada (sem permissão para editar este processo).");
      }
      setEncerradoEm(novoEncerradoEm);

      {
        await supabase
          .from("processos_responsaveis")
          .update({ ativo: false } as any)
          .eq("processo_id", processo.id);
        const inserts = responsaveis.map((r: any) => ({
          processo_id: processo.id,
          usuario_id: r.usuario_id,
          coordenacao_id: r.coordenacao_id || null,
          papel: r.papel || "responsavel",
          ativo: true,
        }));
        if (inserts.length > 0) {
          const { error: errResp } = await supabase
            .from("processos_responsaveis")
            .upsert(inserts as any, { onConflict: "processo_id,usuario_id" });
          if (errResp) throw errResp;
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["processo"] });
      await queryClient.invalidateQueries({ queryKey: ["processos-responsaveis"] });
      if (!silent) toast.success("Processo atualizado com sucesso!");
    } catch (err: any) {
      if (!silent) toast.error("Erro ao salvar: " + mensagemErroSalvar(err));
    } finally {
      setSaving(false);
    }
  };

  /**
   * Sincronização com Judit — equivalente ao botão da Distribuição TST.
   * Busca dados da Judit, atualiza o processo (capa + partes/advogados) e
   * grava log em consultas_judit. Em seguida, recarrega o form.
   * Quando `comAnexos = true`, também persiste os anexos em `judit_anexos`
   * para que a aba "Anexos Judit" exiba a lista com o botão de IA.
   */
  const handleSyncJudit = async (comAnexos: boolean = false, forceRefresh: boolean = false) => {
    const numeroLimpo = getNumeroProcessoAtual();
    if (!numeroLimpo) {
      toast.warning("Processo sem número CNJ cadastrado.");
      return;
    }
    // Extrai o CNJ "limpo" do campo numero — alguns processos têm texto
    // extra (ex.: "0010996-92.2021.5.15.0094 (transitou em julgado...)") que,
    // se enviado bruto, quebra o cache de anexos (a chave processo_numero
    // fica diferente da chave usada pela aba "Anexos Judit").
    if (comAnexos) setSyncingAnexos(true); else setSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke("buscar-judit", {
        body: {
          numero_processo: numeroLimpo,
          tribunal: "TST",
          com_anexos: comAnexos,
          force_refresh: forceRefresh || comAnexos,
        },
      });
      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }

      // Extrai reclamante/reclamada das partes (mesma lógica da Distribuição TST)
      const partes = Array.isArray(data?.parties_detail) ? data.parties_detail : [];
      const nomesPorTipo = (re: RegExp) =>
        [...new Set(
          partes
            .filter((p: any) => !p?.is_advogado && re.test(String(p?.tipo_pessoa || "")))
            .map((p: any) => String(p?.nome || "").trim())
            .filter(Boolean)
        )].join(" / ");
      const reclamante =
        (data?.reclamante && String(data.reclamante).trim()) ||
        nomesPorTipo(/RECLAMANTE|AUTOR|EXEQUENTE|REQUERENTE/i) ||
        "";
      const reclamada =
        (data?.reclamada && String(data.reclamada).trim()) ||
        nomesPorTipo(/RECLAMAD|R[ÉE]U|EXECUTAD|REQUERID/i) ||
        "";

      // Monta atualização do processo — só sobrescreve quando Judit traz valor
      const next: Record<string, any> = { ...form };
      const filled = new Set<string>(juditSessionFields);
      setJuditPayloadPendente(data);
      const apply = (field: string, value: any) => {
        if (value !== null && value !== undefined && String(value).trim() !== "") {
          next[field] = value;
          filled.add(field);
        }
      };
      apply("tribunal", data.tribunal || data.tribunal_acronimo);
      apply("orgao_julgador", data.orgao_julgador);
      apply("classe", data.classe_capa || data.classe);
      apply("assunto", data.assunto);
      apply("comarca", data.comarca);
      // Vara só é preenchida se a Judit trouxer um valor próprio para `vara`;
      // não duplicamos o conteúdo do órgão julgador no campo Vara/Câmara.
      apply("vara", data.vara);
      apply("uf", data.uf);
      apply("instancia", data.instancia);
      apply("data_distribuicao", data.data_distribuicao);
      apply("valor_causa", data.valor_causa);
      apply("polo_ativo", reclamante);
      apply("polo_passivo", reclamada);
      apply("reclamante", reclamante);
      apply("reclamados", reclamada);
      apply("fase", data.situacao_processo);

      setForm(next);
      setJuditSessionFields(filled);

      // Persiste no banco
      const updatePayload: Record<string, any> = {};
      for (const f of FIELDS) {
        const v = next[f];
        if (NUMERIC_FIELDS.has(f)) updatePayload[f] = v === "" || v == null ? null : Number(v);
        else updatePayload[f] = v === "" || v == null ? null : v;
      }
      // Persiste a lista de campos preenchidos pela Judit para preservar
      // o destaque verde após reload.
      (updatePayload as any).judit_campos = Array.from(filled);
      await supabase.from("processos").update(updatePayload as any).eq("id", processo.id);

      // Atualiza partes vindas da Judit em processos_partes
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData?.user?.id || null;
      await persistirPartesJudit(processo.id, data, uid);
      // Grava também os andamentos retornados (aba "Andamentos").
      await persistirMovimentacoesJudit(processo.id, data);

      // Log
      await supabase.from("consultas_judit").insert({
        processo_id: processo.id,
        requisitada_em: new Date().toISOString(),
        status_http: 200,
        payload_resposta: data,
        erro: null,
      });
      try {
        await supabase.from("judit_logs" as any).insert({
          origem: "processos-e-casos",
          processo_numero: numeroLimpo,
          tribunal: "TST",
          request_payload: { numero_processo: numeroLimpo, tribunal: "TST", com_anexos: comAnexos, force_refresh: true },
          raw_response: data,
          status: "sucesso",
          error_message: null,
          created_by: uid,
      });
      } catch (_) { /* noop */ }

      // Persiste anexos (mesma lógica da Distribuição TST) para alimentar a aba Anexos Judit
      if (comAnexos) {
        const atts = Array.isArray((data as any)?.attachments) ? (data as any).attachments : [];
        if (atts.length > 0) {
          try {
            const rowsRaw = atts.map((a: any) => ({
              processo_numero: numeroLimpo,
              cnj: a?.cnj || numeroLimpo,
              instance: a?.instance != null ? String(a.instance) : null,
              attachment_id: String(a?.step_id || a?.attachment_id || ""),
              step_id: a?.step_id ? String(a.step_id) : null,
              attachment_name: a?.attachment_name || null,
              attachment_date: a?.attachment_date || null,
              extension: a?.extension || null,
              status: a?.status || "done",
              corrupted: a?.corrupted ?? false,
              raw_attachment: a,
              created_by: uid,
            })).filter((r: any) => r.attachment_id);
            const seen = new Set<string>();
            const rows = rowsRaw.filter((r: any) => {
              const key = getJuditAttachmentDedupKey(r);
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            });
            if (rows.length > 0) {
              await supabase.from("judit_anexos" as any).delete().eq("processo_numero", numeroLimpo);
              await supabase.from("judit_anexos" as any).insert(rows);
              await queryClient.invalidateQueries({ queryKey: ["judit_anexos", processo.numero] });
              await queryClient.invalidateQueries({ queryKey: ["judit_anexos", numeroLimpo] });
            }
            toast.success(`Judit retornou ${atts.length} anexo(s).`);
          } catch (e) {
            console.warn("Falha ao persistir judit_anexos:", e);
          }
        } else {
          toast.warning("Judit não retornou anexos nesta consulta.");
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["processo"] });
      await queryClient.invalidateQueries({ queryKey: ["processos_partes", processo.id] });
      await queryClient.invalidateQueries({ queryKey: ["consultas_judit", processo.id] });
      toast.success(`Judit sincronizada — ${partes.length} parte(s) atualizada(s).`);
    } catch (e: any) {
      toast.error("Erro Judit: " + (e?.message || "desconhecido"));
    } finally {
      if (comAnexos) setSyncingAnexos(false); else setSyncing(false);
    }
  };

  /**
   * Grava na aba "Andamentos" os movimentos vindos da Judit (payload novo ou
   * bloco bruto reaproveitado). Não insere duplicados: compara data + descrição
   * com o que já existe em `movimentacoes`.
   */
  /**
   * Grava/atualiza em `processos_partes` todas as partes E os advogados
   * (inclusive os aninhados em `parties[].lawyers`) do payload Judit.
   */
  const persistirPartesJudit = async (processoId: string, payload: any, uid: string | null) => {
    try {
      const partes = extrairPartesDoJuditRaw(payload);
      if (!partes.length) return 0;
      await supabase.from("processos_partes" as any).delete().eq("processo_id", processoId).eq("fonte", "judit");
      const rows = partes.map((p) => ({
        processo_id: processoId,
        nome: p.nome,
        documento: p.documento,
        tipo_pessoa: p.tipo_pessoa,
        polo: p.polo,
        lado_efetivo: p.lado_efetivo,
        is_advogado: p.is_advogado,
        fonte: "judit",
        raw: { ...(p.raw || {}), advogado_de: p.advogado_de, oab: p.oab },
        created_by: uid,
      }));
      for (let i = 0; i < rows.length; i += 200) {
        const { error } = await supabase.from("processos_partes" as any).insert(rows.slice(i, i + 200) as any);
        if (error) throw error;
      }
      await queryClient.invalidateQueries({ queryKey: ["processos_partes", processoId] });
      await queryClient.invalidateQueries({ queryKey: ["processo-partes", processoId] });
      // Também consolida os advogados no próprio processo (campo usado em
      // relatórios e no resumo), preservando o vínculo com o representado.
      const advogados = rows
        .filter((r) => r.is_advogado && r.nome)
        .map((r) => ({
          nome: r.nome,
          documento: r.documento || null,
          oab: (r.raw as any)?.oab || null,
          advogado_de: (r.raw as any)?.advogado_de || null,
          polo: r.polo || null,
          fonte: "judit",
        }));
      if (advogados.length > 0) {
        await supabase
          .from("processos")
          .update({ advogados_identificados: advogados as any })
          .eq("id", processoId);
        await queryClient.invalidateQueries({ queryKey: ["processo", processoId] });
      }
      toast.success(`${rows.length} parte(s) gravada(s) — ${advogados.length} advogado(s).`);
      return rows.length;
    } catch (e: any) {
      console.warn("Falha ao gravar partes da Judit:", e?.message || e);
      return 0;
    }
  };

  const persistirMovimentacoesJudit = async (processoId: string, payload: any) => {
    try {
      const steps = extrairStepsDoJuditRaw(payload);
      if (!steps.length) return 0;

      const { data: existentes } = await supabase
        .from("movimentacoes")
        .select("data_movimentacao, descricao")
        .eq("processo_id", processoId)
        .limit(5000);
      const jaTem = new Set(
        ((existentes as any[]) || []).map(
          (m) => `${String(m.data_movimentacao || "").substring(0, 10)}|${String(m.descricao || "").trim()}`,
        ),
      );

      const rows = steps
        .filter((s) => !jaTem.has(`${s.data}|${s.descricao}`))
        .map((s) => ({
          processo_id: processoId,
          data_movimentacao: `${s.data}T12:00:00.000Z`,
          descricao: s.descricao,
          tipo: null,
          fonte: "judit",
          codigo: s.codigo != null ? String(s.codigo) : null,
          raw: s.raw ?? null,
        }));
      if (!rows.length) return 0;

      for (let i = 0; i < rows.length; i += 200) {
        const { error } = await supabase.from("movimentacoes").insert(rows.slice(i, i + 200) as any);
        if (error) throw error;
      }
      await queryClient.invalidateQueries({ queryKey: ["movimentacoes-processo", processoId] });
      await queryClient.invalidateQueries({ queryKey: ["movimentacoes-processo"] });
      await queryClient.invalidateQueries({ queryKey: ["recent-movimentacoes"] });
      toast.success(`${rows.length} andamento(s) gravado(s) na aba Andamentos.`);
      return rows.length;
    } catch (e: any) {
      console.warn("Falha ao gravar andamentos da Judit:", e?.message || e);
      return 0;
    }
  };

  /**
   * Consulta Judit apenas para alimentar a aba "Análise Judit" (e opcionalmente
   * a aba "Anexos"). NÃO altera o formulário nem grava em `processos` /
   * `processos_partes`. O preenchimento do formulário só acontece quando o
   * usuário clicar em "Preencher formulário" dentro da Análise Judit.
   */
  const handleFetchJuditOnly = async (
    comAnexos: boolean = false,
    forceRefresh: boolean = false,
    tribunaisSuperiores: boolean = false,
  ) => {
    const numeroLimpo = getNumeroProcessoAtual();
    if (!numeroLimpo) {
      toast.warning("Processo sem número CNJ cadastrado.");
      return;
    }
    if (comAnexos) setSyncingAnexos(true); else setSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke("busca-judit-processos-e-casos", {
        body: {
          numero_processo: numeroLimpo,
          with_attachments: comAnexos,
          force_refresh: forceRefresh || comAnexos || tribunaisSuperiores,
          ...(tribunaisSuperiores ? { tribunais_superiores: true } : {}),
        },
      });
      if (error) throw new Error(await motivoFalhaFuncao(error, error.message));
      if (data?.error) { toast.error(data.error); return; }

      const meta: any = (data as any)?._judit_meta || {};
      const segundos = meta.elapsed_ms ? ` (${(meta.elapsed_ms / 1000).toFixed(1)}s)` : "";
      const relacionadosSup: any[] = Array.isArray((data as any)?.relacionados_superiores)
        ? (data as any).relacionados_superiores
        : [];
      if (tribunaisSuperiores) {
        const superiores = (Array.isArray((data as any)?.instancias) ? (data as any).instancias : [])
          .filter((i: any) => i?.superior)
          .map((i: any) => i.tribunal)
          .filter(Boolean);
        if (superiores.length) {
          toast.success(`Processo encontrado em ${[...new Set(superiores)].join(", ")}${segundos}.`);
        } else if (relacionadosSup.length) {
          toast.info(
            `A Judit informou o número no tribunal superior: ${relacionadosSup.map((r) => r.numero).join(", ")}. Veja a aba Análise Judit para consultar os dados completos.`,
          );
        } else {
          toast.info("A Judit não encontrou este processo nos tribunais superiores.");
        }
      } else if (meta.origem === "cache") {
        toast.success(`Judit (cache) — resposta imediata${segundos}. Atualizando em segundo plano.`);
      } else if (meta.parcial) {
        toast.warning(`Judit atualizada pelo crawler${segundos} — resultado parcial, tente novamente em instantes.`);
      } else {
        toast.success(`Judit atualizada pelo crawler${segundos}.`);
      }

      const { data: userData } = await supabase.auth.getUser();
      const uid = userData?.user?.id || null;

      // Logs (alimenta a aba Análise Judit). No modo "novo processo" ainda
      // não existe processo.id — nesse caso pulamos consultas_judit (que
      // exige processo_id) e alimentamos apenas judit_logs (chaveado por
      // processo_numero).
      if (processo?.id) {
        await supabase.from("consultas_judit").insert({
          processo_id: processo.id,
          requisitada_em: new Date().toISOString(),
          status_http: 200,
          payload_resposta: data,
          erro: null,
        });
      }
      try {
        await supabase.from("judit_logs" as any).insert({
          origem: "processos-e-casos",
          processo_numero: numeroLimpo,
          tribunal: (data as any)?.tribunal || null,
          // Registra o que de fato aconteceu: cópia guardada da Judit ou consulta nova.
          request_payload: {
            numero_processo: numeroLimpo,
            fonte: "busca-judit-processos-e-casos",
            with_attachments: comAnexos,
            force_refresh: meta.origem !== "cache",
            origem_dado: meta.origem === "cache" ? "copia_guardada" : "consulta_nova",
            ...(tribunaisSuperiores ? { tribunais_superiores: true } : {}),
          },
          raw_response: data,
          status: "sucesso",
          error_message: null,
          created_by: uid,
      });
      } catch (_) { /* noop */ }

      // Guarda o número do tribunal superior no processo, para o Acompanhamento
      // Especial não pagar de novo para descobri-lo.
      if (tribunaisSuperiores && processo?.id && relacionadosSup.length) {
        const atuais: any[] = Array.isArray((processo as any).numeros_tribunais_superiores)
          ? (processo as any).numeros_tribunais_superiores
          : [];
        const vistos = new Set(atuais.map((n: any) => String(n?.numero || "").replace(/\D/g, "")));
        const novos = relacionadosSup
          .filter((r) => !vistos.has(String(r.numero).replace(/\D/g, "")))
          .map((r) => ({ numero: r.numero, tribunal: r.tribunal, instancia: r.instancia, descoberto_em: new Date().toISOString() }));
        if (novos.length) {
          await supabase
            .from("processos")
            .update({ numeros_tribunais_superiores: [...atuais, ...novos].slice(0, 3) } as any)
            .eq("id", processo.id);
        }
      }

      // Grava os andamentos retornados na aba "Andamentos" (sem custo adicional).
      if (processo?.id) {
        await persistirMovimentacoesJudit(processo.id, data);
        await persistirPartesJudit(processo.id, data, uid);
      }

      // Persiste anexos quando solicitado
      if (comAnexos) {
        const atts = Array.isArray((data as any)?.attachments) ? (data as any).attachments : [];
        if (atts.length > 0) {
          try {
            const rowsRaw = atts.map((a: any) => ({
              processo_numero: numeroLimpo,
              cnj: a?.cnj || numeroLimpo,
              instance: a?.instance != null ? String(a.instance) : null,
              attachment_id: String(a?.step_id || a?.attachment_id || ""),
              step_id: a?.step_id ? String(a.step_id) : null,
              attachment_name: a?.attachment_name || null,
              attachment_date: a?.attachment_date || null,
              extension: a?.extension || null,
              status: a?.status || "done",
              corrupted: a?.corrupted ?? false,
              raw_attachment: a,
              created_by: uid,
            })).filter((r: any) => r.attachment_id);
            const seen = new Set<string>();
            const rows = rowsRaw.filter((r: any) => {
              const key = getJuditAttachmentDedupKey(r);
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            });
            if (rows.length > 0) {
              await supabase.from("judit_anexos" as any).delete().eq("processo_numero", numeroLimpo);
              await supabase.from("judit_anexos" as any).insert(rows);
              await queryClient.invalidateQueries({ queryKey: ["judit_anexos", processo.numero] });
              await queryClient.invalidateQueries({ queryKey: ["judit_anexos", numeroLimpo] });
            }
            toast.success(`Judit retornou ${atts.length} anexo(s).`);
          } catch (e) {
            console.warn("Falha ao persistir judit_anexos:", e);
          }
        } else {
          toast.warning("Judit não retornou anexos nesta consulta.");
        }
      }

      if (processo?.id) {
        await queryClient.invalidateQueries({ queryKey: ["consultas_judit", processo.id] });
      }
      await queryClient.invalidateQueries({ queryKey: ["judit_logs", numeroLimpo] });
      toast.success("Consulta Judit concluída. Veja a aba Análise Judit.");
    } catch (e: any) {
      toast.error("Erro Judit: " + (e?.message || "desconhecido"));
    } finally {
      if (comAnexos) setSyncingAnexos(false); else setSyncing(false);
    }
  };

  /**
   * Sincronização INDEPENDENTE para Processo Interno — chama a edge function
   * `judit-processo-interno` (separada da buscar-judit usada pela Dados Benner).
   * Preenche o máximo de atributos do formulário (todos os FIELDS quando a
   * Judit traz valor).
   */
  const handleSyncJuditInterno = async (
    comAnexos: boolean = false,
    forceRefresh: boolean = false,
    presetData: any = null,
    noNetwork: boolean = false,
  ) => {
    const numeroLimpo = getNumeroProcessoAtual();
    if (!numeroLimpo) {
      toast.warning("Processo sem número CNJ cadastrado.");
      return false;
    }
    // No fluxo "Preencher formulário" (noNetwork) não existe consulta à Judit —
    // portanto não ativamos os estados que exibem a barra de progresso, para
    // não dar a impressão de uma segunda consulta.
    if (!noNetwork) {
      if (comAnexos) setSyncingAnexos(true); else setSyncingInterno(true);
    }
    try {
      // Reaproveita a última resposta Judit gravada em judit_logs para este CNJ,
      // evitando pagar uma nova consulta quando já existe resultado recente.
      // Só busca de novo se `forceRefresh` estiver marcado OU se o usuário pediu
      // com anexos e a última consulta não tinha anexos.
      let data: any = null;
      let fromCache = false;
      // 1) Se veio payload pré-carregado (ex.: da aba Análise Judit), usa direto — SEM chamar Judit.
      if (presetData && typeof presetData === "object") {
        data = presetData;
        fromCache = true;
        toast.info("Reaproveitando consulta Judit já exibida (sem nova cobrança).");
      }
      if (!data && !forceRefresh) {
        try {
          const { data: cachedRows } = await supabase
            .from("judit_logs" as any)
            .select("raw_response, request_payload, created_at")
            .in("processo_numero", obterVariantesCnjBusca(numeroLimpo))
            .order("created_at", { ascending: false })
            .limit(10);
          // Pega o log mais recente que realmente tenha payload. Se algum
          // deles trouxer anexos e o usuário pediu com anexos, prioriza esse.
          const comPayload = ((cachedRows as any[]) || []).filter((l) => l?.raw_response);
          const comAtts = comPayload.find(
            (l) => Array.isArray(l.raw_response?.attachments) && l.raw_response.attachments.length > 0,
          );
          const raw: any = (comAnexos && comAtts ? comAtts : comPayload[0])?.raw_response;
          const hadAtts = Array.isArray(raw?.attachments) && raw.attachments.length > 0;
          if (raw && (!comAnexos || hadAtts)) {
            data = raw;
            fromCache = true;
            toast.info("Reaproveitando última consulta Judit (sem nova cobrança).");
          } else if (raw && comAnexos && !hadAtts) {
            // Só falta anexos — reusa o payload para preencher e evita chamada nova.
            data = raw;
            fromCache = true;
            toast.info("Reaproveitando consulta Judit (sem anexos) — sem nova cobrança.");
          }
        } catch (e) {
          console.warn("[preencher] cache-lookup falhou:", (e as Error)?.message);
        }
      }
      // 3) Último recurso sem custo: payload gravado em consultas_judit.
      if (!data && !forceRefresh && processo?.id) {
        try {
          const { data: consulta } = await supabase
            .from("consultas_judit")
            .select("payload_resposta, requisitada_em")
            .eq("processo_id", processo.id)
            .order("requisitada_em", { ascending: false })
            .limit(1)
            .maybeSingle();
          const payload: any = (consulta as any)?.payload_resposta;
          if (payload) {
            data = payload;
            fromCache = true;
            toast.info("Reaproveitando consulta Judit registrada (sem nova cobrança).");
          }
        } catch (e) {
          console.warn("[preencher] consultas_judit lookup falhou:", (e as Error)?.message);
        }
      }
      if (!data) {
        // Fluxo "Preencher formulário": nunca dispara uma nova consulta paga.
        if (noNetwork) {
          toast.error(
            "Nenhuma consulta Judit disponível para reaproveitar. Clique no botão Judit para fazer uma consulta.",
          );
          return false;
        }
        const resp = await supabase.functions.invoke("busca-judit-processos-e-casos", {
          body: { numero_processo: numeroLimpo, force_refresh: true, with_attachments: comAnexos },
        });
        if (resp.error) throw resp.error;
        if ((resp.data as any)?.error) { toast.error((resp.data as any).error); return false; }
        data = resp.data;
      }

      const next: Record<string, any> = { ...form };
      const filled = new Set<string>(juditSessionFields);
      const apply = (field: string, value: any) => {
        if (value !== null && value !== undefined && String(value).trim() !== "") {
          next[field] = value;
          filled.add(field);
        }
      };
      apply("numero", numeroLimpo);
      for (const f of FIELDS) apply(f, (data as any)[f]);

      // ---- Aliases / campos derivados da Judit -------------------------------
      // Preenchem apenas quando o advogado ainda não digitou nada no campo.
      const applyIfEmpty = (field: string, value: any) => {
        const atual = next[field];
        const vazio = atual === null || atual === undefined || String(atual).trim() === "";
        if (vazio) apply(field, value);
      };
      const d: any = data || {};
      // Campos derivados do bloco BRUTO (`_judit_raw`): cobre payloads antigos
      // (buscar-judit / TST) que não traziam valor da causa, comarca, vara etc.
      const rawFields = extrairCamposDoJuditRaw(d);
      const partesJudit = Array.isArray(d.parties_detail) ? d.parties_detail : [];
      const nomesPorTipo = (re: RegExp) =>
        [...new Set(
          partesJudit
            .filter((p: any) => !p?.is_advogado && re.test(String(p?.tipo_pessoa || "")))
            .map((p: any) => String(p?.nome || "").trim())
            .filter(Boolean),
        )].join(" / ");
      const reclamanteJ =
        (d.reclamante && String(d.reclamante).trim()) ||
        nomesPorTipo(/RECLAMANTE|AUTOR|EXEQUENTE|REQUERENTE/i) ||
        "";
      const reclamadaJ =
        (d.reclamada && String(d.reclamada).trim()) ||
        (d.reclamados && String(d.reclamados).trim()) ||
        nomesPorTipo(/RECLAMAD|R[ÉE]U|EXECUTAD|REQUERID/i) ||
        "";
      applyIfEmpty("reclamante", reclamanteJ);
      applyIfEmpty("reclamados", reclamadaJ);
      applyIfEmpty("polo_ativo", reclamanteJ);
      applyIfEmpty("polo_passivo", reclamadaJ);
      applyIfEmpty("tribunal", d.tribunal || d.tribunal_acronimo || rawFields.tribunal);
      applyIfEmpty("classe", d.classe_capa || d.classe || rawFields.classe);
      applyIfEmpty("natureza", d.natureza || rawFields.natureza);
      applyIfEmpty("orgao_julgador", d.orgao_julgador || rawFields.orgao_julgador);
      applyIfEmpty("assunto", d.assunto || rawFields.assunto);
      applyIfEmpty("materia", d.materia || rawFields.materia);
      applyIfEmpty("comarca", d.comarca || rawFields.comarca);
      applyIfEmpty("vara", d.vara || rawFields.vara);
      applyIfEmpty("uf", d.uf || rawFields.uf);
      applyIfEmpty("instancia", d.instancia || rawFields.instancia);
      applyIfEmpty("justica", d.justica || rawFields.justica);
      applyIfEmpty("esfera", d.esfera || rawFields.esfera);
      applyIfEmpty("area", d.area || rawFields.area);
      applyIfEmpty("sistema", d.sistema || rawFields.sistema);
      applyIfEmpty("data_distribuicao", d.data_distribuicao || d.distribution_date || rawFields.data_distribuicao);
      applyIfEmpty("data_citacao", d.data_citacao || rawFields.data_citacao);
      applyIfEmpty("data_recebimento", d.data_recebimento || rawFields.data_recebimento);
      applyIfEmpty("valor_causa", d.valor_causa ?? rawFields.valor_causa);
      applyIfEmpty("fase", d.fase || d.situacao_processo || rawFields.fase);
      applyIfEmpty("status", d.status_processo || d.status || rawFields.status);
      // Quando a Judit retornou tribunal, marcamos o processo como Judicial.
      if (data?.tribunal || data?.tribunal_acronimo || rawFields.tribunal) {
        apply("tipo_processo", "judicial");
      }
      setForm(next);
      setJuditSessionFields(filled);
      // No modo de criação ainda não há processo_id. Preserve a consulta já
      // recuperada para gravar partes e andamentos assim que o processo for salvo.
      setJuditPayloadPendente(data);
      if (isNovo) onNumeroChange?.(String(next.numero || numeroLimpo));

      if (isNovo) {
        if (!fromCache) {
          try {
            const { data: userData } = await supabase.auth.getUser();
            await supabase.from("judit_logs" as any).insert({
              origem: "processos-e-casos",
              processo_numero: numeroLimpo,
              tribunal: data?.tribunal || null,
              request_payload: { numero_processo: numeroLimpo, fonte: "busca-judit-processos-e-casos", with_attachments: comAnexos },
              raw_response: data,
              status: "sucesso",
              error_message: null,
              created_by: userData?.user?.id || null,
          });
            await queryClient.invalidateQueries({ queryKey: ["judit_logs", numeroLimpo] });
          } catch (_) { /* noop */ }
        }
        const preenchidos = filled.size;
        toast.success(`Judit recuperada e formulário preenchido — ${preenchidos} campo(s).`);
        return true;
      }

      // Persiste
      const updatePayload: Record<string, any> = {};
      for (const f of FIELDS) {
        const v = next[f];
        if (NUMERIC_FIELDS.has(f)) updatePayload[f] = v === "" || v == null ? null : Number(v);
        else updatePayload[f] = v === "" || v == null ? null : v;
      }
      (updatePayload as any).judit_campos = Array.from(filled);
      await supabase.from("processos").update(updatePayload as any).eq("id", processo.id);

      // Log (só quando fizemos uma nova chamada paga)
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData?.user?.id || null;
      if (!fromCache) {
        try {
          await supabase.from("judit_logs" as any).insert({
            origem: "processos-e-casos",
            processo_numero: numeroLimpo,
            tribunal: data?.tribunal || null,
            request_payload: { numero_processo: numeroLimpo, fonte: "busca-judit-processos-e-casos", with_attachments: comAnexos },
            raw_response: data,
            status: "sucesso",
            error_message: null,
            created_by: uid,
        });
        } catch (_) { /* noop */ }
      }

      // Partes
      await persistirPartesJudit(processo.id, data, uid);

      // Andamentos → aba Andamentos (usa o payload já obtido, sem nova cobrança)
      await persistirMovimentacoesJudit(processo.id, data);

      // Persiste anexos quando solicitado (mesma lógica do "Judit c/ anexos" anterior)
      if (comAnexos) {
        const atts = Array.isArray((data as any)?.attachments) ? (data as any).attachments : [];
        if (atts.length > 0) {
          try {
            const rowsRaw = atts.map((a: any) => ({
              processo_numero: numeroLimpo,
              cnj: a?.cnj || numeroLimpo,
              instance: a?.instance != null ? String(a.instance) : null,
              attachment_id: String(a?.attachment_id || a?.step_id || ""),
              step_id: a?.step_id ? String(a.step_id) : null,
              attachment_name: a?.attachment_name || null,
              attachment_date: a?.attachment_date || null,
              extension: a?.extension || null,
              status: a?.status || "done",
              corrupted: a?.corrupted ?? false,
              raw_attachment: a?.raw || a,
              created_by: uid,
            })).filter((r: any) => r.attachment_id);
            const seen = new Set<string>();
            const rows = rowsRaw.filter((r: any) => {
              const key = getJuditAttachmentDedupKey(r);
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            });
            if (rows.length > 0) {
              await supabase.from("judit_anexos" as any).delete().eq("processo_numero", numeroLimpo);
              await supabase.from("judit_anexos" as any).insert(rows);
              await queryClient.invalidateQueries({ queryKey: ["judit_anexos", processo.numero] });
              await queryClient.invalidateQueries({ queryKey: ["judit_anexos", numeroLimpo] });
            }
            toast.success(`Judit retornou ${atts.length} anexo(s).`);
          } catch (e) {
            console.warn("Falha ao persistir judit_anexos:", e);
          }
        } else {
          toast.warning("Judit não retornou anexos nesta consulta.");
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["processo"] });
      await queryClient.invalidateQueries({ queryKey: ["processos_partes", processo.id] });
      await queryClient.invalidateQueries({ queryKey: ["processo", processo.id] });
      const preenchidos = filled.size;
      toast.success(`${comAnexos ? "Judit c/ anexos" : "Judit"} sincronizada — ${preenchidos} campo(s) do processo preenchido(s).`);
      return true;
    } catch (e: any) {
      toast.error(`Erro Judit ${comAnexos ? "c/ anexos" : "Interno"}: ` + (e?.message || "desconhecido"));
      return false;
    } finally {
      if (!noNetwork) {
        if (comAnexos) setSyncingAnexos(false); else setSyncingInterno(false);
      }
    }
  };

  const handleJuditButtonClick = async () => {
    if (isNovo) {
      const ok = await handleSyncJuditInterno(comAnexosJudit, true);
      if (ok) {
        setJuditNovoCardVisible(true);
        onJuditNovoPreenchido?.();
      }
      return;
    }

    await handleFetchJuditOnly(comAnexosJudit);
    onNavigate?.("analise-judit");
  };

  const copy = (t: string) => navigator.clipboard.writeText(t);

  const inputCls = "h-9 text-sm";
  // Classe verde aplicada a inputs cujo campo foi preenchido pela Judit na sessão.
  const jcls = (field: string) =>
    juditSessionFields.has(field) && form[field] !== "" && form[field] != null
      ? "ring-2 ring-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-foreground"
      : "";
  const isAdmin = useMemo(() => processo?.tipo_processo === "administrativo", [processo?.tipo_processo]);

  useImperativeHandle(ref, () => ({
    save: handleSave,
    preencherFormularioJudit: async (comAnexos = false, presetData: any = null) => {
      // noNetwork = true → só reaproveita o payload já exibido / o último log.
      await handleSyncJuditInterno(comAnexos, false, presetData, true);
    },
  }), [handleSave, handleSyncJuditInterno, form, responsaveis, processo?.id]);

  // Modo "actionsOnly": renderiza apenas a barra de botões Judit (sem Save)
  if (actionsOnly) {
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <Button
          size="sm"
          onClick={handleJuditButtonClick}
          disabled={juditBusy || saving}
          className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          {juditBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {juditBusy
            ? (juditElapsed < 3 ? "Consultando Judit…" : `Aguardando… ${juditElapsed}s`)
            : "Judit"}
        </Button>
        {podeUsarAnexosJudit && (
<label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none px-1" title="Inclui a lista de anexos do processo (consulta Judit mais cara).">
          <Checkbox
            checked={comAnexosJudit}
            onCheckedChange={(v) => setComAnexosJudit(v === true)}
            disabled={juditBusy || saving}
          />
          Com anexos
        </label>
)}
        {onNavigate && (
          <Button size="sm" variant="outline" onClick={() => onNavigate("anexos-judit")} className="gap-1">
            <Paperclip className="w-4 h-4 text-emerald-600" />
            Anexos Judit
          </Button>
        )}
      </div>
    );
   }

  const tipoProcessoField = (
    <FormField label="Tipo de Processo">
      <Select value={form.tipo_processo || "judicial"} onValueChange={(v) => update("tipo_processo", v)}>
        <SelectTrigger className={cn(inputCls, jcls("tipo_processo"))}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="judicial">Judicial</SelectItem>
          <SelectItem value="administrativo">Administrativo</SelectItem>
          <SelectItem value="outro">Outro</SelectItem>
        </SelectContent>
      </Select>
    </FormField>
  );

  return (
    <div className="space-y-4">
      {!compact && (
        <Card className="border-b-2 border-b-primary/70">
          <CardContent className="px-4 pt-2.5 pb-3 md:px-5 md:pt-3 md:pb-3.5">
            {/* Título — ocupa toda a largura, um pouco menor */}
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-serif text-lg md:text-xl font-semibold text-foreground leading-tight tracking-tight">
                {(form.polo_ativo || form.reclamante || "—")}{form.substituido_nome ? <span className="text-muted-foreground font-normal text-base"> (substituído: {form.substituido_nome})</span> : null} <span className="text-muted-foreground font-normal">X</span> {(form.polo_passivo || form.reclamados || "—")}
              </h1>
              {form.impactante && (
                <Badge className="bg-red-600 hover:bg-red-700 text-white gap-1 border-0">
                  <Flame className="w-3 h-3" /> Impactante
                </Badge>
              )}
            </div>
            {/* Botões — abaixo do título, à direita, menores */}
            <div className="flex items-center justify-end gap-1.5 flex-wrap mt-2 mb-3">
              {!isNovo && processo?.id && ehCasoSemProcesso({ area: form.area, numero: form.numero ?? processo?.numero, tipo_processo: form.tipo_processo }) && (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setConverterCasoOpen(true)}
                    className="h-7 px-2.5 text-xs gap-1"
                    title="Este caso passou a ter número judicial"
                  >
                    <Gavel className="w-3.5 h-3.5" /> Transformar em processo
                  </Button>
                  <ConverterCasoProcessoDialog
                    open={converterCasoOpen}
                    onOpenChange={setConverterCasoOpen}
                    processoId={processo.id}
                    areaAtual={form.area}
                    onConvertido={(d) => { update("numero", d.numero); update("area", d.area); update("tipo_processo", d.tipo_processo); }}
                  />
                </>
              )}
              <Button
                variant={form.impactante ? "default" : "outline"}
                onClick={() => update("impactante", !form.impactante)}
                className={cn(
                  "h-7 px-2.5 text-xs gap-1",
                  form.impactante
                    ? "bg-red-600 hover:bg-red-700 text-white border-red-600"
                    : "text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                )}
                title={form.impactante ? "Remover marcação Impactante" : "Marcar como Impactante"}
              >
                <Flame className="w-3.5 h-3.5" />
                Impactante
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="h-7 px-2.5 text-xs gap-1">
                    <Plus className="w-3.5 h-3.5" /> Adicionar
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onAddItem ? onAddItem("tarefa") : setNovaTarefaOpen(true)}>
                    <ListTodo className="w-4 h-4 mr-2" /> Tarefa
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onAddItem ? onAddItem("prazo") : setNovoPrazoOpen(true)}>
                    <Clock className="w-4 h-4 mr-2" /> Prazo
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onAddItem ? onAddItem("evento") : setNovoEventoOpen(true)}>
                    <CalendarDays className="w-4 h-4 mr-2" /> Evento
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onAddItem ? onAddItem("audiencia") : setCriarAudienciaOpen(true)}>
                    <Gavel className="w-4 h-4 mr-2" /> Audiência
                  </DropdownMenuItem>
                  {!isNovo && (
                    <DropdownMenuItem onSelect={() => setWorkflowOpen(true)}>
                      <WorkflowIcon className="w-4 h-4 mr-2" /> Workflow
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              {!isNovo && (
                <WorkflowSheet open={workflowOpen} onOpenChange={setWorkflowOpen}>
                  <WorkflowSheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-lg">
                    <WorkflowSheetHeader className="border-b border-border px-5 py-4 text-left">
                      <WorkflowSheetTitle>Iniciar Workflow</WorkflowSheetTitle>
                      <WorkflowSheetDescription>
                        Escolha o fluxo que será iniciado para este processo.
                      </WorkflowSheetDescription>
                    </WorkflowSheetHeader>
                    {workflowOpen && (
                      <IniciarWorkflowDialog
                        inline
                        listarTodosWorkflows
                        preSelectedProcesso={{
                          id: processo.id,
                          numero: processo.numero,
                          coordenacao_id: processo.coordenacao_id || undefined,
                        }}
                        onDone={() => setWorkflowOpen(false)}
                      />
                    )}
                  </WorkflowSheetContent>
                </WorkflowSheet>
              )}
              <Button
                onClick={handleJuditButtonClick}
                disabled={juditBusy || saving}
                className="h-7 px-2.5 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                title={isNovo ? "Consultar Judit e preencher o formulário" : "Consultar Judit (sem alterar o formulário)"}
              >
                {juditBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {juditBusy
                  ? (juditElapsed < 3 ? "Judit…" : `${juditElapsed}s`)
                  : "Judit"}
              </Button>
              {!isNovo && (
                <Button
                  variant="outline"
                  onClick={() => setConfirmarSuperiores(true)}
                  disabled={juditBusy || saving}
                  className="h-7 px-2.5 text-xs gap-1 border-emerald-600/40 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                  title="Procurar este processo também no STJ, STF e TST (30% a mais na Judit)"
                >
                  <Landmark className="w-3.5 h-3.5" />
                  Tribunais superiores
                </Button>
              )}
              {podeUsarAnexosJudit && (
                <label className="flex items-center gap-1 text-[11px] text-muted-foreground cursor-pointer select-none" title="Inclui a lista de anexos do processo (consulta Judit mais cara).">
                  <Checkbox
                    checked={comAnexosJudit}
                    onCheckedChange={(v) => setComAnexosJudit(v === true)}
                    disabled={juditBusy || saving}
                  />
                  Com anexos
                </label>
              )}
              <Button className="h-7 px-2.5 text-xs gap-1" onClick={() => handleSave()} disabled={saving || juditBusy}>
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Salvar
              </Button>
            </div>
            {/* Dados do processo em colunas */}
            {processo?.id && (
              <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Etiquetas</p>
                <EtiquetaPicker entidade="processo" entidadeId={processo.id} coordenacaoId={form.coordenacao_id || processo.coordenacao_id || null} compact />
              </div>
            )}
            <div className="flex flex-wrap items-start gap-x-8 gap-y-3 border-t pt-3">
              {processo?.numero && (
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Número do processo</p>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-mono font-semibold text-foreground">{numeroCorrigido ?? processo.numero}</span>
                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => copy(numeroCorrigido ?? processo.numero)}>
                      <Copy className="w-3 h-3" />
                    </Button>
                    {processo.id && podeCorrigirNumeroProcesso(roleUsuario, cargosUsuario) && (
                      <>
                        <Button variant="ghost" size="icon" className="h-5 w-5" title="Corrigir número" aria-label="Corrigir número" onClick={() => setCorrigirNumeroAberto(true)}>
                          <Pencil className="w-3 h-3" />
                        </Button>
                        <CorrigirNumeroProcessoSheet
                          open={corrigirNumeroAberto}
                          onOpenChange={setCorrigirNumeroAberto}
                          processoId={processo.id}
                          numeroAtual={numeroCorrigido ?? processo.numero}
                          coordenacaoId={processo.coordenacao_id}
                          onSalvo={(n) => { setNumeroCorrigido(n); setForm((f: any) => ({ ...f, numero: n })); }}
                        />
                      </>
                    )}
                  </div>
                </div>
              )}
              {(processo?.cliente?.nome || processo?.nome_cliente_envolvido) && (
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Cliente</p>
                  <span className="text-xs font-semibold text-foreground">{processo.cliente?.nome || processo.nome_cliente_envolvido}</span>
                </div>
              )}
              {form.status && (
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Status</p>
                  <span className="text-xs font-semibold text-foreground capitalize">{String(form.status).replace(/_/g, " ")}</span>
                </div>
              )}
              {(form.valor_causa !== undefined && form.valor_causa !== null && form.valor_causa !== "" ) && (
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Valor da Causa</p>
                  <span className="text-xs font-semibold text-foreground tabular-nums">
                    {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(form.valor_causa) || 0)}
                  </span>
                </div>
              )}
              {(responsaveis.length > 0 || processo?.advogado_responsavel?.nome) && (
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Responsáveis</p>
                  <span className="text-xs font-semibold text-foreground">
                    {responsaveis.length > 0
                      ? responsaveis.map((r: any) => r.usuario?.nome).filter(Boolean).join(", ")
                      : processo?.advogado_responsavel?.nome}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent className="p-4 md:p-6 space-y-6">
          {/* Cabeçalho do form — apenas botões de ação */}
          {!hideJuditButtons && (
          <div className="flex items-center justify-end gap-2 flex-wrap">
              <Button
                size="sm"
                onClick={handleJuditButtonClick}
                disabled={juditBusy || saving}
                className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {juditBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {juditBusy
                  ? (juditElapsed < 3 ? "Consultando Judit…" : `Aguardando crawler… ${juditElapsed}s`)
                  : "Judit"}
              </Button>
              {podeUsarAnexosJudit && (
<label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none px-1" title="Inclui a lista de anexos do processo (consulta Judit mais cara).">
                <Checkbox
                  checked={comAnexosJudit}
                  onCheckedChange={(v) => setComAnexosJudit(v === true)}
                  disabled={juditBusy || saving}
                />
                Com anexos
              </label>
)}
              {onNavigate && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onNavigate("anexos-judit")}
                  className="gap-1"
                >
                  <Paperclip className="w-4 h-4 text-emerald-600" />
                  Anexos Judit
                </Button>
              )}
          </div>
          )}

          {juditBusy && (
            <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50/60 dark:bg-emerald-950/20 dark:border-emerald-900 px-3 py-2">
              <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-300 mb-1.5">
                <span className="flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {syncingAnexos ? "Consultando Judit (com anexos)…" : "Consultando Judit…"}
                </span>
                <span className="font-mono">{juditElapsed}s · {juditProgress}%</span>
              </div>
              <Progress value={juditProgress} className="h-2" />
            </div>
          )}

          {isNovo && juditNovoCardVisible && !juditBusy && (
            <div className="mb-4 rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100">
              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold">Informações Judit recuperadas e formulário preenchido.</p>
                  <p className="text-sm">Clique no menu esquerdo em <strong>Análise Judit</strong> para ver todas as informações recuperadas da consulta.</p>
                </div>
              </div>
            </div>
          )}

          {compact && (
            <div className="text-xs text-muted-foreground">
              Use os botões acima para sincronizar/atualizar os dados Judit. Para editar campos do processo, volte para a aba "Resumo".
            </div>
          )}

          {!compact && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* COLUNA PRINCIPAL */}
            <div className="lg:col-span-2 space-y-6">
              {/* Identificação */}
              <section>
                <SectionHeader icon={FileText} title="Identificação" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {isNovo && (
                    <>
                      {tipoProcessoField}
                      <FormField label="Número do Processo (opcional)">
                        <Input
                          className={inputCls}
                          placeholder={
                            (form.tipo_processo || "judicial") === "administrativo"
                              ? "14152.127256/2023-39"
                              : (form.tipo_processo || "judicial") === "outro"
                                ? "Digite o número em qualquer formato"
                                : "0000000-00.0000.0.00.0000"
                          }
                          value={form.numero || ""}
                          maxLength={60}
                          onChange={(e) => {
                            const tipo = form.tipo_processo || "judicial";
                            const valor = tipo === "administrativo" || tipo === "outro"
                              ? e.target.value
                              : mascararCnjDigitacao(e.target.value);
                            update("numero", valor);
                            onNumeroChange?.(valor);
                          }}
                          onBlur={(e) => onNumeroChange?.(e.target.value)}
                        />
                      </FormField>
                    </>
                  )}
                  <FormField label="Pasta do Cliente">
                    <Input className={inputCls} value={form.pasta_cliente || ""} onChange={(e) => update("pasta_cliente", e.target.value)} />
                  </FormField>
                  <FormField label="Objeto da ação (assunto)" className="md:col-span-2">
                    <AssuntoPicker
                      coordenacaoIds={isUserAdmin ? (form.coordenacao_id ? [form.coordenacao_id] : []) : membrosCoordenacoes}
                      onSelect={(v) => update("assunto", v)}
                    />
                    <Textarea
                      rows={3}
                      className={cn("text-sm min-h-[72px] resize-y overflow-hidden", jcls("assunto"))}
                      value={form.assunto || ""}
                      onChange={(e) => {
                        update("assunto", e.target.value);
                        const el = e.currentTarget;
                        el.style.height = "auto";
                        el.style.height = el.scrollHeight + "px";
                      }}
                      ref={(el) => {
                        if (el) {
                          el.style.height = "auto";
                          el.style.height = el.scrollHeight + "px";
                        }
                      }}
                      onInput={(e) => {
                        const el = e.currentTarget;
                        el.style.height = "auto";
                        el.style.height = el.scrollHeight + "px";
                      }}
                    />
                  </FormField>
                  <FormField label="Responsáveis" className="md:col-span-2">
                    <SelecionarResponsaveisProcesso
                      processoId={processo.id}
                      value={responsaveis}
                      onChange={setResponsaveis}
                    />
                  </FormField>
                  <FormField label="Sistema Judicial">
                    <Select value={form.sistema || "__vazio"} onValueChange={(v) => update("sistema", v === "__vazio" ? "" : v)}>
                      <SelectTrigger className={cn(inputCls, jcls("sistema"))}><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__vazio">—</SelectItem>
                        {form.sistema && !SISTEMAS_JUDICIAIS.includes(form.sistema) && (
                          <SelectItem value={form.sistema}>{form.sistema}</SelectItem>
                        )}
                        {SISTEMAS_JUDICIAIS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FormField>
                  {!isNovo && tipoProcessoField}
                  <FormField label="Rito Processual">
                    <RitoProcessualSelect value={form.rito_processual} onChange={(v) => update("rito_processual", v)} className={cn(inputCls, jcls("rito_processual"))} />
                  </FormField>
                  <FormField label="Situação">
                    <Select value={form.status || "ativo"} onValueChange={(v) => update("status", v)}>
                      <SelectTrigger className={cn(inputCls, jcls("status"))}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ativo">Ativo</SelectItem>
                        <SelectItem value="arquivado_parcialmente">Arquivado Parcialmente</SelectItem>
                        <SelectItem value="arquivado_definitivamente">Arquivado Definitivamente</SelectItem>
                        <SelectItem value="suspenso">Suspenso</SelectItem>
                        <SelectItem value="encerrado">Encerrado</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormField>
                  {form.status === "encerrado" && (
                    <FormField label="Encerrado em (data e hora)">
                      {(() => {
                        const dh = (processo as any)?.data_hora_encerramento;
                        if (dh) {
                          return (
                            <Input
                              readOnly
                              className={cn(inputCls, "bg-muted/40")}
                              value={new Date(dh).toLocaleString("pt-BR", {
                                day: "2-digit", month: "2-digit", year: "numeric",
                                hour: "2-digit", minute: "2-digit",
                              })}
                            />
                          );
                        }
                        // Processos encerrados antes da regra automática: permite
                        // preenchimento manual; se deixado em branco, o sistema
                        // registra a data/hora atual no momento do salvamento.
                        const isoToDatetimeLocal = (iso: string) => {
                          const d = new Date(iso);
                          const pad = (n: number) => String(n).padStart(2, "0");
                          return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
                        };
                        return (
                          <div className="space-y-1">
                            <Input
                              type="datetime-local"
                              className={cn(inputCls)}
                              value={encerradoEm ? isoToDatetimeLocal(encerradoEm) : ""}
                              onChange={(e) => {
                                const v = e.target.value;
                                setEncerradoEm(v ? new Date(v).toISOString() : null);
                              }}
                            />
                            <p className="text-[10px] text-muted-foreground">
                              Preencha manualmente ou será registrado automaticamente ao salvar.
                            </p>
                          </div>
                        );
                      })()}
                    </FormField>
                  )}
                  {form.status === "encerrado" && (
                    <FormField label="Motivo do Encerramento *" className="md:col-span-2">
                      <Textarea
                        rows={2}
                        required
                        placeholder="Descreva o motivo do encerramento (obrigatório)"
                        className={cn(
                          "text-sm min-h-[60px]",
                          !String(form.motivo_encerramento || "").trim() && "border-destructive focus-visible:ring-destructive"
                        )}
                        value={form.motivo_encerramento || ""}
                        onChange={(e) => update("motivo_encerramento", e.target.value)}
                      />
                    </FormField>
                  )}
                  <FormField label="Classe CNJ">
                    <Input className={cn(inputCls, jcls("classe"))} value={form.classe || ""} onChange={(e) => update("classe", e.target.value)} />
                  </FormField>
                  <FormField label="Natureza">
                    <Input className={cn(inputCls, jcls("natureza"))} value={form.natureza || ""} onChange={(e) => update("natureza", e.target.value)} />
                  </FormField>
                  <FormField label="Área">
                    <Input className={cn(inputCls, jcls("area"))} value={form.area || ""} onChange={(e) => update("area", e.target.value)} />
                  </FormField>
                  <FormField label="Coordenação Responsável">
                    <Select
                      value={form.coordenacao_id || "__none__"}
                      onValueChange={(v) => update("coordenacao_id", v === "__none__" ? "" : v)}
                    >
                      <SelectTrigger className={cn(inputCls, jcls("coordenacao_id"))}>
                        <SelectValue placeholder="Selecione a coordenação" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Nenhuma</SelectItem>
                        {(coordenacoesTarefa as any[]).map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Outras Coordenações Responsáveis">
                    <CoordenacoesResponsaveisPicker
                      processoId={processo?.id}
                      coordenacaoPrincipalId={form.coordenacao_id || null}
                      onPrincipalChange={(nova) => update("coordenacao_id", nova || "")}
                    />
                  </FormField>
                  {(processo?.id || isNovo) && (
                    <FormField label="Etiquetas" className="md:col-span-2">
                      <div className="space-y-1">
                        <EtiquetaPicker
                          entidade="processo"
                          entidadeId={processo?.id ?? null}
                          {...(isNovo ? { etiquetaIds: etiquetasNovo, onSelecaoLocalChange: setEtiquetasNovo } : {})}
                          coordenacaoId={form.coordenacao_id || null}
                        />
                        <p className="text-[11px] text-muted-foreground">
                          As etiquetas aplicadas ao processo são replicadas automaticamente para
                          todos os prazos, tarefas, audiências, eventos e parcelamentos dele.
                        </p>
                      </div>
                    </FormField>
                  )}
                  <FormField label="Fase Processual">
                    {(() => {
                      const FASES = ["Conhecimento", "Instrutória", "Recursal", "Execução"];
                      const isPreset = FASES.includes(form.fase || "");
                      const isOutros = !!form.fase && !isPreset;
                      const selectValue = isPreset ? form.fase : (isOutros ? "__outros__" : "");
                      return (
                        <div className="space-y-1.5">
                          <Select
                            value={selectValue}
                            onValueChange={(v) => {
                              if (v === "__outros__") update("fase", form.fase && !isPreset ? form.fase : " ");
                              else update("fase", v);
                            }}
                          >
                            <SelectTrigger className={cn(inputCls, jcls("fase"))}><SelectValue placeholder="Selecione" /></SelectTrigger>
                            <SelectContent>
                              {FASES.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                              <SelectItem value="__outros__">+ Outros</SelectItem>
                            </SelectContent>
                          </Select>
                          {(selectValue === "__outros__" || isOutros) && (
                            <Input
                              className={cn(inputCls, jcls("fase"))}
                              placeholder="Digite a fase"
                              value={isPreset ? "" : (form.fase || "").trim()}
                              onChange={(e) => update("fase", e.target.value)}
                            />
                          )}
                        </div>
                      );
                    })()}
                  </FormField>
                </div>
              </section>

              {/* Tribunal / Órgão */}
              <section>
                <SectionHeader icon={Scale} title="Tribunal e Órgão Julgador" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <FormField label="Tribunal">
                    <Input className={cn(inputCls, jcls("tribunal"))} value={form.tribunal || ""} onChange={(e) => update("tribunal", e.target.value)} />
                  </FormField>
                  <FormField label="Justiça">
                    <Input className={cn(inputCls, jcls("justica"))} value={form.justica || ""} onChange={(e) => update("justica", e.target.value)} />
                  </FormField>
                  <FormField label="Instância">
                    <Select value={form.instancia || ""} onValueChange={(v) => update("instancia", v)}>
                      <SelectTrigger className={cn(inputCls, jcls("instancia"))}><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1ª Instância">1ª Instância</SelectItem>
                        <SelectItem value="2ª Instância">2ª Instância</SelectItem>
                        <SelectItem value="STJ">STJ</SelectItem>
                        <SelectItem value="TST">TST</SelectItem>
                        <SelectItem value="STF">STF</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Órgão Julgador" className="md:col-span-2">
                    <Input className={cn(inputCls, jcls("orgao_julgador"))} value={form.orgao_julgador || ""} onChange={(e) => update("orgao_julgador", e.target.value)} />
                  </FormField>
                  <FormField label="Vara / Câmara">
                    <Input className={cn(inputCls, jcls("vara"))} value={form.vara || ""} onChange={(e) => update("vara", e.target.value)} />
                  </FormField>
                  <FormField label="Comarca">
                    <Input className={cn(inputCls, jcls("comarca"))} value={form.comarca || ""} onChange={(e) => update("comarca", e.target.value)} />
                  </FormField>
                  <FormField label="UF">
                    <Input className={cn(inputCls, jcls("uf"))} value={form.uf || ""} onChange={(e) => update("uf", e.target.value)} />
                  </FormField>
                </div>
              </section>

              {/* Partes / Envolvidos */}
              <section>
                <SectionHeader icon={Users} title="Partes e Envolvidos" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <FormField label="Cliente (cadastro)">
                      <div className="flex flex-wrap items-center gap-2">
                        <Popover open={clienteBuscaOpen} onOpenChange={setClienteBuscaOpen}>
                          <PopoverTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              role="combobox"
                              className={cn(
                                inputCls,
                                "flex-1 min-w-[280px] justify-between font-normal",
                                !form.cliente_id && "text-muted-foreground",
                              )}
                            >
                              <span className="truncate text-left">
                                {clienteSelecionadoNome || "Selecione o cliente"}
                              </span>
                              <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent
                            className="w-[min(680px,90vw)] p-0"
                            align="start"
                          >
                            <Command>
                              <CommandInput placeholder="Buscar cliente pelo nome..." />
                              <CommandList className="max-h-72">
                                <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                                <CommandGroup>
                                  <CommandItem
                                    value="Sem cliente vinculado"
                                    onSelect={() => {
                                      update("cliente_id", null);
                                      setClienteBuscaOpen(false);
                                    }}
                                  >
                                    Sem cliente vinculado
                                  </CommandItem>
                                  {clientesLista.map((c: any) => (
                                    <CommandItem
                                      key={c.id}
                                      value={c.nome}
                                      onSelect={() => {
                                        update("cliente_id", c.id);
                                        setClienteBuscaOpen(false);
                                      }}
                                    >
                                      <CheckCircle
                                        className={cn(
                                          "mr-2 h-3.5 w-3.5 shrink-0",
                                          form.cliente_id === c.id ? "opacity-100" : "opacity-0",
                                        )}
                                      />
                                      <span className="whitespace-normal break-words">{c.nome}</span>
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 shrink-0"
                          title="Cadastrar novo cliente"
                          onClick={() => { setClienteEmEdicao(null); setClienteDialogOpen(true); }}
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" /> Novo
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 shrink-0"
                          disabled={!form.cliente_id}
                          title="Alterar o nome/dados do cliente selecionado"
                          onClick={async () => {
                            const { data, error } = await supabase
                              .from("clientes")
                              .select("*")
                              .eq("id", form.cliente_id)
                              .maybeSingle();
                            if (error || !data) {
                              toast.error("Não foi possível carregar o cliente.");
                              return;
                            }
                            setClienteEmEdicao(data);
                            setClienteDialogOpen(true);
                          }}
                        >
                          Alterar nome
                        </Button>
                      </div>
                    </FormField>
                  </div>

                  <FormField label="Cliente / Envolvido (texto livre)">
                    <Input
                      className={inputCls}
                      value={form.nome_cliente_envolvido || ""}
                      onChange={(e) => update("nome_cliente_envolvido", e.target.value)}
                    />
                  </FormField>
                  <FormField label="Polo Ativo (Reclamante / Autor)">
                    <Textarea className={cn("text-sm min-h-[60px]", jcls("polo_ativo"))} value={form.polo_ativo || ""} onChange={(e) => update("polo_ativo", e.target.value)} />
                  </FormField>
                  <FormField label="Substituído (pessoa física representada)">
                    <Input className={inputCls} placeholder="Quando o sindicato atua em nome de uma pessoa" value={form.substituido_nome || ""} onChange={(e) => update("substituido_nome", e.target.value)} />
                  </FormField>
                  <FormField label="Processo coletivo de origem">
                    <Input className={inputCls} value={form.processo_coletivo_origem || ""} onChange={(e) => update("processo_coletivo_origem", e.target.value)} />
                  </FormField>
                  <FormField label="Polo Passivo (Reclamado / Réu)">
                    <Textarea className={cn("text-sm min-h-[60px]", jcls("polo_passivo"))} value={form.polo_passivo || ""} onChange={(e) => update("polo_passivo", e.target.value)} />
                  </FormField>
                  <FormField label="Reclamante (Judit)">
                    <Input className={cn(inputCls, jcls("reclamante"))} value={form.reclamante || ""} onChange={(e) => update("reclamante", e.target.value)} />
                  </FormField>
                  <FormField label="Reclamados (Judit)">
                    <Input className={cn(inputCls, jcls("reclamados"))} value={form.reclamados || ""} onChange={(e) => update("reclamados", e.target.value)} />
                  </FormField>
                  <FormField label="Terceiros Envolvidos" className="md:col-span-2">
                    <Textarea
                      rows={2}
                      className={cn("text-sm min-h-[50px] resize-y overflow-hidden", jcls("terceiro_envolvido"))}
                      value={form.terceiro_envolvido || ""}
                      onChange={(e) => update("terceiro_envolvido", e.target.value)}
                      ref={(el) => { if (el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; } }}
                      onInput={(e) => { const el = e.currentTarget; el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; }}
                    />
                  </FormField>
                  <FormField label="Pedidos" className="md:col-span-2">
                    <Textarea
                      rows={3}
                      className={cn("text-sm min-h-[60px] resize-y overflow-hidden", jcls("pedidos"))}
                      value={form.pedidos || ""}
                      onChange={(e) => update("pedidos", e.target.value)}
                      ref={(el) => { if (el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; } }}
                      onInput={(e) => { const el = e.currentTarget; el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; }}
                    />
                  </FormField>
                  <FormField label="Empresa Terceirizada">
                    <Input className={cn(inputCls, jcls("empresa_terceirizada"))} value={form.empresa_terceirizada || ""} onChange={(e) => update("empresa_terceirizada", e.target.value)} />
                  </FormField>
                  <FormField label="Segredo de Justiça">
                    <div className="flex items-center gap-2 h-9">
                      <Checkbox
                        checked={!!form.segredo_justica}
                        onCheckedChange={(c) => update("segredo_justica", c === true)}
                      />
                      <span className="text-sm text-muted-foreground">Processo em segredo de justiça</span>
                    </div>
                  </FormField>
                  <FormField label="Processos Relacionados" className="md:col-span-2">
                    <Textarea
                      rows={2}
                      className={cn("text-sm min-h-[50px] resize-y overflow-hidden", jcls("processos_relacionados"))}
                      value={form.processos_relacionados || ""}
                      onChange={(e) => update("processos_relacionados", e.target.value)}
                      ref={(el) => { if (el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; } }}
                      onInput={(e) => { const el = e.currentTarget; el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; }}
                    />
                  </FormField>
                </div>
              </section>

              {/* Testemunhas */}
              {!isNovo && processo?.id && (
                <section>
                  <TestemunhasSection processoId={processo.id} />
                </section>
              )}

              {/* Datas */}
              <section>
                <SectionHeader icon={Activity} title="Datas Processuais" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <FormField label="Distribuição">
                    <Input type="date" className={cn(inputCls, jcls("data_distribuicao"))} value={form.data_distribuicao || ""} onChange={(e) => update("data_distribuicao", e.target.value)} />
                  </FormField>
                  <FormField label="Recebimento">
                    <Input type="date" className={cn(inputCls, jcls("data_recebimento"))} value={form.data_recebimento || ""} onChange={(e) => update("data_recebimento", e.target.value)} />
                  </FormField>
                  <FormField label="Citação">
                    <Input type="date" className={cn(inputCls, jcls("data_citacao"))} value={form.data_citacao || ""} onChange={(e) => update("data_citacao", e.target.value)} />
                  </FormField>
                </div>
              </section>

              {/* Financeiro */}
              <section>
                <SectionHeader icon={DollarSign} title="Financeiro e Contingenciamento" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <FormField label="Valor da Causa">
                    <CurrencyInputBRL className={cn(inputCls, jcls("valor_causa"))} value={form.valor_causa ?? ""} onChange={(v) => update("valor_causa", v)} />
                  </FormField>
                  <FormField label="Valor da Condenação">
                    <CurrencyInputBRL className={inputCls} value={form.valor_condenacao ?? ""} onChange={(v) => update("valor_condenacao", v)} />
                  </FormField>
                  <FormField label="Valor Provisionado">
                    <CurrencyInputBRL className={inputCls} value={form.valor_provisionado ?? ""} onChange={(v) => update("valor_provisionado", v)} />
                  </FormField>
                  <FormField label="Posição do Cliente">
                    <Input className={inputCls} value={form.ativo_passivo || ""} onChange={(e) => update("ativo_passivo", e.target.value)} />
                  </FormField>
                  <FormField label="Tipo de Responsabilidade">
                    <Input className={inputCls} value={form.responsabilidade_tipo || ""} onChange={(e) => update("responsabilidade_tipo", e.target.value)} />
                  </FormField>
                  <FormField label="Risco Atual">
                    <Input className={inputCls} value={form.risco_atual || ""} onChange={(e) => update("risco_atual", e.target.value)} />
                  </FormField>
                  <FormField label="Probabilidade">
                    <Input className={inputCls} value={form.probabilidade || ""} onChange={(e) => update("probabilidade", e.target.value)} />
                  </FormField>
                  <FormField label="Risco">
                    <Input className={inputCls} value={form.risco || ""} onChange={(e) => update("risco", e.target.value)} />
                  </FormField>
                  <FormField label="Função / Cargo">
                    <Input className={inputCls} value={form.funcao || ""} onChange={(e) => update("funcao", e.target.value)} />
                  </FormField>
                  <FormField label="Advogado Externo" className="md:col-span-2">
                    <Input className={inputCls} value={form.advogado_externo || ""} onChange={(e) => update("advogado_externo", e.target.value)} />
                  </FormField>
                </div>
              </section>

              {/* Pastas e descrição */}
              <section>
                <SectionHeader icon={Building2} title="Pastas e Descrição" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <FormField label="Pasta Física">
                    <Input className={inputCls} value={form.pasta_fisica || ""} onChange={(e) => update("pasta_fisica", e.target.value)} />
                  </FormField>
                  <FormField label="Descrição" className="md:col-span-2">
                    <Textarea className="text-sm min-h-[80px]" value={form.descricao || ""} onChange={(e) => update("descricao", e.target.value)} />
                  </FormField>
                  <FormField label="Observação do advogado" className="md:col-span-2">
                    <Textarea
                      className="text-sm min-h-[100px]"
                      value={form.observacao_advogado || ""}
                      onChange={(e) => update("observacao_advogado", e.target.value)}
                      placeholder="Registre uma observação jurídica sobre este processo..."
                    />
                  </FormField>
                </div>
              </section>

              {(processo as any)?.judit_ia_observacoes && (
                <section>
                  <SectionHeader icon={Sparkles} title="Observações da IA (Anexos Judit)" />
                  <Textarea
                    className="text-sm min-h-[120px] font-mono bg-emerald-50/40 dark:bg-emerald-950/20"
                    value={(processo as any).judit_ia_observacoes || ""}
                    readOnly
                  />
                </section>
              )}
            </div>

            {/* COLUNA LATERAL — cards de status / pendências */}
            <div className="space-y-4">
              {isNovo ? (
                <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  Salve o processo para habilitar Pendências, Depósitos Recursais e Custas Processuais.
                </div>
              ) : (
                <>
                  <PendenciasProcessoCard
                    audiencias={audiencias}
                    intimacoes={intimacoes}
                    tarefas={tarefas}
                    movimentacoes={movimentacoes}
                    eventosAgenda={eventosAgenda}
                    processoId={processo?.id}
                    processoNumero={processo?.numero}
                    onNavigate={onNavigate}
                  />
                  <DepositosRecursaisCard processoId={processo.id} />
                  <CustasProcessuaisCard processoId={processo.id} />
                </>
              )}

              {/* Metadados sistema */}
              <div className="text-[11px] text-muted-foreground space-y-0.5 pt-2 border-t">
                {processo.created_at && (
                  <div>Criado: {new Date(processo.created_at).toLocaleString("pt-BR")}</div>
                )}
                {processo.updated_at && (
                  <div>Atualizado: {new Date(processo.updated_at).toLocaleString("pt-BR")}</div>
                )}
                {processo.coordenacao?.nome && (
                  <div>Coordenação: <span className="text-foreground font-medium">{processo.coordenacao.nome}</span></div>
                )}
                {(processo.cliente?.nome || processo.nome_cliente_envolvido) && (
                  <div>Cliente: <span className="text-foreground font-medium">{processo.cliente?.nome || processo.nome_cliente_envolvido}</span></div>
                )}
              </div>
            </div>
          </div>
          )}
        </CardContent>
      </Card>
      {!compact && (
        <div className="flex flex-wrap items-center gap-6 px-4 py-3 border-t text-sm">
          <div className="w-full">
            <AcompanhamentoEspecialToggle
              processoId={processo.id}
              acompanhamentoEspecial={!!(processo as any).acompanhamento_especial}
              frequenciaDiaria={(processo as any).acompanhamento_freq_diaria ?? 1}
              comAnexos={!!(processo as any).acompanhamento_com_anexos}
              tribunaisSuperiores={!!(processo as any).acompanhamento_tribunais_superiores}
              ultimaMovimentacao={(processo as any).acompanhamento_ultimo_step_date ?? null}
              marcadoEm={(processo as any).acompanhamento_ativado_em ?? null}
              resumoIa={!!(processo as any).acompanhamento_ia}
              coordenacaoId={form.coordenacao_id || processo.coordenacao_id || null}
              onLocalChange={(patch) => Object.assign(acompNovoRef.current, patch)}
            />
            {processo?.id && <UltimoSaneamentoProcesso processoId={processo.id} />}
          </div>
          {processo?.id && (
            <div className="w-full border-t pt-3">
              <MonitoramentoDjenTermosProcesso
                processoId={processo.id}
                numero={numeroCorrigido ?? processo.numero}
                coordenacaoId={form.coordenacao_id || processo.coordenacao_id || null}
              />
            </div>
          )}
        </div>
      )}
      {!onAddItem && processo?.id && processo?.numero && (
        <CriarAudienciaProcessoDialog
          open={criarAudienciaOpen}
          onOpenChange={setCriarAudienciaOpen}
          processoId={processo.id}
          processoNumero={processo.numero}
        />
      )}
      {!onAddItem && processo?.id && (
        <>
          <EventoDialog
            open={novoEventoOpen}
            onOpenChange={setNovoEventoOpen}
            evento={null}
            defaultProcessoId={processo.id}
          />
          <PrazoDialog
            open={novoPrazoOpen}
            onOpenChange={setNovoPrazoOpen}
            prazo={null}
            defaultProcessoId={processo.id}
          />
          <NovaTarefaDialog
            open={novaTarefaOpen}
            onOpenChange={setNovaTarefaOpen}
            coordenacoes={coordenacoesMinhas as any}
            processoPreSelecionado={{ id: processo.id, numero: processo.numero }}
          />
        </>
      )}
      <ClienteDialog
        open={clienteDialogOpen}
        onOpenChange={(o) => { setClienteDialogOpen(o); if (!o) setClienteEmEdicao(null); }}
        cliente={clienteEmEdicao}
        onSaved={async (c) => {
          update("cliente_id", c.id);
          // Cria (ou reaproveita) a etiqueta com o nome do cliente na
          // coordenação do processo e aplica nos processos/casos dele.
          const etiquetaId = await garantirEtiquetaCliente({
            clienteId: c.id,
            nome: c.nome,
            coordenacaoId: form.coordenacao_id || null,
          });
          await queryClient.invalidateQueries({ queryKey: ["clientes-select-processo"] });
          if (etiquetaId) {
            await queryClient.invalidateQueries({ queryKey: ["etiquetas"] });
            await queryClient.invalidateQueries({ queryKey: ["etiquetas-itens"] });
          }
          if (processo?.id) queryClient.invalidateQueries({ queryKey: ["processo", processo.id] });
        }}
      />
      <AlertDialog open={confirmarSuperiores} onOpenChange={setConfirmarSuperiores}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Buscar nos tribunais superiores?</AlertDialogTitle>
            <AlertDialogDescription>
              {AVISO_CUSTO_SUPERIORES} A consulta é sempre nova e não altera o formulário; o resultado aparece na
              aba Análise Judit.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                setConfirmarSuperiores(false);
                await handleFetchJuditOnly(false, true, true);
                onNavigate?.("analise-judit");
              }}
            >
              Buscar e pagar o adicional
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!processoExistente} onOpenChange={(o) => { if (!o) setProcessoExistente(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Número de processo já cadastrado</AlertDialogTitle>
            <AlertDialogDescription>
              O processo <span className="font-medium">{processoExistente?.numero}</span> já existe no sistema
              {processoExistente?.created_at
                ? ` (cadastrado em ${new Date(processoExistente.created_at).toLocaleDateString("pt-BR")})`
                : ""}
              . Você pode abrir o processo existente e completar apenas os campos que estão vazios lá — nada que
              já está preenchido será sobrescrito. Se o número estiver errado, cancele e corrija.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={adotandoExistente}>Cancelar e corrigir o número</AlertDialogCancel>
            <AlertDialogAction
              disabled={adotandoExistente}
              onClick={(e) => { e.preventDefault(); adotarProcessoExistente(); }}
            >
              {adotandoExistente && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Abrir e completar o processo existente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
});