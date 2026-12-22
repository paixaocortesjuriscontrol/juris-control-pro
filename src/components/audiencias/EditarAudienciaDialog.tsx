import { useLembretePersonalizado } from "@/hooks/useLembretePersonalizado";
import { LembretePersonalizadoCard } from "@/components/shared/LembretePersonalizadoCard";
import { PrazosVinculadosAudiencia, type PrazosAudienciaHandle } from "./PrazosVinculadosAudiencia";
import { WorkflowsVinculadosAudiencia, type WorkflowsAudienciaHandle } from "./WorkflowsVinculadosAudiencia";
import { preservarDataAudiencia } from "@/lib/preservarDataAudiencia";
import { somenteCamposAlterados } from "@/lib/somenteCamposAlterados";
import { situacoesDisponiveis } from "@/constants/situacoesItem";
import { usePermissoesSituacao } from "@/hooks/usePermissoesSituacao";
import { useState, useEffect, useRef } from "react";
import { usePodeCancelarItens } from "@/hooks/usePodeCancelarItens";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Save, CalendarClock, CopyPlus } from "lucide-react";
import { AudienciaDetectada } from "@/hooks/useAudienciasDetectadas";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format, parseISO, isValid } from "date-fns";
import { SelecionarAdvogadosAudiencia } from "./SelecionarAdvogadosAudiencia";
import { ItemAbas } from "@/components/comum/ItemAbas";
import { ReagendarAudienciaDialog } from "./ReagendarAudienciaDialog";
import { HistoricoReagendamentosAudiencia } from "./HistoricoReagendamentosAudiencia";
import { AudienciaVinculoBadges } from "./AudienciaVinculoBadges";
import { invalidarItensAgenda } from "@/lib/invalidarItensAgenda";
import { ModeloTituloPicker } from "@/components/modelos/ModeloTituloPicker";
import { EtiquetaPicker } from "@/components/etiquetas/EtiquetaPicker";
import { resolverPadroes } from "@/lib/aplicarPadroesModelo";
import { usePodeAlterarDatas } from "@/hooks/usePodeAlterarDatas";
import { usePodeReagendar } from "@/hooks/usePodeReagendar";
import { PeoplePicker } from "@/components/shared/PeoplePicker";
import {
  useCoordenadoresDaCoordenacao,
  useEnvolvidosFixosDaCoordenacao,
} from "@/hooks/useCoordenadoresDaCoordenacao";
import { mensagemPessoasObrigatorias } from "@/lib/pessoasAtividadeObrigatoria";

interface Props {
  audiencia: AudienciaDetectada | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inline?: boolean;
  embedded?: boolean;
  invalidateKey?: unknown[];
}

export function EditarAudienciaDialog({ audiencia, open, onOpenChange, inline = false, embedded = false, invalidateKey }: Props) {
  const queryClient = useQueryClient();
  const prazosRef = useRef<PrazosAudienciaHandle>(null);
  const workflowsRef = useRef<WorkflowsAudienciaHandle>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { podeCancelar } = usePodeCancelarItens();
  const { podeUsarSituacao, situacaoAtiva, comentarioObrigatorio } = usePermissoesSituacao(((audiencia as any)?.coordenacao_id as string) || null, "AUDIÊNCIA");
  const { datasBloqueadas, motivoBloqueio } = usePodeAlterarDatas(
    ((audiencia as any)?.coordenacao_id as string) || null,
    "AUDIÊNCIA",
  );
  const { podeReagendar } = usePodeReagendar(((audiencia as any)?.coordenacao_id as string) || null, "AUDIÊNCIA");
  const [selectedAdvogados, setSelectedAdvogados] = useState<string[]>([]);
  const [envolvidosIds, setEnvolvidosIds] = useState<string[]>([]);
  const coordenacaoDaAudiencia = ((audiencia as any)?.coordenacao_id as string) || null;
  const { data: responsaveisFixosIds = [] } = useCoordenadoresDaCoordenacao(coordenacaoDaAudiencia, "AUDIÊNCIA");
  const { data: envolvidosFixosIds = [] } = useEnvolvidosFixosDaCoordenacao(coordenacaoDaAudiencia, "AUDIÊNCIA");
  const [reagendarModo, setReagendarModo] = useState<"reagendar" | "nova" | null>(null);
  const [statusInicial, setStatusInicial] = useState<string>("pendente");
  const [comentarioSituacao, setComentarioSituacao] = useState("");
  /** Padrões aplicados pelo último modelo escolhido (para limpar ao trocar) */
  const modeloPadroesRef = useRef<Record<string, string> | null>(null);
  const [formData, setFormData] = useState({
    titulo: "",
    data_audiencia: "",
    hora: "",
    hora_local: "",
    hora_brasilia: "",
    processo_numero: "",
    tipo_audiencia: "",
    vara_camara: "",
    comarca: "",
    polo_ativo: "",
    cliente: "",
    terceirizado: "",
    resumo_objeto: "",
    funcao: "",
    preposto: "",
    testemunhas: "",
    advogado: "",
    observacoes: "",
    status: "pendente",
    providencias_tomadas: "",
    modalidade: "",
    equipe: "",
    nucleo_origem: "",
    dossie: "",
  });

  const lembrete = useLembretePersonalizado("audiencias_detectadas", audiencia?.id, open, formData.data_audiencia, coordenacaoDaAudiencia);

  // Buscar advogados vinculados à audiência
  const { data: advogadosVinculados = [] } = useQuery({
    queryKey: ["audiencia-advogados", audiencia?.id],
    queryFn: async () => {
      if (!audiencia?.id) return [];
      const { data, error } = await supabase
        .from("audiencias_advogados")
        .select("advogado_id")
        .eq("audiencia_id", audiencia.id);

      if (error) throw error;
      return data.map(a => a.advogado_id);
    },
    enabled: !!audiencia?.id && open,
  });

  // Buscar envolvidos (acompanham) vinculados à audiência
  const { data: envolvidosVinculados = [] } = useQuery({
    queryKey: ["audiencia-envolvidos", audiencia?.id],
    queryFn: async () => {
      if (!audiencia?.id) return [] as string[];
      const { data, error } = await supabase
        .from("audiencia_envolvidos")
        .select("usuario_id")
        .eq("audiencia_id", audiencia.id);
      if (error) throw error;
      return (data || []).map((e: any) => e.usuario_id).filter(Boolean) as string[];
    },
    enabled: !!audiencia?.id && open,
  });

  useEffect(() => {
    setEnvolvidosIds(envolvidosVinculados);
  }, [JSON.stringify(envolvidosVinculados)]);

  // Fixos da coordenação entram sempre (e ficam travados na tela)
  useEffect(() => {
    if (envolvidosFixosIds.length === 0) return;
    setEnvolvidosIds((prev) => Array.from(new Set([...prev, ...envolvidosFixosIds])));
  }, [JSON.stringify(envolvidosFixosIds)]);

  useEffect(() => {
    if (responsaveisFixosIds.length === 0) return;
    setSelectedAdvogados((prev) => Array.from(new Set([...prev, ...responsaveisFixosIds])));
  }, [JSON.stringify(responsaveisFixosIds)]);

  useEffect(() => {
    if (audiencia) {
      let dataFormatted = "";
      if (audiencia.data_audiencia) {
        try {
          const date = parseISO(audiencia.data_audiencia);
          if (isValid(date)) {
            dataFormatted = format(date, "yyyy-MM-dd");
          }
        } catch {
          dataFormatted = "";
        }
      }

      setFormData({
        titulo: (audiencia as any).titulo || audiencia.tipo_audiencia || "",
        data_audiencia: dataFormatted,
        hora: audiencia.hora || "",
        hora_local: audiencia.hora_local || "",
        hora_brasilia: audiencia.hora_brasilia || "",
        processo_numero: audiencia.processo_numero || "",
        tipo_audiencia: audiencia.tipo_audiencia || "",
        vara_camara: audiencia.vara_camara || "",
        comarca: audiencia.comarca || "",
        polo_ativo: audiencia.polo_ativo || "",
        cliente: audiencia.cliente || "",
        terceirizado: audiencia.terceirizado || "",
        resumo_objeto: audiencia.resumo_objeto || "",
        funcao: audiencia.funcao || "",
        preposto: audiencia.preposto || "",
        testemunhas: audiencia.testemunhas || "",
        advogado: audiencia.advogado || "",
        observacoes: audiencia.observacoes || "",
        status: audiencia.status || "pendente",
        providencias_tomadas: audiencia.providencias_tomadas || "",
        modalidade: audiencia.modalidade || "",
        equipe: audiencia.equipe || "",
        nucleo_origem: audiencia.nucleo_origem || "",
        dossie: audiencia.dossie || "",
      });
      setStatusInicial(audiencia.status || "pendente");
      setComentarioSituacao("");
    }
  }, [audiencia]);

  // Atualizar advogados selecionados quando carregar os vinculados
  useEffect(() => {
    if (advogadosVinculados.length > 0) {
      setSelectedAdvogados(advogadosVinculados);
    } else if (audiencia) {
      setSelectedAdvogados([]);
    }
  }, [advogadosVinculados, audiencia]);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audiencia) return;

    const erroPessoas = mensagemPessoasObrigatorias(
      [...responsaveisFixosIds, ...selectedAdvogados],
      [...envolvidosFixosIds, ...envolvidosIds],
    );
    if (erroPessoas) {
      toast.error(erroPessoas);
      return;
    }

    const situacaoMudou = formData.status !== statusInicial;
    if (situacaoMudou && comentarioObrigatorio && !comentarioSituacao.trim()) {
      toast.error("Comentário obrigatório para mudar a situação");
      return;
    }


    setIsLoading(true);
    try {
      // Converter data para formato ISO completo (timestamp with time zone)
      let dataAudienciaISO: string | null = null;
      if (formData.data_audiencia) {
        // Criar data com hora 12:00 para evitar problemas de timezone
        dataAudienciaISO = `${formData.data_audiencia}T12:00:00.000Z`;
      }

      const updateData: Record<string, any> = {
        ...await lembrete.campos(),
        titulo: formData.titulo?.trim() || null,
        data_audiencia: dataAudienciaISO,
        hora: formData.hora || null,
        hora_local: formData.hora_local || null,
        hora_brasilia: formData.hora_brasilia || null,
        processo_numero: formData.processo_numero || null,
        tipo_audiencia: formData.tipo_audiencia || null,
        vara_camara: formData.vara_camara || null,
        comarca: formData.comarca || null,
        polo_ativo: formData.polo_ativo || null,
        cliente: formData.cliente || null,
        terceirizado: formData.terceirizado || null,
        resumo_objeto: formData.resumo_objeto || null,
        funcao: formData.funcao || null,
        preposto: formData.preposto || null,
        testemunhas: formData.testemunhas || null,
        advogado: formData.advogado || null,
        observacoes: formData.observacoes || null,
        status: formData.status,
        providencias_tomadas: formData.providencias_tomadas || null,
        modalidade: formData.modalidade || null,
        equipe: formData.equipe || null,
        nucleo_origem: formData.nucleo_origem || null,
        dossie: formData.dossie || null,
      };

      // Se marcando como tratado, registrar quem e quando
      if (formData.status === "tratado" && audiencia.status !== "tratado") {
        const { data: { user } } = await supabase.auth.getUser();
        updateData.tratado_por = user?.id;
        updateData.tratado_em = new Date().toISOString();
      }

      const { data: originalDb } = await supabase
        .from('audiencias_detectadas')
        .select('*')
        .eq('id', audiencia.id)
        .maybeSingle();
      const base: any = originalDb ?? audiencia;
      updateData.data_audiencia = preservarDataAudiencia(updateData.data_audiencia, base);
      const { error } = await supabase
        .from('audiencias_detectadas')
        .update((() => { const d = somenteCamposAlterados(updateData, base); return Object.keys(d).length ? d : { status: formData.status }; })())
        .eq('id', audiencia.id);

      if (error) throw error;

      // Comentário obrigatório da mudança de situação → histórico do item
      if (situacaoMudou && comentarioSituacao.trim()) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.id) {
          const { error: comErr } = await supabase.from("comentarios_audiencias").insert({
            audiencia_id: audiencia.id,
            autor_id: user.id,
            conteudo: `[Situação: ${statusInicial} → ${formData.status}] ${comentarioSituacao.trim()}`,
          });
          if (comErr) console.error("Falha ao gravar comentário da situação:", comErr);
        }
      }

      // Atualizar advogados vinculados
      // Primeiro remove todos os existentes
      await supabase
        .from('audiencias_advogados')
        .delete()
        .eq('audiencia_id', audiencia.id);

      // Depois insere os novos
      if (selectedAdvogados.length > 0) {
        const advogadosInsert = selectedAdvogados.map(advogadoId => ({
          audiencia_id: audiencia.id,
          advogado_id: advogadoId,
        }));

        const { error: advError } = await supabase
          .from('audiencias_advogados')
          .insert(advogadosInsert);

        if (advError) {
          console.error('Erro ao vincular advogados:', advError);
        }
      }

      // Atualizar envolvidos (acompanham)
      await supabase
        .from('audiencia_envolvidos')
        .delete()
        .eq('audiencia_id', audiencia.id);

      const envolvidosFinais = Array.from(new Set([...envolvidosFixosIds, ...envolvidosIds]));
      if (envolvidosFinais.length > 0) {
        const { error: envError } = await supabase
          .from('audiencia_envolvidos')
          .insert(envolvidosFinais.map((usuarioId) => ({
            audiencia_id: audiencia.id,
            usuario_id: usuarioId,
          })));
        if (envError) console.error('Erro ao vincular envolvidos:', envError);
      }

      await prazosRef.current?.salvar(audiencia.id);
      await workflowsRef.current?.salvar(audiencia.id);
      await invalidarItensAgenda(queryClient, [
        invalidateKey as unknown[],
        ['audiencia-advogados', audiencia.id],
        ['audiencia-envolvidos', audiencia.id],
        ['audiencias-pessoas'],
        ['audiencia-responsaveis-resumo', audiencia.id],
      ].filter(Boolean) as unknown[][]);
      toast.success('Audiência atualizada com sucesso!');
      setStatusInicial(formData.status);
      setComentarioSituacao("");
      onOpenChange(false);
    } catch (error: any) {
      toast.error(`Erro ao atualizar: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const formId = `editar-audiencia-form-${audiencia?.id ?? 'new'}`;
  const formBody = (
    <form id={formId} onSubmit={handleSubmit} className="space-y-4">
      <LembretePersonalizadoCard controle={lembrete} />
          <AudienciaVinculoBadges
            audienciaId={audiencia?.id}
            originadaDe={(audiencia as any)?.originada_de ?? null}
          />
          {formData.status !== statusInicial && (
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
          {/* Título — sempre visível, igual ao cadastro */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="titulo_audiencia" className="text-sm font-medium">
                Título da audiência
              </Label>
              <div className="flex items-center gap-1.5">
                {audiencia?.id && (
                  <EtiquetaPicker
                    entidade="audiencia"
                    entidadeId={audiencia.id}
                    coordenacaoId={(audiencia as any)?.coordenacao_id ?? null}
                    compact
                  />
                )}
                <ModeloTituloPicker
                tipo="audiencia"
                coordenacaoId={(audiencia as any)?.coordenacao_id ?? null}
                onSelect={(m) => {
                  const anterior = modeloPadroesRef.current || {};
                  const p = resolverPadroes(m);
                  handleChange("titulo", m.titulo);
                  const bloqueado = (k: string) =>
                    datasBloqueadas && /(data|hora|prazo|dias)/i.test(k);
                  // Limpa o que o modelo anterior preencheu e o novo não define
                  for (const [k, v] of Object.entries(anterior)) {
                    if (k === "titulo" || bloqueado(k) || p[k] !== undefined) continue;
                    if (String((formData as any)[k] ?? "") === v) handleChange(k, "");
                  }
                  for (const [k, v] of Object.entries(p)) {
                    if (k === "titulo" || bloqueado(k)) continue;
                    handleChange(k, String(v));
                  }
                  modeloPadroesRef.current = p;
                }}
                />
              </div>
            </div>
            <Input
              id="titulo_audiencia"
              className="h-11 text-base"
              placeholder="Digite o título da audiência"
              value={formData.titulo}
              onChange={(e) => handleChange("titulo", e.target.value)}
            />
          </div>

          <PrazosVinculadosAudiencia ref={prazosRef} key={audiencia?.id} audienciaId={audiencia?.id} processoId={audiencia?.processo_id} coordenacaoId={coordenacaoDaAudiencia} />

          <WorkflowsVinculadosAudiencia ref={workflowsRef} key={`wf-${audiencia?.id}`} audienciaId={audiencia?.id} processoId={audiencia?.processo_id} processoNumero={audiencia?.processo_numero} coordenacaoId={coordenacaoDaAudiencia} />

          {/* Dados Principais */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="data_audiencia">Data</Label>
              <Input
                id="data_audiencia"
                type="date"
                value={formData.data_audiencia}
                onChange={(e) => handleChange("data_audiencia", e.target.value)}
                disabled={datasBloqueadas}
                title={datasBloqueadas ? motivoBloqueio : undefined}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="processo_numero">Número do Processo</Label>
              <Input
                id="processo_numero"
                className="font-mono w-full min-w-0"
                placeholder="0000000-00.0000.0.00.0000"
                value={formData.processo_numero}
                onChange={(e) => handleChange("processo_numero", e.target.value)}
              />
            </div>
          </div>

          {/* Horários */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="hora">Hora (original)</Label>
              <Input
                id="hora"
                placeholder="Ex: 14:00"
                value={formData.hora}
                onChange={(e) => handleChange("hora", e.target.value)}
                disabled={datasBloqueadas}
                title={datasBloqueadas ? motivoBloqueio : undefined}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hora_local">Hora Local (Comarca)</Label>
              <Input
                id="hora_local"
                placeholder="Ex: 14:00"
                value={formData.hora_local}
                onChange={(e) => handleChange("hora_local", e.target.value)}
                disabled={datasBloqueadas}
                title={datasBloqueadas ? motivoBloqueio : undefined}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hora_brasilia">Hora Brasília (DF)</Label>
              <Input
                id="hora_brasilia"
                placeholder="Ex: 15:00"
                value={formData.hora_brasilia}
                onChange={(e) => handleChange("hora_brasilia", e.target.value)}
                disabled={datasBloqueadas}
                title={datasBloqueadas ? motivoBloqueio : undefined}
              />
            </div>
          </div>

          {/* Tribunal, Local e Modalidade */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 min-w-0">
              <Label htmlFor="modalidade">Modalidade</Label>
              <Select 
                value={formData.modalidade || ""} 
                onValueChange={(value) => handleChange("modalidade", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Virtual">Virtual</SelectItem>
                  <SelectItem value="Presencial">Presencial</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 min-w-0">
              <Label htmlFor="tipo_audiencia">Tipo de Audiência</Label>
              <Input
                id="tipo_audiencia"
                className="w-full min-w-0"
                placeholder="Ex: Inicial Presencial"
                value={formData.tipo_audiencia}
                onChange={(e) => handleChange("tipo_audiencia", e.target.value)}
              />
            </div>
            <div className="space-y-2 min-w-0">
              <Label htmlFor="vara_camara">Órgão / Turma</Label>
              <Input
                id="vara_camara"
                placeholder="Ex: 1ª Turma"
                value={formData.vara_camara}
                onChange={(e) => handleChange("vara_camara", e.target.value)}
              />
            </div>
            <div className="space-y-2 min-w-0">
              <Label htmlFor="comarca">Comarca</Label>
              <Input
                id="comarca"
                placeholder="Ex: Brasília"
                value={formData.comarca}
                onChange={(e) => handleChange("comarca", e.target.value)}
              />
            </div>
          </div>

          {/* Equipe, Origem e Dossiê */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="equipe">Equipe</Label>
              <Input
                id="equipe"
                placeholder="Ex: Núcleo de Terceiros"
                value={formData.equipe}
                onChange={(e) => handleChange("equipe", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nucleo_origem">Núcleo de Origem</Label>
              <Input
                id="nucleo_origem"
                placeholder="Ex: Núcleo Sudeste"
                value={formData.nucleo_origem}
                onChange={(e) => handleChange("nucleo_origem", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dossie">Dossiê</Label>
              <Input
                id="dossie"
                placeholder="Ex: 07.02.033.0001889121/14"
                value={formData.dossie}
                onChange={(e) => handleChange("dossie", e.target.value)}
              />
            </div>
          </div>

          {/* Partes */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="polo_ativo">Polo Ativo</Label>
              <Input
                id="polo_ativo"
                value={formData.polo_ativo}
                onChange={(e) => handleChange("polo_ativo", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cliente">Cliente</Label>
              <Input
                id="cliente"
                value={formData.cliente}
                onChange={(e) => handleChange("cliente", e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="terceirizado">Terceirizado</Label>
              <Input
                id="terceirizado"
                value={formData.terceirizado}
                onChange={(e) => handleChange("terceirizado", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="funcao">Função</Label>
              <Input
                id="funcao"
                value={formData.funcao}
                onChange={(e) => handleChange("funcao", e.target.value)}
              />
            </div>
          </div>

          {/* Resumo */}
          <div className="space-y-2">
            <Label htmlFor="resumo_objeto">Resumo do Objeto</Label>
            <Textarea
              id="resumo_objeto"
              value={formData.resumo_objeto}
              onChange={(e) => handleChange("resumo_objeto", e.target.value)}
              rows={3}
            />
          </div>

          {/* Advogados Responsáveis */}
          <SelecionarAdvogadosAudiencia
            selectedAdvogados={selectedAdvogados}
            onSelectionChange={setSelectedAdvogados}
            lockedIds={responsaveisFixosIds}
          />

          {/* Envolvidos (acompanham) — sempre visível */}
          <div className="space-y-1.5">
            <Label>Envolvidos (acompanham)</Label>
            <PeoplePicker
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

          {/* Participantes */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="preposto">Preposto</Label>
              <Input
                id="preposto"
                value={formData.preposto}
                onChange={(e) => handleChange("preposto", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="testemunhas">Testemunhas</Label>
              <Input
                id="testemunhas"
                value={formData.testemunhas}
                onChange={(e) => handleChange("testemunhas", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="advogado">Advogado (texto)</Label>
              <Input
                id="advogado"
                value={formData.advogado}
                onChange={(e) => handleChange("advogado", e.target.value)}
                placeholder="Advogado externo ou referência"
              />
            </div>
          </div>

          {/* Status e Providências */}
          <div className="border-t pt-4 mt-4">
            <h3 className="text-sm font-medium mb-3">Providências Tomadas</h3>
            <div className="space-y-2">
              <Label htmlFor="providencias_tomadas">Providências Tomadas</Label>
              <Textarea
                id="providencias_tomadas"
                value={formData.providencias_tomadas}
                onChange={(e) => handleChange("providencias_tomadas", e.target.value)}
                rows={3}
                placeholder="Descreva as providências tomadas (preposto confirmado, documentos enviados, etc.)"
              />
            </div>
          </div>

          <ItemAbas
            tipo="audiencia"
            tipoComentario="audiencia"
            itemId={audiencia?.id}
            processoId={(audiencia as any)?.processo_id ?? null}
          />

          <HistoricoReagendamentosAudiencia audienciaId={audiencia?.id} />

          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea
              id="observacoes"
              value={formData.observacoes}
              onChange={(e) => handleChange("observacoes", e.target.value)}
              placeholder="Observações gerais"
              rows={4}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            {podeReagendar && (
              <Button type="button" variant="outline" onClick={() => setReagendarModo("reagendar")} disabled={!audiencia || datasBloqueadas} title={datasBloqueadas ? motivoBloqueio : undefined}>
                <CalendarClock className="h-4 w-4 mr-2" />
                Reagendar
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => setReagendarModo("nova")} disabled={!audiencia}>
              <CopyPlus className="h-4 w-4 mr-2" />
              Nova audiência
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Salvar Alterações
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
  );

  const reagendarPortal = (
    <ReagendarAudienciaDialog
      audiencia={audiencia}
      open={reagendarModo !== null}
      onOpenChange={(o) => { if (!o) setReagendarModo(null); }}
      onSuccess={() => onOpenChange(false)}
      modo={reagendarModo ?? "reagendar"}
      invalidateKey={invalidateKey}
    />
  );

  if (embedded) {
    return (
      <div className="rounded-lg border bg-card p-4 space-y-4">
        {reagendarPortal}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <h3 className="text-sm font-semibold">Audiência {audiencia?.processo_numero || ''}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <Label className="text-xs text-muted-foreground">Situação</Label>
            <Select value={formData.status} onValueChange={(value) => handleChange("status", value)}>
              <SelectTrigger className="h-9 w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {situacoesDisponiveis("audiencia", { podeGerenciar: podeCancelar, atual: formData.status }).filter((s) => s.value === formData.status || (situacaoAtiva(s.value) && podeUsarSituacao(s.value))).map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="submit" form={formId} size="sm" disabled={isLoading}>
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-1" />Salvar</>}
            </Button>
          </div>
        </div>
        {formBody}
      </div>
    );
  }

  if (inline) {
    return (
      <div className="h-full flex flex-col bg-background overflow-hidden">
        {reagendarPortal}
        <div className="px-4 pt-4 sm:px-6 sm:pt-5 pb-3 shrink-0 border-b flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <h3 className="text-base font-semibold">Audiência</h3>
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Label className="text-xs text-muted-foreground">Situação</Label>
            <Select value={formData.status} onValueChange={(value) => handleChange("status", value)}>
              <SelectTrigger className="h-9 w-[140px] sm:w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {situacoesDisponiveis("audiencia", { podeGerenciar: podeCancelar, atual: formData.status }).filter((s) => s.value === formData.status || (situacaoAtiva(s.value) && podeUsarSituacao(s.value))).map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="submit"
              form={formId}
              size="sm"
              disabled={isLoading}
              aria-label="Salvar"
              title="Salvar"
              className="shrink-0 h-9 w-9 p-0 sm:w-auto sm:px-3"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4 sm:mr-1" />
                  <span className="hidden sm:inline">Salvar</span>
                </>
              )}
            </Button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
          {formBody}
        </div>
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        {reagendarPortal}
        <DialogHeader>
          <div className="flex items-center justify-between gap-3">
            <DialogTitle>Audiência</DialogTitle>
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">Situação</Label>
              <Select value={formData.status} onValueChange={(value) => handleChange("status", value)}>
                <SelectTrigger className="h-9 w-[180px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {situacoesDisponiveis("audiencia", { podeGerenciar: podeCancelar, atual: formData.status }).filter((s) => s.value === formData.status || (situacaoAtiva(s.value) && podeUsarSituacao(s.value))).map((s) => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="submit" form={formId} size="sm" disabled={isLoading}>
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-1" />Salvar</>}
              </Button>
            </div>
          </div>
        </DialogHeader>
        {formBody}
      </DialogContent>
    </Dialog>
  );
}