import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { PrazoDialog } from '@/components/prazos/PrazoDialog';
import { PessoasDoItem } from '@/components/comum/PessoasDoItem';
import { usePessoasItens } from '@/hooks/usePessoasItens';
import { invalidarItensAgenda } from '@/lib/invalidarItensAgenda';
import { adicionarPrazoUnico, erroVinculoAudienciaPrazo } from '@/lib/audienciaPrazos';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
export type PrazosAudienciaHandle = { salvar: (id: string) => Promise<void>; limpar: () => void };
type Props = { audienciaId?: string; processoId?: string | null; coordenacaoId?: string | null; standalone?: boolean };
const campos = 'id,titulo,status,data_vencimento,data_fatal,coordenacao_id,processo_id,tipo_registro,tipo_tarefa';
const dataBR = (v?: string) => v ? v.slice(0,10).split('-').reverse().join('/') : '—';
export const PrazosVinculadosAudiencia = forwardRef<PrazosAudienciaHandle, Props>(function PrazosVinculadosAudiencia({ audienciaId, processoId, coordenacaoId, standalone }, ref) {
  const { user } = useAuth(); const qc = useQueryClient();
  const [selecionados, setSelecionados] = useState<any[]>([]); const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(0); const [semProcesso, setSemProcesso] = useState(false);
  const [painel, setPainel] = useState<'buscar' | 'criar' | null>(null); const [detalhe, setDetalhe] = useState<any>(null);
  const [salvando, setSalvando] = useState(false); const alterado = useRef(false); const antesBusca = useRef<any[]>([]);
  const links = useQuery({ queryKey: ['audiencias-prazos', user?.id, audienciaId], enabled: !!user && !!audienciaId,
    queryFn: async () => { const { data, error } = await supabase.from('audiencias_prazos').select(`prazo:tarefas(${campos})`).eq('audiencia_id', audienciaId!); if(error) throw error; return (data || []).map((x:any) => x.prazo).filter(Boolean); } });
  useEffect(() => { alterado.current=false; setSelecionados([]); }, [audienciaId, user?.id]);
  useEffect(() => { if(links.data && !alterado.current) setSelecionados(links.data); }, [links.data]);
  const lista = useQuery({ queryKey: ['audiencia-prazos-busca',user?.id,coordenacaoId,processoId,semProcesso,busca,pagina], enabled: painel==='buscar' && !!user && !!coordenacaoId,
    queryFn: async () => { let q = supabase.from('tarefas').select(campos,{count:'exact'}).eq('coordenacao_id',coordenacaoId!).or('tipo_registro.eq.prazo,tipo_tarefa.ilike.PRAZO%');
      q = semProcesso || !processoId ? q.is('processo_id',null) : q.eq('processo_id',processoId);
      if(busca.trim()) q=q.ilike('titulo',`%${busca.trim().replace(/[%_]/g,'')}%`);
      const {data,error,count}=await q.order('data_vencimento',{ascending:true}).order('id').range(pagina*20,pagina*20+19); if(error) throw error; return {itens:data || [], total:count || 0}; } });
  const pessoas=usePessoasItens([...selecionados,...(lista.data?.itens || [])],'tarefas');
  function adicionar(p:any) { const erro=erroVinculoAudienciaPrazo({coordenacao_id:coordenacaoId,processo_id:processoId},p); if(erro) { toast.error(erro); return; } alterado.current=true; setSelecionados(xs=>adicionarPrazoUnico(xs,p)); }
  async function salvar(id:string) {
    if(audienciaId && (links.isPending || links.isError)) throw new Error('Aguarde carregar os vínculos da audiência antes de salvar.');
    if(!alterado.current) return;
    for(const p of selecionados) { const erro=erroVinculoAudienciaPrazo({coordenacao_id:coordenacaoId,processo_id:processoId},p); if(erro) throw new Error(erro); }
    const {error}=await supabase.rpc('sincronizar_audiencia_prazos',{p_audiencia_id:id,p_prazo_ids:selecionados.map(p=>p.id)}); if(error) throw error;
    alterado.current=false;
    await Promise.all([qc.invalidateQueries({queryKey:['audiencias-prazos']}),qc.invalidateQueries({queryKey:['prazo-audiencias']}),invalidarItensAgenda(qc)]);
  }
  useImperativeHandle(ref,()=>({salvar,limpar:()=>{alterado.current=false;setSelecionados([]);}}));
  async function abrirDetalhe(p:any) {
    const {data,error}=await supabase.from("tarefas").select("*").eq("id",p.id).single();
    if(error) { toast.error("Não foi possível abrir o prazo."); return; } setDetalhe(data);
  }
  async function novo(info:{id:string}) {
    const {data,error}=await supabase.from('tarefas').select(campos).eq('id',info.id).single(); if(error) { toast.error('Prazo salvo, mas não foi possível selecioná-lo. Use Selecionar prazo existente.'); return; }
    adicionar(data); setPainel(null);
  }
  return <section className="space-y-3 rounded-lg border p-3" aria-label="Prazos vinculados">
    <h4 className="font-semibold text-sm">Prazos vinculados</h4>
    <p className="text-xs text-muted-foreground">Opcional. Vincule vários prazos sem alterar suas datas ou situações.</p>
    {!standalone && <p className="text-xs text-muted-foreground">Confirme as alterações dos vínculos no botão Salvar da audiência.</p>}
    {links.isFetching && audienciaId && <p className="text-xs">Carregando prazos vinculados…</p>}
    {links.isError && <div role="alert">Não foi possível carregar os vínculos. <Button type="button" variant="outline" onClick={()=>void links.refetch()}>Tentar novamente</Button></div>}
    {!selecionados.length && !links.isFetching && <p className="text-xs text-muted-foreground">Nenhum prazo selecionado.</p>}
    {selecionados.map(p=><div key={p.id} className="rounded border p-2 space-y-1"><Button type="button" variant="link" className="h-auto p-0 text-left whitespace-normal" onClick={()=>void abrirDetalhe(p)}>{p.titulo}</Button><p className="text-xs">{p.status} · Limite: {dataBR(p.data_vencimento)}</p><PessoasDoItem pessoas={pessoas(p)}/><Button type="button" size="sm" variant="ghost" onClick={()=>{alterado.current=true;setSelecionados(xs=>xs.filter(x=>x.id!==p.id));}}>Remover vínculo</Button></div>)}
    <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={!coordenacaoId || (!!audienciaId && (links.isPending || links.isError))} onClick={()=>{antesBusca.current=selecionados;setPainel('buscar');}}>Selecionar prazo existente</Button><Button type="button" variant="outline" disabled={!coordenacaoId || (!!audienciaId && (links.isPending || links.isError))} onClick={()=>setPainel('criar')}>Criar novo prazo</Button></div>
    {!coordenacaoId && <p className="text-xs">Selecione a coordenação antes de vincular prazos.</p>}
    {standalone && audienciaId && <Button type="button" disabled={salvando || links.isPending || links.isError} onClick={async()=>{setSalvando(true);try {await salvar(audienciaId);toast.success('Vínculos salvos.');}catch(e:any){toast.error(e.message);}finally{setSalvando(false);}}}>{salvando && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}Salvar vínculos</Button>}
    <Sheet open={painel!==null} onOpenChange={o=>{if(!o){if(painel==='buscar')setSelecionados(antesBusca.current);setPainel(null);}}}><SheetContent side="right" className="w-full sm:max-w-3xl flex flex-col p-0 gap-0">
      <SheetHeader className="shrink-0 border-b p-5 text-left"><SheetTitle>{painel==='criar'?'Criar prazo para audiência':'Selecionar prazos existentes'}</SheetTitle><SheetDescription>{painel==='criar'?'O prazo é salvo ao confirmar este formulário. Se cancelar a audiência depois, ele permanece cadastrado, sem vínculo.':'Escolha prazos da mesma coordenação e processo. A seleção será gravada ao salvar a audiência ou os vínculos.'}</SheetDescription></SheetHeader>
      {painel==='criar'?<div className="flex-1 min-h-0 overflow-hidden"><PrazoDialog open inline defaultProcessoId={processoId || undefined} defaultCoordenacaoId={coordenacaoId || undefined} onAfterCreate={info=>void novo(info)} onOpenChange={o=>{if(!o)setPainel(null);}}/></div>:<><div className="flex-1 overflow-y-auto p-5 space-y-3"><Input aria-label="Buscar prazo pelo título" placeholder="Buscar prazo pelo título" value={busca} onChange={e=>{setBusca(e.target.value);setPagina(0);}}/><label className="flex gap-2 text-sm"><Checkbox checked={semProcesso} onCheckedChange={c=>{setSemProcesso(c===true);setPagina(0);}}/>Mostrar prazos sem processo</label>
        {lista.isFetching?<p>Buscando prazos…</p>:lista.isError?<p role="alert">Não foi possível buscar os prazos.</p>:!lista.data?.itens.length?<p>Nenhum prazo encontrado.</p>:lista.data.itens.map((p:any)=><div key={p.id} className="rounded border p-3 space-y-2"><label className="flex gap-2 items-start"><Checkbox aria-label={`Selecionar ${p.titulo}`} checked={selecionados.some(x=>x.id===p.id)} onCheckedChange={c=>{if(c)adicionar(p);else{alterado.current=true;setSelecionados(xs=>xs.filter(x=>x.id!==p.id));}}}/><span>{p.titulo}</span></label><p className="text-xs">{p.status} · Limite: {dataBR(p.data_vencimento)}</p><PessoasDoItem pessoas={pessoas(p)}/></div>)}
        <div className="flex gap-2"><Button type="button" variant="outline" disabled={!pagina || lista.isFetching} onClick={()=>setPagina(p=>p-1)}>Anterior</Button><Button type="button" variant="outline" disabled={lista.isFetching || (pagina+1)*20>=(lista.data?.total || 0)} onClick={()=>setPagina(p=>p+1)}>Próxima</Button></div></div><div className="shrink-0 border-t p-5 flex gap-2"><Button type="button" variant="outline" onClick={()=>{setSelecionados(antesBusca.current);setPainel(null);}}>Cancelar seleção</Button><Button type="button" onClick={()=>setPainel(null)}>Confirmar seleção</Button></div></>}
    </SheetContent></Sheet>
    <Sheet open={!!detalhe} onOpenChange={o=>{if(!o)setDetalhe(null);}}><SheetContent side="right" className="w-full sm:max-w-5xl flex flex-col p-0"><SheetHeader className="p-5 border-b text-left shrink-0"><SheetTitle>Prazo vinculado</SheetTitle><SheetDescription>Ficha completa do prazo.</SheetDescription></SheetHeader>{detalhe && <div className="flex-1 min-h-0 overflow-hidden"><PrazoDialog open inline prazo={detalhe} onOpenChange={o=>{if(!o){setDetalhe(null);void links.refetch();}}}/></div>}</SheetContent></Sheet>
  </section>;
});
