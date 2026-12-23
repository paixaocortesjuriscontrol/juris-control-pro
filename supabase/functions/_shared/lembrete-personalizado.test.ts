import { test } from "node:test";
import assert from "node:assert/strict";
(globalThis as any).Deno ??= { env: { get: () => undefined } };
const { processarLembretesPersonalizados } = await import("./lembrete-personalizado");
function cliente(opcoes: {status?: string; ativo?: boolean; canal?: boolean; antecedencia?: number; falha?: boolean; lembretes?: {dias: number; uteis: boolean}[]} = {}) {
  const reservas = new Set<string>(), historico: any[] = [];
  const item = {id:"atividade", titulo:"Solicitar subsídios", status:opcoes.status || "pendente",coordenacao_id:"coord",tipo_tarefa:"PRAZO",data_vencimento:"2026-12-23",data_fatal:"2026-12-24",lembrete_dias:opcoes.antecedencia ?? 2,lembrete_uteis:false,lembretes_personalizados:opcoes.lembretes,tarefa_responsaveis:[{usuario_id:"pessoa"}],tarefa_envolvidos:[],criado_por:"pessoa"};
  const valores: Record<string, any> = {config_envio_alertas_tarefas:[{coordenacao_id:"coord",tipo_tarefa:"PRAZO",canal_email:opcoes.canal ?? true,canal_whatsapp:false,ativo:true}],tarefas:[item],audiencias_detectadas:[],eventos_agenda:[],feriados_coordenacao:[],coordenacoes:{usar_feriados_nacionais:false},membros_coordenacao:[],profiles:[{id:"pessoa",email:"teste@example.test"}],config_notificacoes_usuario:opcoes.ativo === false ? [{usuario_id:"pessoa",coordenacao_id:"coord",ativo:false}] : []};
  const sb = {
    rpc: async () => ({data:"2026-12-22",error:null}),
    from: (tabela: string) => {
      let insert: any, update: any;
      const resolver = () => {
        if (insert) { if(reservas.has(insert.chave_lembrete)) return {data:null,error:{code:"23505"}}; reservas.add(insert.chave_lembrete);historico.push({...insert,id:String(historico.length)});return {data:{id:String(historico.length-1)},error:null}; }
        if (update) {historico[historico.length-1] = {...historico[historico.length-1],...update};return {data:null,error:null};}
        return {data:valores[tabela] || [],error:null};
      };
      const q: any = {select:()=>q,eq:()=>q,not:()=>q,order:()=>q,range:()=>q,in:()=>q,insert:(x:any)=>{insert=x;return q;},update:(x:any)=>{update=x;return q;},single:async()=>resolver(),then:(resolve:any,reject:any)=>Promise.resolve(resolver()).then(resolve,reject)};
      return q;
    },
  };
  return {sb,historico};
}
const agora = new Date("2026-12-22T15:00:00Z");
test("dois executores reservam um único aviso para o mesmo destinatário e canal", async()=>{
  const c = cliente(); let envios=0;
  const enviar=async()=>{envios++;return {ok:true};};
  await Promise.all([processarLembretesPersonalizados(c.sb,enviar,enviar,agora),processarLembretesPersonalizados(c.sb,enviar,enviar,agora)]);
  assert.equal(envios,1);assert.equal(c.historico.length,1);assert.equal(c.historico[0].status,"enviado");assert.match(c.historico[0].conteudo,/24\/12\/2026/);
});
test("canais desligados não enviam", async()=>{const c=cliente({canal:false});let n=0;await processarLembretesPersonalizados(c.sb,async()=>{n++;return {ok:true};},async()=>{n++;return {ok:true};},agora);assert.equal(n,0);});
test("preferência individual desligada não envia", async()=>{const c=cliente({ativo:false});let n=0;await processarLembretesPersonalizados(c.sb,async()=>{n++;return {ok:true};},async()=>{n++;return {ok:true};},agora);assert.equal(n,0);});
test("encerrado não envia nem reserva aviso",async()=>{const c=cliente({status:"cumprido"});await processarLembretesPersonalizados(c.sb,async()=>{throw Error("não deveria enviar");},async()=>{throw Error("não deveria enviar");},agora);assert.equal(c.historico.length,0);});
test("data futura e passada não enviam retroativamente",async()=>{for(const dias of [1,3]){const c=cliente({antecedencia:dias});await processarLembretesPersonalizados(c.sb,async()=>{throw Error("não deveria enviar");},async()=>{throw Error("não deveria enviar");},agora);assert.equal(c.historico.length,0);}});
test("falha fica registrada sem repetir entrega automaticamente",async()=>{const c=cliente();let n=0;const enviar=async()=>{n++;return {ok:false,erro:"canal indisponível"};};await processarLembretesPersonalizados(c.sb,enviar,enviar,agora);await processarLembretesPersonalizados(c.sb,enviar,enviar,agora);assert.equal(n,1);assert.equal(c.historico[0].status,"falha");});

test("lista envia cada antecedência na sua data e não repete execuções",async()=>{
  const c=cliente({lembretes:[{dias:2,uteis:false},{dias:1,uteis:false},{dias:0,uteis:false}]});
  const textos:string[]=[];const enviar=async(_d:string,_t:string,texto:string)=>{textos.push(texto);return {ok:true};};
  c.sb.rpc=async(_nome?:string,args?:any)=>({data:args?.p_dias===2?"2026-12-22":args?.p_dias===1?"2026-12-23":"2026-12-24",error:null});
  for(const dia of [22,23,24]){
    const now=new Date(`2026-12-${dia}T15:00:00Z`);
    await processarLembretesPersonalizados(c.sb,enviar,enviar,now);
    await processarLembretesPersonalizados(c.sb,enviar,enviar,now);
  }
  assert.equal(textos.length,3);assert.equal(c.historico.length,3);
  assert.match(textos[0],/Antecedência: 2 dias/);assert.match(textos[1],/Antecedência: 1 dias/);assert.match(textos[2],/Antecedência: 0 dias/);
});
test("lista vazia não usa o lembrete antigo",async()=>{
 const c=cliente({lembretes:[]});await processarLembretesPersonalizados(c.sb,async()=>{throw Error("não enviar");},async()=>{throw Error("não enviar");},agora);assert.equal(c.historico.length,0);
});
test("múltiplos avisos encerrados não enviam",async()=>{
 const c=cliente({status:"cumprido",lembretes:[{dias:2,uteis:false},{dias:1,uteis:true}]});await processarLembretesPersonalizados(c.sb,async()=>{throw Error("não enviar");},async()=>{throw Error("não enviar");},agora);assert.equal(c.historico.length,0);
});
