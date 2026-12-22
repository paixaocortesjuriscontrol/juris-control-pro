import { tituloContemDefesa } from "@/lib/prazoDefesa";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ItemDrawer } from "@/components/agenda/ItemDrawer";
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
import { Switch } from "@/components/ui/switch";
import {
  useWorkflow,
  useWorkflowEtapas,
  useCreateWorkflowEtapa,
  useUpdateWorkflowEtapa,
  useDeleteWorkflowEtapa,
  useWorkflowEtapasResponsaveis,
  useWorkflowEtapasAtividades,
} from "@/hooks/useWorkflows";
import type { WorkflowEtapaAtividade } from "@/hooks/useWorkflows";
import { Checkbox } from "@/components/ui/checkbox";
import { useUsuariosCoordenacao } from "@/hooks/useUsuariosCoordenacao";
import { useCoordenacoesDoUsuario } from "@/hooks/useCoordenacoesDoUsuario";
import { WorkflowEtapa, WorkflowItemType } from "@/lib/workflowExecutor";
import { ModeloTituloPicker } from "@/components/modelos/ModeloTituloPicker";
import type { TipoModelo } from "@/hooks/useModelosTitulo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  ArrowLeft,
  MoreVertical,
  CalendarPlus,
  ListChecks,
  Trash2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

import { toast } from "sonner";
import {
  camposDaEtapa,
  MODOS_DATA_ETAPA,
  parseExprDataEtapa,
  montarExprDataEtapa,
} from "@/lib/camposEtapaWorkflow";
import type { CampoModelo } from "@/constants/camposModeloTitulo";

/** Um campo do item dentro do formulário da etapa. */
function CampoEtapaInput({
  campo,
  valor,
  onChange,
}: {
  campo: CampoModelo;
  valor: any;
  onChange: (v: any) => void;
}) {
  if (campo.kind === "date") {
    const { modo, n } = parseExprDataEtapa(valor);
    return (
      <div className="space-y-1">
        <Label className="text-xs">{campo.label}</Label>
        <div className="flex gap-2">
          <Select
            value={modo || "__prazo__"}
            onValueChange={(v) =>
              onChange(montarExprDataEtapa(v === "__prazo__" ? "" : v, n))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODOS_DATA_ETAPA.map((m) => (
                <SelectItem key={m.value || "__prazo__"} value={m.value || "__prazo__"}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {(modo === "d" || modo === "du") && (
            <Input
              type="number"
              min={0}
              className="w-20"
              value={n}
              onChange={(e) =>
                onChange(montarExprDataEtapa(modo, parseInt(e.target.value) || 0))
              }
            />
          )}
        </div>
      </div>
    );
  }

  if (campo.kind === "select") {
    return (
      <div className="space-y-1">
        <Label className="text-xs">{campo.label}</Label>
        <Select
          value={valor || "__vazio__"}
          onValueChange={(v) => onChange(v === "__vazio__" ? "" : v)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Não definir" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__vazio__">Não definir</SelectItem>
            {(campo.options || []).map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (campo.kind === "bool") {
    return (
      <div className="flex items-center gap-2 pt-5">
        <Switch checked={!!valor} onCheckedChange={(v) => onChange(v)} />
        <Label className="text-xs">{campo.label}</Label>
      </div>
    );
  }

  if (campo.kind === "textarea") {
    return (
      <div className="space-y-1 sm:col-span-2">
        <Label className="text-xs">{campo.label}</Label>
        <Textarea
          value={valor || ""}
          placeholder={campo.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <Label className="text-xs">{campo.label}</Label>
      <Input
        type={campo.kind === "time" ? "time" : campo.kind === "number" ? "number" : "text"}
        value={valor ?? ""}
        placeholder={campo.placeholder}
        onChange={(e) =>
          onChange(
            campo.kind === "number"
              ? e.target.value === ""
                ? ""
                : parseInt(e.target.value) || 0
              : e.target.value
          )
        }
      />
    </div>
  );
}


const TIPOS: { value: WorkflowItemType; label: string }[] = [
  { value: "PRAZO", label: "Prazo" },
  { value: "TAREFA", label: "Tarefa" },
  { value: "AUDIENCIA", label: "Audiência" },
  { value: "EVENTO", label: "Evento" },
  { value: "PARCELAMENTO", label: "Parcelamento" },
];

/** Tipo de item da etapa -> tipo de modelo de título. */
const TIPO_MODELO_POR_ITEM: Record<WorkflowItemType, TipoModelo> = {
  PRAZO: "prazo",
  TAREFA: "tarefa",
  AUDIENCIA: "audiencia",
  EVENTO: "evento",
  PARCELAMENTO: "parcela",
};

const REGRAS_RESPONSAVEL = [
  { value: "predefinido", label: "Responsáveis predefinidos" },
  { value: "iniciador", label: "Quem iniciou o fluxo" },
  { value: "etapa_anterior", label: "Responsável da etapa anterior" },
];

const CONDICOES = [
  { value: "sempre", label: "Sempre executar" },
  { value: "sucesso_anterior", label: "Apenas se etapa anterior tiver sucesso" },
];

interface WorkflowEditorProps {
  workflowId: string;
  onBack?: () => void;
}

export function WorkflowEditor({ workflowId, onBack }: WorkflowEditorProps) {
  const { data: workflow } = useWorkflow(workflowId);
  const { data: etapas = [] } = useWorkflowEtapas(workflowId);
  const createEtapa = useCreateWorkflowEtapa();
  const updateEtapa = useUpdateWorkflowEtapa();
  const deleteEtapa = useDeleteWorkflowEtapa();
  const { data: respMap = {} } = useWorkflowEtapasResponsaveis(workflowId);
  const { data: atividadesMap = {} } = useWorkflowEtapasAtividades(workflowId);
  const { data: modelosChecklist = [] } = useQuery({
    queryKey: ["checklist-modelos"],
    queryFn: async () => (await (supabase as any).from("checklist_modelos").select("id,nome").eq("ativo", true).order("nome")).data || [],
  });
  const { coordenacoes } = useCoordenacoesDoUsuario();
  const [coordSelecionada, setCoordSelecionada] = useState<string>("");
  const coordEfetiva = coordSelecionada || workflow?.coordenacao_id || "";
  const { data: usuarios = [] } = useUsuariosCoordenacao(coordEfetiva || undefined);


  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<WorkflowEtapa | null>(null);
  const [form, setForm] = useState<any>({});

  const resetForm = () => {
    setForm({
      workflow_id: workflowId,
      titulo: "",
      tipo_item: "TAREFA" as WorkflowItemType,
      descricao: "",
      ordem: etapas.length + 1,
      tipo_prazo: "dias_corridos",
      dias_previsto: 0,
      dias_fatal: null,
      prioridade: "media",
      exibir_kanban: false,
      regra_responsavel: "predefinido",
      condicao: "sempre",
      responsavel_id: null,
      responsaveis: [] as string[],
      atividades: [] as WorkflowEtapaAtividade[],
      campos_item: {} as Record<string, any>,

    });
    setEditing(null);
  };

  const adicionarAtividade = () =>
    setForm((prev: any) => ({
      ...prev,
      atividades: [
        ...((prev.atividades || []) as WorkflowEtapaAtividade[]),
        { titulo: "", responsavel_id: null, observacao: null, ordem: (prev.atividades || []).length + 1 },
      ],
    }));

  const atualizarAtividade = (idx: number, patch: Partial<WorkflowEtapaAtividade>) =>
    setForm((prev: any) => ({
      ...prev,
      atividades: ((prev.atividades || []) as WorkflowEtapaAtividade[]).map((a, i) =>
        i === idx ? { ...a, ...patch } : a
      ),
    }));

  const removerAtividade = (idx: number) =>
    setForm((prev: any) => ({
      ...prev,
      atividades: ((prev.atividades || []) as WorkflowEtapaAtividade[]).filter(
        (_, i) => i !== idx
      ),
    }));

  const moverAtividade = (idx: number, delta: number) =>
    setForm((prev: any) => {
      const lista = [...((prev.atividades || []) as WorkflowEtapaAtividade[])];
      const destino = idx + delta;
      if (destino < 0 || destino >= lista.length) return prev;
      [lista[idx], lista[destino]] = [lista[destino], lista[idx]];
      return { ...prev, atividades: lista };
    });

  const handleOpen = () => {
    resetForm();
    setCoordSelecionada(workflow?.coordenacao_id || "");
    setDialogOpen(true);
  };

  const handleEdit = (etapa: WorkflowEtapa) => {
    setEditing(etapa);
    setCoordSelecionada(workflow?.coordenacao_id || "");
    setForm({
      ...etapa,
      dias_fatal: etapa.dias_fatal ?? null,
      responsaveis: respMap[etapa.id] || (etapa.responsavel_id ? [etapa.responsavel_id] : []),
      atividades: (atividadesMap[etapa.id] || []).map((a) => ({ ...a })),
      campos_item: { ...(((etapa as any).campos_item as Record<string, any>) || {}) },

    });
    setDialogOpen(true);
  };


  const handleSubmit = async () => {
    if (!form.titulo.trim() || !form.tipo_item) {
      toast.error("Preencha o título e tipo da etapa");
      return;
    }

    const payload = {
      ...form,
      dias_fatal: form.dias_fatal ? parseInt(form.dias_fatal) : null,
      responsaveis:
        form.regra_responsavel === "predefinido" ? (form.responsaveis || []) : [],
      atividades: (form.atividades || []) as WorkflowEtapaAtividade[],
      responsavel_id:
        form.regra_responsavel === "predefinido"
          ? (form.responsaveis || [])[0] || null
          : null,
    };

    if (editing) {
      await updateEtapa.mutateAsync({ id: editing.id, ...payload });
    } else {
      await createEtapa.mutateAsync(payload);
    }
    setDialogOpen(false);
    resetForm();
  };

  const moveEtapa = (etapa: WorkflowEtapa, direction: "up" | "down") => {
    const idx = etapas.findIndex((e) => e.id === etapa.id);
    if (idx === -1) return;
    const newIdx = direction === "up" ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= etapas.length) return;
    const other = etapas[newIdx];
    updateEtapa.mutate({ id: etapa.id, ordem: other.ordem });
    updateEtapa.mutate({ id: other.id, ordem: etapa.ordem });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {onBack && (
                <Button variant="outline" size="icon" onClick={onBack} title="Voltar">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold">{workflow?.nome}</h2>
                  <Badge
                    className={
                      workflow?.ativo === false
                        ? "badge-status-closed rounded-full"
                        : "badge-status-active rounded-full"
                    }
                  >
                    {workflow?.ativo === false ? "Desabilitado" : "Habilitado"}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-2">Descrição</p>
                <p className="text-sm">{workflow?.descricao || "Não informado"}</p>
              </div>
            </div>
            <div className="flex items-start gap-8">
              <div>
                <p className="text-[11px] text-muted-foreground">Data de criação</p>
                <p className="text-sm">
                  {workflow?.created_at
                    ? new Date(workflow.created_at).toLocaleDateString("pt-BR")
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">
                  Data da última atualização
                </p>
                <p className="text-sm">
                  {workflow?.updated_at || workflow?.created_at
                    ? new Date(
                        (workflow as any).updated_at || (workflow as any).created_at
                      ).toLocaleDateString("pt-BR")
                    : "—"}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleOpen}>
          <Plus className="h-4 w-4 mr-2" />
          Nova etapa
        </Button>
        <ItemDrawer
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          titulo={editing ? "Editar etapa" : "Nova etapa"}
          subtitulo={workflow?.nome || "Workflow"}
        >
            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
              <div className="space-y-4 pb-24">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="titulo">Título</Label>
                  <ModeloTituloPicker
                    tipo={TIPO_MODELO_POR_ITEM[(form.tipo_item || "TAREFA") as WorkflowItemType]}
                    coordenacaoId={coordEfetiva || null}
                    onSelect={(m) =>
                      setForm((prev: any) => {
                        const padroes = (m.padroes || {}) as Record<string, any>;
                        const dias = Number(padroes.prazo_dias);
                        const unidade = String(padroes.prazo_unidade || "");
                        const camposItem = { ...(prev.campos_item || {}) };
                        for (const campo of camposDaEtapa(
                          (prev.tipo_item || "TAREFA") as WorkflowItemType
                        )) {
                          const valor = padroes[campo.key];
                          if (valor !== undefined && valor !== null && String(valor).trim() !== "") {
                            camposItem[campo.key] = valor;
                          }
                        }
                        if (padroes.cor && !camposItem.cor) camposItem.cor = padroes.cor;
                        return {
                          ...prev,
                          titulo: m.titulo,
                          descricao: prev.descricao?.trim() ? prev.descricao : (m.descricao || ""),
                          prioridade: m.prioridade || prev.prioridade,
                          dias_previsto:
                            Number.isFinite(dias) && dias > 0 ? dias : prev.dias_previsto,
                          tipo_prazo:
                            unidade === "uteis"
                              ? "dias_uteis"
                              : unidade === "corridos"
                                ? "dias_corridos"
                                : prev.tipo_prazo,
                          campos_item: camposItem,
                        };
                      })
                    }
                  />
                </div>
                <Input
                  id="titulo"
                  value={form.titulo || ""}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value, campos_item: { ...(form.campos_item || {}), ...(form.tipo_item === "PRAZO" && tituloContemDefesa(e.target.value) ? { eh_defesa: true } : {}) } })}
                  placeholder="Ex: Iniciar atendimento e juntar documentos"
                />
              </div>
              {form.tipo_item === "PRAZO" && (
                <div className="space-y-2">
                  <Label htmlFor="defesa-etapa">É uma defesa?</Label>
                  <Select value={form.campos_item?.eh_defesa === true ? "sim" : "nao"}
                    onValueChange={(v) => setForm({ ...form, campos_item: { ...(form.campos_item || {}), eh_defesa: v === "sim" } })}>
                    <SelectTrigger id="defesa-etapa"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="sim">Sim</SelectItem><SelectItem value="nao">Não</SelectItem></SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="tipo">Tipo de Item</Label>
                  <Select
                    value={form.tipo_item || "TAREFA"}
                    onValueChange={(v) =>
                      setForm({ ...form, tipo_item: v as WorkflowItemType, campos_item: {} })
                    }

                  >
                    <SelectTrigger id="tipo">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIPOS.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ordem">Ordem</Label>
                  <Input
                    id="ordem"
                    type="number"
                    min={1}
                    value={form.ordem || ""}
                    onChange={(e) =>
                      setForm({ ...form, ordem: parseInt(e.target.value) || 1 })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="descricao">Descrição</Label>
                <Textarea
                  id="descricao"
                  value={form.descricao || ""}
                  onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dias_previsto">
                    {form.tipo_item === "PRAZO" ? "Prazo (dias)" : "Dias previsto"}
                  </Label>
                  <Input
                    id="dias_previsto"
                    type="number"
                    value={form.dias_previsto ?? 0}
                    onChange={(e) =>
                      setForm({ ...form, dias_previsto: parseInt(e.target.value) || 0 })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dias_fatal">Dias fatal (opcional)</Label>
                  <Input
                    id="dias_fatal"
                    type="number"
                    value={form.dias_fatal ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, dias_fatal: e.target.value ? parseInt(e.target.value) : null })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tipo_prazo">
                  {form.tipo_item === "PRAZO" ? "Unidade do prazo" : "Tipo de prazo"}
                </Label>
                <Select
                  value={form.tipo_prazo || "dias_corridos"}
                  onValueChange={(v) => setForm({ ...form, tipo_prazo: v })}
                >
                  <SelectTrigger id="tipo_prazo">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dias_corridos">Dias corridos</SelectItem>
                    <SelectItem value="dias_uteis">Dias úteis</SelectItem>
                  </SelectContent>
                </Select>
              </div>

               {/* Campos próprios do formulário do tipo escolhido */}
               <div className="space-y-3 border p-3">
                <div>
                  <Label>
                    Campos de{" "}
                    {(TIPOS.find((t) => t.value === (form.tipo_item || "TAREFA"))?.label ||
                      "").toLowerCase()}
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                     Datas são calculadas a partir da publicação ou do nascimento da etapa.
                     Campos em branco usam o prazo definido acima.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {camposDaEtapa((form.tipo_item || "TAREFA") as WorkflowItemType).map((campo) => (
                    <CampoEtapaInput
                      key={campo.key}
                      campo={campo}
                      valor={(form.campos_item || {})[campo.key]}
                      onChange={(v) =>
                        setForm((prev: any) => ({
                          ...prev,
                          campos_item: { ...(prev.campos_item || {}), [campo.key]: v },
                        }))
                      }
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="prioridade">Prioridade</Label>
                <Select
                  value={form.prioridade || "media"}
                  onValueChange={(v) => setForm({ ...form, prioridade: v })}
                >
                  <SelectTrigger id="prioridade">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="baixa">Baixa</SelectItem>
                    <SelectItem value="media">Média</SelectItem>
                    <SelectItem value="alta">Alta</SelectItem>
                    <SelectItem value="urgente">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="regra">Responsável</Label>
                <Select
                  value={
                    (form.regra_responsavel || "predefinido") === "predefinido" && (form.responsaveis || []).length > 0
                      ? `user:${(form.responsaveis || [])[0]}`
                      : form.regra_responsavel || "predefinido"
                  }
                  onValueChange={(v) => {
                    if (v.startsWith("user:")) {
                      const id = v.slice(5);
                      const atuais: string[] = form.responsaveis || [];
                      setForm({ ...form, regra_responsavel: "predefinido", responsaveis: [id, ...atuais.filter((x) => x !== id)] });
                    } else {
                      setForm({ ...form, regra_responsavel: v });
                    }
                  }}
                >
                  <SelectTrigger id="regra">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REGRAS_RESPONSAVEL.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                    {usuarios.length > 0 && (
                      <div className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">Pessoas da coordenação</div>
                    )}
                    {usuarios.map((u) => (
                      <SelectItem key={u.id} value={`user:${u.id}`}>
                        {u.nome} {u.cargo ? `(${u.cargo})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {form.regra_responsavel === "predefinido" && (
                <div className="space-y-2">
                  {coordenacoes.length > 1 && (
                    <div className="space-y-2">
                      <Label htmlFor="coord-etapa">Coordenação dos responsáveis</Label>
                      <Select
                        value={coordEfetiva}
                        onValueChange={(v) => {
                          setCoordSelecionada(v);
                          setForm({ ...form, responsaveis: [] });
                        }}
                      >
                        <SelectTrigger id="coord-etapa">
                          <SelectValue placeholder="Selecione a coordenação" />
                        </SelectTrigger>
                        <SelectContent>
                          {coordenacoes.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.nome}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <Label>Responsáveis da etapa (marque para adicionar outros)</Label>
                  <div className="max-h-48 overflow-y-auto rounded-md border p-2 space-y-1">
                    {!coordEfetiva && (
                      <p className="text-sm text-muted-foreground">
                        Selecione uma coordenação para listar os usuários.
                      </p>
                    )}
                    {!!coordEfetiva && usuarios.length === 0 && (
                      <p className="text-sm text-muted-foreground">
                        Nenhum usuário nesta coordenação.
                      </p>
                    )}
                    {usuarios.map((u) => {
                      const selecionados: string[] = form.responsaveis || [];
                      const checked = selecionados.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className="flex items-center gap-2 text-sm cursor-pointer py-1"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(v) =>
                              setForm({
                                ...form,
                                responsaveis: v
                                  ? [...selecionados, u.id]
                                  : selecionados.filter((id) => id !== u.id),
                              })
                            }
                          />
                          <span>
                            {u.nome} {u.cargo ? `(${u.cargo})` : ""}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Pode alterar depois editando a etapa.
                  </p>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="condicao">Condição de execução</Label>
                <Select
                  value={form.condicao || "sempre"}
                  onValueChange={(v) => setForm({ ...form, condicao: v })}
                >
                  <SelectTrigger id="condicao">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONDICOES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="kanban"
                  checked={form.exibir_kanban ?? false}
                  onCheckedChange={(v) => setForm({ ...form, exibir_kanban: v })}
                />
                <Label htmlFor="kanban">Exibir no Kanban</Label>
              </div>

              <div className="space-y-2 rounded-md border p-3">
                <Label>Cor na agenda</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {["#8B5A2B", "#16A34A", "#2563EB", "#DC2626", "#EA580C", "#CA8A04", "#7C3AED", "#DB2777", "#0891B2", "#475569"].map((c) => {
                    const sel = (form as any).campos_item?.cor === c;
                    return (
                      <button key={c} type="button" aria-label={`Cor ${c}`}
                        onClick={() => setForm((prev: any) => ({ ...prev, campos_item: { ...(prev.campos_item || {}), cor: c } }))}
                        className={`h-7 w-7 rounded-full border-2 ${sel ? "border-foreground ring-2 ring-offset-1 ring-foreground" : "border-border"}`}
                        style={{ backgroundColor: c }} />
                    );
                  })}
                  <input type="color" aria-label="Outra cor" className="h-7 w-9 cursor-pointer rounded border"
                    value={(form as any).campos_item?.cor || "#475569"}
                    onChange={(e) => { const v = e.target.value; setForm((prev: any) => ({ ...prev, campos_item: { ...(prev.campos_item || {}), cor: v } })); }} />
                  <Button type="button" size="sm" variant="ghost"
                    onClick={() => setForm((prev: any) => { const ci = { ...(prev.campos_item || {}) }; delete ci.cor; return { ...prev, campos_item: ci }; })}>
                    Sem cor
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Aparece na faixinha lateral das tarefas criadas por esta etapa.</p>
              </div>

              <div className="space-y-2 rounded-md border p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label>Modelo de checklist</Label>
                  <a href="/modelos-checklist" target="_blank" rel="noreferrer" className="text-xs text-primary underline">Gerenciar modelos</a>
                </div>
                <Select
                  value={(form as any).checklist_modelo_id || "nenhum"}
                  onValueChange={(v) => setForm((prev: any) => ({ ...prev, checklist_modelo_id: v === "nenhum" ? null : v }))}
                >
                  <SelectTrigger><SelectValue placeholder="Sem checklist" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhum">Sem checklist</SelectItem>
                    {modelosChecklist.map((m: any) => <SelectItem key={m.id} value={m.id}>{m.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Os itens do modelo são copiados para o item criado por esta etapa.</p>
              </div>

              <div className="space-y-2 rounded-md border p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label className="flex items-center gap-2">
                    <ListChecks className="h-4 w-4" />
                    Atividades desta etapa
                  </Label>
                  <Button type="button" variant="outline" size="sm" onClick={adicionarAtividade}>
                    <Plus className="h-4 w-4 mr-1" />
                    Adicionar
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  As atividades são criadas automaticamente dentro do item da etapa, com a
                  mesma data prevista. Responsável em branco herda o responsável da etapa.
                </p>
                {(form.atividades || []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhuma atividade pré-definida.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(form.atividades as WorkflowEtapaAtividade[]).map((a, idx) => (
                      <div key={idx} className="rounded-md border p-2 space-y-2">
                        <div className="flex items-center gap-2">
                          <Input
                            value={a.titulo}
                            placeholder="Título da atividade"
                            onChange={(e) => atualizarAtividade(idx, { titulo: e.target.value })}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Mover para cima"
                            disabled={idx === 0}
                            onClick={() => moverAtividade(idx, -1)}
                          >
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Mover para baixo"
                            disabled={idx === (form.atividades || []).length - 1}
                            onClick={() => moverAtividade(idx, 1)}
                          >
                            <ArrowDown className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Remover atividade"
                            onClick={() => removerAtividade(idx)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <Select
                            value={a.responsavel_id || "__herdar__"}
                            onValueChange={(v) =>
                              atualizarAtividade(idx, {
                                responsavel_id: v === "__herdar__" ? null : v,
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Responsável" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__herdar__">Herdar da etapa</SelectItem>
                              {usuarios.map((u) => (
                                <SelectItem key={u.id} value={u.id}>
                                  {u.nome}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Input
                            value={a.observacao || ""}
                            placeholder="Observação (opcional)"
                            onChange={(e) =>
                              atualizarAtividade(idx, { observacao: e.target.value })
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              </div>
            </div>
            <div className="flex shrink-0 justify-end gap-2 border-t bg-background px-4 py-3 sm:px-6">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSubmit} disabled={createEtapa.isPending || updateEtapa.isPending}>
                {editing ? "Salvar etapa" : "Adicionar etapa"}
              </Button>
            </div>
        </ItemDrawer>
      </div>

      {etapas.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-muted-foreground">
            Nenhuma etapa cadastrada. Adicione a primeira etapa para começar.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {(() => {
            const depths = new Map<string, number>();
            etapas.forEach((e, i) => {
              const dep = e.condicao !== "sempre";
              if (!dep) {
                depths.set(e.id, 0);
                return;
              }
              const parentId = (e as any).etapa_anterior_id as string | null;
              const parentDepth = parentId
                ? depths.get(parentId)
                : i > 0
                ? depths.get(etapas[i - 1].id)
                : undefined;
              depths.set(e.id, (parentDepth ?? 0) + 1);
            });
            return etapas.map((etapa, idx) => {
            const dependente = etapa.condicao !== "sempre";
            const depth = depths.get(etapa.id) ?? 0;
            return (
              <div key={etapa.id} style={{ paddingLeft: depth * 32 }}>

                <Card
                  className={
                    dependente
                      ? "border-l-4 border-l-[hsl(var(--status-pending))]"
                      : "border-l-4 border-l-primary"
                  }
                  style={
                    (etapa as any).campos_item?.cor
                      ? { borderLeftColor: (etapa as any).campos_item.cor }
                      : undefined
                  }
                >

                  <CardContent className="p-0">
                    <div className="flex items-start justify-between gap-3 p-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="rounded-md border border-border p-1.5 text-muted-foreground">
                          <CalendarPlus className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">
                            {idx + 1}. Criar{" "}
                            {(
                              TIPOS.find((t) => t.value === etapa.tipo_item)?.label ||
                              etapa.tipo_item
                            ).toLowerCase()}
                          </p>
                          <p className="text-sm text-muted-foreground truncate flex items-center gap-1.5">
                            {(etapa as any).campos_item?.cor && (
                              <span className="inline-block h-3 w-3 shrink-0 rounded-full border" style={{ backgroundColor: (etapa as any).campos_item.cor }} title="Cor da etapa" />
                            )}
                            {etapa.titulo}
                          </p>
                          {(atividadesMap[etapa.id] || []).length > 0 && (
                            <Badge variant="outline" className="mt-1 gap-1 rounded-full">
                              <ListChecks className="h-3 w-3" />
                              {(atividadesMap[etapa.id] || []).length}{" "}
                              {(atividadesMap[etapa.id] || []).length === 1
                                ? "atividade"
                                : "atividades"}
                            </Badge>
                          )}

                        </div>
                      </div>
                      <div className="flex items-start gap-6">
                        <div className="text-right">
                          <p className="text-[11px] text-muted-foreground">
                            Prazo previsto
                          </p>
                          <p className="text-sm">+{etapa.dias_previsto ?? 0} dias</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-muted-foreground">Prazo fatal</p>
                          <p className="text-sm">+{etapa.dias_fatal ?? 0} dias</p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="icon" className="h-8 w-8">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEdit(etapa)}>
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={idx === 0}
                              onClick={() => moveEtapa(etapa, "up")}
                            >
                              Mover para cima
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={idx === etapas.length - 1}
                              onClick={() => moveEtapa(etapa, "down")}
                            >
                              Mover para baixo
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() =>
                                deleteEtapa.mutate({ id: etapa.id, workflowId })
                              }
                            >
                              Excluir
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    <div className="border-t border-border px-4 py-3">
                      <p className="text-[11px] text-muted-foreground">
                        Condição de início
                      </p>
                      <p className="text-sm">
                        {dependente
                          ? "Ao mudar a situação de uma etapa > Concluída com sucesso"
                          : "Ao iniciar o fluxo"}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        <Badge variant="secondary">
                          {String(etapa.tipo_prazo || "").replace("dias_", "dias ")}
                        </Badge>
                        <Badge variant="secondary">
                          {
                            REGRAS_RESPONSAVEL.find(
                              (t) => t.value === etapa.regra_responsavel
                            )?.label
                          }
                        </Badge>
                        {(respMap[etapa.id] || []).map((uid) => (
                          <Badge key={uid} variant="outline">
                            {usuarios.find((u) => u.id === uid)?.nome || "Usuário"}
                          </Badge>
                        ))}
                        {etapa.exibir_kanban && <Badge variant="outline">Kanban</Badge>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            );
          });
          })()}


          <div className="flex justify-center pt-2">
            <Button
              onClick={() => {
                handleOpen();
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Nova etapa
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

