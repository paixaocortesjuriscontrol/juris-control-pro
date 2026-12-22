import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { AudienciaFormSimplificado } from '@/components/audiencias/AudienciaFormSimplificado';
export function AudienciasVinculadasPrazo({prazoId}:{prazoId?:string}) {
 const {user}=useAuth(); const [audiencia,setAudiencia]=useState<any>(null);
 const q=useQuery({queryKey:['prazo-audiencias',user?.id,prazoId],enabled:!!user && !!prazoId,queryFn:async()=>{const {data,error}=await supabase.from('audiencias_prazos').select('audiencia:audiencias_detectadas(*)').eq('prazo_id',prazoId!);if(error)throw error;return(data || []).map((x:any)=>x.audiencia).filter(Boolean);}});
 if(!prazoId)return null;
 return <section className="rounded border p-3 space-y-2"><h4 className="font-semibold text-sm">Audiências vinculadas</h4>{q.isFetching?<p className="text-xs">Carregando audiências…</p>:q.isError?<p role="alert">Não foi possível carregar as audiências vinculadas.</p>:!q.data?.length?<p className="text-xs text-muted-foreground">Nenhuma audiência vinculada.</p>:q.data.map(a=><Button type="button" key={a.id} variant="link" className="h-auto whitespace-normal text-left" onClick={()=>setAudiencia(a)}>{a.titulo || a.tipo_audiencia || 'Audiência'} · {a.data_audiencia?.slice(0,10).split('-').reverse().join('/')}</Button>)}
 <Sheet open={!!audiencia} onOpenChange={o=>{if(!o)setAudiencia(null);}}><SheetContent side="right" className="w-full sm:max-w-4xl flex flex-col p-0"><SheetHeader className="shrink-0 p-5 border-b text-left"><SheetTitle>Audiência vinculada</SheetTitle><SheetDescription>Datas e situações do prazo e da audiência são independentes.</SheetDescription></SheetHeader><div className="flex-1 overflow-y-auto p-5">{audiencia && <AudienciaFormSimplificado audienciaParaEditar={audiencia} onCancel={()=>setAudiencia(null)} onSuccess={()=>{setAudiencia(null);void q.refetch();}}/>}</div></SheetContent></Sheet></section>;
}
