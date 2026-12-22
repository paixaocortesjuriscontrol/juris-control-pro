import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useMemo, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, Save, X } from "lucide-react";
import { useModelosTitulo, useSaveModeloTitulo, useDeleteModelosTitulo, type TipoModelo, type ModeloTitulo } from "@/hooks/useModelosTitulo";
import { useUserRole } from "@/hooks/useUserRole";
import { useCoordenacoesDoUsuario } from "@/hooks/useCoordenacoesDoUsuario";
import { useEffect } from "react";
import { PadroesModeloEditor } from "@/components/modelos/PadroesModeloEditor";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PeoplePicker } from "@/components/shared/PeoplePicker";

const TIPOS: { value: TipoModelo; label: string }[] = [
  { value: "tarefa", label: "Tarefa" }, { value: "ata", label: "Ata" }, { value: "prazo", label: "Prazo" },
  { value: "audiencia", label: "Audiência" }, { value: "evento", label: "Evento" }, { value: "parcela", label: "Parcela" },
];

export default function ModelosTitulo() {
  const { isAdminOrCoordinator } = useUserRole();
  // Lista leve (só id/nome): a versão completa carrega estatísticas e membros e deixava a tela lenta.
  const { data: coords = [] } = useQuery({
    queryKey: ["coordenacoes-id-nome"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => ((await supabase.from("coordenacoes").select("id,nome").order("nome")).data || []),
  });
  const { isAdmin, coordenacoes: minhas } = useCoordenacoesDoUsuario();
  const [coordId, setCoordId] = useState<string>("");
  useEffect(() => { if (!coordId && !isAdmin && minhas.length) setCoordId(minhas[0].id); }, [coordId, isAdmin, minhas]);
  const minhasIds = useMemo(() => new Set(minhas.map((c) => c.id)), [minhas]);
  const podeEditar = (cid?: string | null) => isAdminOrCoordinator && (isAdmin || (!!cid && minhasIds.has(cid)));
  const coordsEditaveis = isAdmin ? coords : coords.filter((c: any) => minhasIds.has(c.id));
  const [tipo, setTipo] = useState<TipoModelo>("tarefa");
  const [limite, setLimite] = useState(100);
  useEffect(() => { setLimite(100); }, [tipo, coordId]);
  const [editando, setEditando] = useState<Partial<ModeloTitulo> | null>(null);

  const { data: modelos = [], isLoading } = useModelosTitulo({
    coordenacao_id: coordId && coordId !== "__all__" ? coordId : undefined,
  });
  const salvar = useSaveModeloTitulo();
  const remover = useDeleteModelosTitulo();
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [confirmar, setConfirmar] = useState<string[] | null>(null);
  useEffect(() => { setSelecionados(new Set()); }, [tipo, coordId]);
  const alternar = (id: string) => setSelecionados((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const { data: checklists = [] } = useQuery({
    queryKey: ["checklist-modelos-ativos"],
    queryFn: async () => ((await (supabase as any).from("checklist_modelos").select("id,nome").eq("ativo", true).order("nome")).data || []),
  });

  const modelosPorTipo = useMemo(() => {
    const map = new Map<TipoModelo, ModeloTitulo[]>();
    for (const m of modelos) { if (!map.has(m.tipo)) map.set(m.tipo, []); map.get(m.tipo)!.push(m); }
    return map;
  }, [modelos]);

  function novo() {
    setEditando({ coordenacao_id: (coordId && podeEditar(coordId) ? coordId : coordsEditaveis[0]?.id), tipo, nome: "", titulo: "", descricao: "", prioridade: "media", padroes: {} });
  }

  async function submit() {
    if (!editando) return;
    const nome = String(editando.nome || "").trim();
    const titulo = String(editando.titulo || "").trim() || nome;
    const faltando = [!editando.coordenacao_id && "Coordenação", !nome && "Nome do modelo", !editando.tipo && "Tipo"].filter(Boolean);
    if (faltando.length) { toast.error(`Preencha: ${faltando.join(", ")}`); return; }
    try {
      await salvar.mutateAsync({ ...editando, nome, titulo } as any);
      toast.success("Modelo salvo");
      setEditando(null);
    } catch (e: any) {
      toast.error(`Não foi possível salvar o modelo: ${e?.message || e}`);
    }
  }

  return (
    <MainLayout title="Modelos de tarefas">
      <div className="p-4 md:p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-xl font-semibold">Modelos de tarefas</h1>
            <p className="text-sm text-muted-foreground">Cada coordenação cria e altera os seus modelos; os de outras coordenações aparecem só para leitura.</p>
          </div>
          {isAdminOrCoordinator && (
            <Button onClick={novo} disabled={!coordsEditaveis.length}><Plus className="h-4 w-4 mr-1" /> Novo modelo</Button>
          )}
        </div>

        <div className="flex gap-2 flex-wrap">
          <Select value={coordId} onValueChange={setCoordId}>
            <SelectTrigger className="w-64"><SelectValue placeholder="Todas as coordenações" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Todas</SelectItem>
              {coords.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <Sheet open={!!editando} onOpenChange={(o) => { if (!o) setEditando(null); }}>
          <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto p-0">
          {editando && (
          <Card className="border-0 shadow-none">
            <CardHeader><CardTitle className="text-base">{editando.id ? "Editar" : "Novo"} modelo</CardTitle></CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="text-xs text-muted-foreground">Coordenação</label>
                <Select value={editando.coordenacao_id ?? ""} onValueChange={(v) => setEditando((e) => ({ ...e!, coordenacao_id: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{coordsEditaveis.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Tipo</label>
                <Select value={editando.tipo ?? "tarefa"} onValueChange={(v) => setEditando((e) => ({ ...e!, tipo: v as TipoModelo }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TIPOS.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Nome do modelo</label>
                <Input value={editando.nome ?? ""} onChange={(e) => setEditando((s) => ({ ...s!, nome: e.target.value }))} placeholder="Ex: Contrarrazões RR" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Prioridade padrão</label>
                <Select value={editando.prioridade ?? "media"} onValueChange={(v) => setEditando((s) => ({ ...s!, prioridade: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="baixa">Baixa</SelectItem>
                    <SelectItem value="media">Média</SelectItem>
                    <SelectItem value="alta">Alta</SelectItem>
                    <SelectItem value="urgente">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-muted-foreground">Título template</label>
                <Input value={editando.titulo ?? ""} onChange={(e) => setEditando((s) => ({ ...s!, titulo: e.target.value }))} />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-muted-foreground">Descrição template</label>
                <Textarea rows={3} value={editando.descricao ?? ""} onChange={(e) => setEditando((s) => ({ ...s!, descricao: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Modelo de checklist</label>
                <Select
                  value={((editando.padroes as any)?.checklist_modelo_id as string) || "__none__"}
                  onValueChange={(v) => setEditando((s) => {
                    const p = { ...((s!.padroes ?? {}) as Record<string, any>) };
                    if (v === "__none__") delete p.checklist_modelo_id; else p.checklist_modelo_id = v;
                    return { ...s!, padroes: p };
                  })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Nenhum</SelectItem>
                    {checklists.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Cor</label>
                <Input type="color" className="h-10 w-20 p-1"
                  value={((editando.padroes as any)?.cor as string) || "#64748b"}
                  onChange={(e) => setEditando((s) => ({ ...s!, padroes: { ...((s!.padroes ?? {}) as any), cor: e.target.value } }))} />
              </div>
              {(editando.tipo ?? "tarefa") !== "parcela" && (
                <>
                  <div className="md:col-span-2">
                    <label className="text-xs text-muted-foreground">Responsáveis padrão (entram ao usar o modelo)</label>
                    <PeoplePicker
                      selectedIds={((editando.padroes as any)?.responsaveis_ids as string[]) || []}
                      onChange={(ids) => setEditando((s) => ({ ...s!, padroes: { ...((s!.padroes ?? {}) as any), responsaveis_ids: ids } }))}
                      placeholder="Adicionar responsável"
                      emptyLabel="Nenhum responsável padrão"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs text-muted-foreground">Envolvidos padrão</label>
                    <PeoplePicker
                      selectedIds={((editando.padroes as any)?.envolvidos_ids as string[]) || []}
                      onChange={(ids) => setEditando((s) => ({ ...s!, padroes: { ...((s!.padroes ?? {}) as any), envolvidos_ids: ids } }))}
                      placeholder="Adicionar envolvido"
                      emptyLabel="Nenhum envolvido padrão"
                    />
                  </div>
                </>
              )}
              <div className="md:col-span-2">
                <PadroesModeloEditor
                  tipo={(editando.tipo ?? "tarefa") as TipoModelo}
                  padroes={(editando.padroes ?? {}) as Record<string, any>}
                  onChange={(p) => setEditando((s) => ({ ...s!, padroes: p }))}
                />
              </div>
              <div className="md:col-span-2 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditando(null)}><X className="h-4 w-4 mr-1" /> Cancelar</Button>
                <Button onClick={submit} disabled={salvar.isPending}><Save className="h-4 w-4 mr-1" /> Salvar</Button>
              </div>
            </CardContent>
          </Card>
          )}
          </SheetContent>
        </Sheet>

        <Tabs value={tipo} onValueChange={(value) => setTipo(value as TipoModelo)} className="space-y-4">
          <TabsList className="flex h-auto w-full flex-wrap justify-start">
            {TIPOS.map((t) => (
              <TabsTrigger key={t.value} value={t.value} className="gap-2">
                {t.label}
                <Badge variant="secondary">{modelosPorTipo.get(t.value)?.length ?? 0}</Badge>
              </TabsTrigger>
            ))}
          </TabsList>

          {isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
          {!isLoading && modelos.length === 0 && <p className="text-sm text-muted-foreground">Nenhum modelo cadastrado.</p>}
          {!isLoading && modelos.length > 0 && TIPOS.map((t) => (
            <TabsContent key={t.value} value={t.value} className="mt-0">
              {(modelosPorTipo.get(t.value)?.length ?? 0) === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum modelo de {t.label.toLowerCase()} cadastrado.</p>
              ) : (
                <Card>
                  <CardHeader className="pb-2 flex flex-row flex-wrap items-center gap-2 space-y-0">
                    <CardTitle className="text-base">{t.label}</CardTitle>
                    <Badge variant="secondary">{modelosPorTipo.get(t.value)?.length}</Badge>
                    {(() => {
                      const visiveis = (modelosPorTipo.get(t.value) ?? []).slice(0, limite).filter((m) => podeEditar(m.coordenacao_id));
                      if (!visiveis.length) return null;
                      const todos = visiveis.every((m) => selecionados.has(m.id));
                      return (
                        <div className="ml-auto flex items-center gap-3">
                          <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <Checkbox checked={todos} onCheckedChange={(v) => setSelecionados(v ? new Set(visiveis.map((m) => m.id)) : new Set())} />
                            Selecionar todos
                          </label>
                          {selecionados.size > 0 && <span className="text-sm text-muted-foreground">{selecionados.size} selecionado(s)</span>}
                          <Button size="sm" variant="destructive" disabled={!selecionados.size || remover.isPending}
                            onClick={() => setConfirmar([...selecionados])}>
                            <Trash2 className="h-3.5 w-3.5 mr-1" /> Excluir selecionados
                          </Button>
                        </div>
                      );
                    })()}
                  </CardHeader>
                  <CardContent className="grid gap-2">
                    {tipo === t.value && modelosPorTipo.get(t.value)?.slice(0, limite).map((m) => (
                      <div key={m.id} className="flex items-start justify-between border rounded p-2 gap-2"
                        style={(m.padroes as any)?.cor ? { borderLeft: `4px solid ${(m.padroes as any).cor}` } : undefined}>
                        <div className="min-w-0 flex items-start gap-2">
                          {podeEditar(m.coordenacao_id) && (
                            <Checkbox className="mt-0.5" checked={selecionados.has(m.id)} onCheckedChange={() => alternar(m.id)} aria-label={`Selecionar ${m.nome}`} />
                          )}
                          <div className="min-w-0">
                          <div className="font-medium text-sm truncate">
                            {m.nome}
                            {(m.padroes as any)?.checklist_modelo_id && <Badge variant="outline" className="ml-2 text-[10px]">Checklist</Badge>}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">{m.titulo}</div>
                          {m.descricao && <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{m.descricao}</div>}
                          </div>
                        </div>
                        {podeEditar(m.coordenacao_id) && (
                          <div className="flex gap-1 flex-shrink-0">
                            <Button size="sm" variant="ghost" onClick={() => setEditando(m)}>Editar</Button>
                            <Button size="sm" variant="ghost" onClick={() => setConfirmar([m.id])}>
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                    {tipo === t.value && (modelosPorTipo.get(t.value)?.length ?? 0) > limite && (
                      <Button variant="outline" onClick={() => setLimite((l) => l + 200)}>
                        Mostrar mais ({(modelosPorTipo.get(t.value)?.length ?? 0) - limite} restantes)
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          ))}
        </Tabs>
        <AlertDialog open={!!confirmar} onOpenChange={(o) => !o && setConfirmar(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir {confirmar?.length ?? 0} modelo(s)?</AlertDialogTitle>
              <AlertDialogDescription>Os modelos serão removidos. As tarefas já criadas não serão alteradas.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={async () => {
                const ids = confirmar ?? []; setConfirmar(null);
                await remover.mutateAsync(ids).catch(() => {});
                setSelecionados((s) => { const n = new Set(s); ids.forEach((i) => n.delete(i)); return n; });
              }}>Excluir</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MainLayout>
  );
}