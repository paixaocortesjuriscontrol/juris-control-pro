import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, GitBranch, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { IniciarWorkflowDialog } from '@/components/workflow/IniciarWorkflowDialog';
import { useCoordenacoesDoUsuario } from '@/hooks/useCoordenacoesDoUsuario';
import { useEtapasWorkflowExecucao } from '@/hooks/useEtapasWorkflowItem';
import { useIniciarWorkflow } from '@/hooks/useWorkflows';
import { situacaoEtapaWorkflow } from '@/lib/etapasWorkflowItem';
import type { IniciarWorkflowInput } from '@/lib/workflowExecutor';
import { adicionarExecucaoUnica, erroVinculoAudienciaWorkflow, idsParaSincronizar, situacaoExecucao } from '@/lib/audienciaWorkflows';

export type WorkflowsAudienciaHandle = { salvar: (id: string) => Promise<void>; limpar: () => void };
type Props = { audienciaId?: string; processoId?: string | null; processoNumero?: string | null; coordenacaoId?: string | null };
type Pendente = { chave: string; entrada: IniciarWorkflowInput; nome: string; etapas: number };

const CAMPOS = 'id,status,data_inicio,coordenacao_id,processo_id,workflow_id,workflows(nome)';
const sb = supabase as any;
const dataBR = (v?: string | null) => (v ? v.slice(0, 10).split('-').reverse().join('/') : '—');

/** Etapas de um workflow vinculado: somente leitura, nunca avança nem retoma o fluxo. */
export function EtapasWorkflowVinculado({ execucaoId }: { execucaoId: string }) {
  const { data, isLoading, error } = useEtapasWorkflowExecucao(execucaoId);
  if (isLoading) return <p className="text-xs text-muted-foreground">Carregando etapas…</p>;
  if (error) return <p role="alert" className="text-xs text-destructive">Não foi possível carregar as etapas.</p>;
  if (!data?.linhas.length) return <p className="text-xs text-muted-foreground">Sem etapas registradas.</p>;
  return (
    <ol aria-label="Etapas do workflow" className="space-y-1">
      {data.linhas.map((etapa, i) => (
        <li key={etapa.id} className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">{i + 1}.</span>
          <span className="min-w-0 break-words">{etapa.titulo}</span>
          <Badge variant={etapa.exec?.status === 'cancelada' ? 'destructive' : 'outline'} className="whitespace-normal text-[10px]">{situacaoEtapaWorkflow(etapa.exec)}</Badge>
        </li>
      ))}
    </ol>
  );
}

export const WorkflowsVinculadosAudiencia = forwardRef<WorkflowsAudienciaHandle, Props>(function WorkflowsVinculadosAudiencia(
  { audienciaId, processoId, processoNumero, coordenacaoId }, ref,
) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const iniciar = useIniciarWorkflow();
  const { coordenacoes, isAdmin } = useCoordenacoesDoUsuario();
  const acessiveis: string[] | 'todas' = isAdmin ? 'todas' : (coordenacoes || []).map((c: any) => c.id);
  const [selecionados, setSelecionados] = useState<any[]>([]);
  const [pendentes, setPendentes] = useState<Pendente[]>([]);
  const [painel, setPainel] = useState<'buscar' | 'iniciar' | null>(null);
  const [busca, setBusca] = useState('');
  const [outros, setOutros] = useState(false);
  const [pagina, setPagina] = useState(0);
  const alterado = useRef(false);
  const antesBusca = useRef<any[]>([]);
  /** Execuções já iniciadas num salvamento que falhou depois: não iniciar de novo ao tentar outra vez. */
  const iniciados = useRef<string[]>([]);

  const links = useQuery({
    queryKey: ['audiencias-workflows', user?.id, audienciaId],
    enabled: !!user && !!audienciaId,
    queryFn: async () => {
      const { data, error } = await sb.from('audiencias_workflows').select(`execucao:workflow_execucoes(${CAMPOS})`).eq('audiencia_id', audienciaId);
      if (error) throw error;
      return (data || []).map((x: any) => x.execucao).filter(Boolean);
    },
  });
  useEffect(() => { alterado.current = false; iniciados.current = []; setSelecionados([]); setPendentes([]); }, [audienciaId, user?.id]);
  useEffect(() => { if (links.data && !alterado.current) setSelecionados(links.data); }, [links.data]);

  const soDoProcesso = !!processoId && !outros;
  const termo = busca.trim().replace(/[%_,()]/g, '');
  const porNumero = termo.replace(/\D/g, '').length >= 5;
  const lista = useQuery({
    queryKey: ['audiencia-workflows-busca', user?.id, coordenacaoId, processoId, soDoProcesso, termo, pagina],
    enabled: painel === 'buscar' && !!user && !!coordenacaoId,
    queryFn: async () => {
      const filtraNome = !!termo && !porNumero;
      const filtraNumero = !!termo && porNumero;
      const campos = `id,status,data_inicio,coordenacao_id,processo_id,workflow_id,workflows${filtraNome ? '!inner' : ''}(nome),processos${filtraNumero ? '!inner' : ''}(numero_processo)`;
      let q = sb.from('workflow_execucoes').select(campos, { count: 'exact' }).eq('status', 'em_andamento').eq('coordenacao_id', coordenacaoId);
      if (soDoProcesso) q = q.eq('processo_id', processoId);
      if (filtraNome) q = q.ilike('workflows.nome', `%${termo}%`);
      if (filtraNumero) q = q.ilike('processos.numero_processo', `%${termo}%`);
      const { data, error, count } = await q.order('data_inicio', { ascending: false }).order('id').range(pagina * 20, pagina * 20 + 19);
      if (error) throw error;
      return { itens: data || [], total: count || 0 };
    },
  });

  const bloqueado = !coordenacaoId || (!!audienciaId && (links.isPending || links.isError));
  function adicionar(e: any) {
    const erro = erroVinculoAudienciaWorkflow({ coordenacao_id: coordenacaoId }, e, acessiveis);
    if (erro) { toast.error(erro); return; }
    alterado.current = true;
    setSelecionados((xs) => adicionarExecucaoUnica(xs, e));
  }
  function remover(id: string) { alterado.current = true; setSelecionados((xs) => xs.filter((x) => x.id !== id)); }

  async function invalidar() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['audiencias-workflows'] }),
      qc.invalidateQueries({ queryKey: ['workflow-execucoes'] }),
      qc.invalidateQueries({ queryKey: ['workflow-execucao-etapas'] }),
      qc.invalidateQueries({ queryKey: ['minhas-responsabilidades', 'contagem-workflow'] }),
    ]);
  }

  async function salvar(id: string) {
    if (audienciaId && (links.isPending || links.isError)) throw new Error('Aguarde carregar os workflows vinculados antes de salvar.');
    if (!alterado.current && !pendentes.length && !iniciados.current.length) return;
    // Só agora, com a audiência salva, os workflows reservados começam (um por vez).
    for (const p of pendentes) {
      const r = await iniciar.mutateAsync(p.entrada);
      iniciados.current = [...iniciados.current, r.execucaoId];
      setPendentes((xs) => xs.filter((x) => x.chave !== p.chave));
    }
    const { error } = await sb.rpc('sincronizar_audiencia_workflows', { p_audiencia_id: id, p_execucao_ids: idsParaSincronizar(selecionados, iniciados.current) });
    if (error) throw error;
    alterado.current = false; iniciados.current = [];
    await invalidar();
  }
  useImperativeHandle(ref, () => ({ salvar, limpar: () => { alterado.current = false; iniciados.current = []; setSelecionados([]); setPendentes([]); } }));

  /** Audiência já cadastrada: o workflow começa ao confirmar e o vínculo é gravado na hora. */
  async function vincularIniciado(execucaoId: string) {
    const { error } = await sb.from('audiencias_workflows').insert({ audiencia_id: audienciaId, execucao_id: execucaoId, criado_por: user?.id });
    if (error) { toast.error('Workflow iniciado, mas o vínculo com a audiência falhou. Use Vincular workflow existente.'); return; }
    const { data } = await sb.from('workflow_execucoes').select(CAMPOS).eq('id', execucaoId).maybeSingle();
    if (data) setSelecionados((xs) => adicionarExecucaoUnica(xs, data));
    await invalidar();
  }

  const vazio = !selecionados.length && !pendentes.length && !links.isFetching;
  return (
    <section className="space-y-3 rounded-lg border p-3" aria-label="Workflows vinculados">
      <h4 className="flex items-center gap-2 text-sm font-semibold"><GitBranch className="h-4 w-4" /> Workflows vinculados</h4>
      <p className="text-xs text-muted-foreground">Opcional. Organize a preparação da audiência em etapas. O vínculo não altera datas nem retoma workflows parados.</p>
      {links.isFetching && audienciaId && <p className="text-xs">Carregando workflows vinculados…</p>}
      {links.isError && <div role="alert" className="text-xs">Não foi possível carregar os workflows vinculados. <Button type="button" size="sm" variant="outline" onClick={() => void links.refetch()}>Tentar novamente</Button></div>}
      {vazio && <p className="text-xs text-muted-foreground">Nenhum workflow vinculado.</p>}
      {selecionados.map((e) => (
        <div key={e.id} className="space-y-2 rounded border p-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 break-words text-sm font-medium">{e.workflows?.nome ?? 'Workflow'}</span>
            <Badge variant="outline">{situacaoExecucao(e.status)}</Badge>
            <span className="text-xs text-muted-foreground">Início: {dataBR(e.data_inicio)}</span>
          </div>
          <EtapasWorkflowVinculado execucaoId={e.id} />
          <div className="flex flex-wrap gap-1">
            <Button type="button" size="sm" variant="ghost" onClick={() => window.open(`/workflow?id=${e.workflow_id}`, '_blank', 'noopener,noreferrer')}><ExternalLink className="mr-1 h-3.5 w-3.5" /> Abrir workflow</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => remover(e.id)}>Remover vínculo</Button>
          </div>
        </div>
      ))}
      {pendentes.map((p) => (
        <div key={p.chave} className="space-y-1 rounded border border-dashed p-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 break-words text-sm font-medium">{p.nome}</span>
            <Badge variant="secondary">Será iniciado ao salvar a audiência</Badge>
          </div>
          <p className="text-xs text-muted-foreground">{p.etapas} etapa(s) · Início: {dataBR(p.entrada.data_inicio)}</p>
          <Button type="button" size="sm" variant="ghost" onClick={() => setPendentes((xs) => xs.filter((x) => x.chave !== p.chave))}>Não iniciar</Button>
        </div>
      ))}
      {alterado.current && audienciaId && <p className="text-xs text-muted-foreground">Confirme as alterações dos vínculos no botão Salvar da audiência.</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={bloqueado} onClick={() => setPainel('iniciar')}>Iniciar novo workflow</Button>
        <Button type="button" variant="outline" disabled={bloqueado} onClick={() => { antesBusca.current = selecionados; setBusca(''); setPagina(0); setPainel('buscar'); }}>Vincular workflow existente</Button>
      </div>
      {!coordenacaoId && <p className="text-xs">Selecione a coordenação antes de vincular workflows.</p>}

      <Sheet open={painel !== null} onOpenChange={(o) => { if (!o) { if (painel === 'buscar') setSelecionados(antesBusca.current); setPainel(null); } }}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-3xl" onSubmit={(e) => e.stopPropagation()}>
          <SheetHeader className="shrink-0 border-b p-5 text-left">
            <SheetTitle>{painel === 'iniciar' ? 'Iniciar workflow para a audiência' : 'Vincular workflows existentes'}</SheetTitle>
            <SheetDescription>
              {painel === 'iniciar'
                ? audienciaId
                  ? 'Confira as etapas antes de confirmar. O workflow começa ao confirmar e já fica vinculado a esta audiência.'
                  : 'Confira as etapas antes de confirmar. O workflow só começa quando a audiência for salva; se o cadastro for cancelado, nada é criado.'
                : 'Mostra workflows em andamento. Vincular não cria, avança nem retoma etapas. A seleção é gravada ao salvar a audiência.'}
            </SheetDescription>
          </SheetHeader>
          {painel === 'iniciar' ? (
            <div className="min-h-0 flex-1 overflow-hidden">
              <IniciarWorkflowDialog
                inline
                preSelectedProcesso={processoId ? { id: processoId, numero: processoNumero || 'Processo da audiência', coordenacao_id: coordenacaoId || undefined } : null}
                coordenacaoInicial={coordenacaoId || undefined}
                rotuloConfirmar={audienciaId ? 'Iniciar e vincular' : 'Confirmar para iniciar ao salvar'}
                onPreparar={audienciaId ? undefined : (entrada, resumo) => setPendentes((xs) => [...xs, { chave: `${Date.now()}-${xs.length}`, entrada, ...resumo }])}
                onExecucaoIniciada={audienciaId ? vincularIniciado : undefined}
                onDone={() => setPainel(null)}
              />
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                <Input aria-label="Buscar workflow" placeholder="Buscar pelo nome do workflow ou número do processo" value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(0); }} />
                {processoId && (
                  <label className="flex gap-2 text-sm">
                    <Checkbox checked={outros} onCheckedChange={(c) => { setOutros(c === true); setPagina(0); }} />
                    Procurar também em outros processos da coordenação
                  </label>
                )}
                {lista.isFetching ? <p>Buscando workflows…</p>
                  : lista.isError ? <p role="alert">Não foi possível buscar os workflows.</p>
                  : !lista.data?.itens.length ? <p>Nenhum workflow em andamento encontrado.</p>
                  : lista.data.itens.map((e: any) => (
                    <div key={e.id} className="space-y-1 rounded border p-3">
                      <label className="flex items-start gap-2">
                        <Checkbox aria-label={`Selecionar ${e.workflows?.nome ?? 'workflow'} iniciado em ${dataBR(e.data_inicio)}`} checked={selecionados.some((x) => x.id === e.id)} onCheckedChange={(c) => (c ? adicionar(e) : remover(e.id))} />
                        <span className="min-w-0 break-words">{e.workflows?.nome ?? 'Workflow'}</span>
                      </label>
                      <p className="text-xs text-muted-foreground">Início: {dataBR(e.data_inicio)} · {e.processos?.numero_processo ? `Processo ${e.processos.numero_processo}` : 'Sem processo'}</p>
                    </div>
                  ))}
                <div className="flex gap-2">
                  <Button type="button" variant="outline" disabled={!pagina || lista.isFetching} onClick={() => setPagina((p) => p - 1)}>Anterior</Button>
                  <Button type="button" variant="outline" disabled={lista.isFetching || (pagina + 1) * 20 >= (lista.data?.total || 0)} onClick={() => setPagina((p) => p + 1)}>Próxima</Button>
                </div>
              </div>
              <div className="flex shrink-0 gap-2 border-t p-5">
                <Button type="button" variant="outline" onClick={() => { setSelecionados(antesBusca.current); setPainel(null); }}>Cancelar seleção</Button>
                <Button type="button" onClick={() => setPainel(null)}>Confirmar seleção</Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      {iniciar.isPending && <p className="flex items-center gap-2 text-xs"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Iniciando workflow…</p>}
    </section>
  );
});
