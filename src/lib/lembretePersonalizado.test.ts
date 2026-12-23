import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularLembrete, dataBRT, encerrado, chaveLembrete, referenciasLembrete, lembretesDoItem } from "../../supabase/functions/_shared/lembrete-personalizado-regras";
test("dez dias corridos antes não move para dia útil",()=>assert.equal(calcularLembrete("2026-12-22",10,false),"2026-12-12"));
test("dez dias úteis antes pula sábado domingo e feriado da coordenação",()=>assert.equal(calcularLembrete("2026-12-22",10,true,d=>d==="2026-12-08"),"2026-12-07"));
test("zero é a própria data mesmo no sábado",()=>assert.equal(calcularLembrete("2026-12-26",0,true),"2026-12-26"));
test("passagem de ano sem recesso automático",()=>assert.equal(calcularLembrete("2027-01-04",3,true),"2026-12-30"));
test("não aceita antecedência negativa ou fracionada",()=>{assert.throws(()=>calcularLembrete("2026-12-22",-1,false));assert.throws(()=>calcularLembrete("2026-12-22",1.5,false));});
test("Data fatal é referência do prazo e limite da tarefa",()=>{const item={data_vencimento:"2026-12-22",data_fatal:"2026-12-28",tipo_tarefa:"PRAZO"};assert.equal(referenciasLembrete(item,"tarefas","2026-12-01")[0].referencia,"2026-12-28");assert.equal(referenciasLembrete({...item,tipo_tarefa:"TAREFA"},"tarefas","2026-12-01")[0].referencia,"2026-12-22");assert.equal(referenciasLembrete({...item,data_fatal:null},"tarefas","2026-12-01")[0].referencia,"2026-12-22");});
test("data em horário de Brasília",()=>assert.equal(dataBRT("2026-12-23T01:00:00Z"),"2026-12-22"));
test("encerrados não recebem; protocolado ainda pode receber",()=>{for(const status of ["cumprido","concluido","cancelado","tratado"]) assert.equal(encerrado(status),true);assert.equal(encerrado("protocolado"),false);});
test("reserva distingue canal e referência mas é estável para dois executores",()=>{const key=()=>chaveLembrete("tarefa","id","2026-12-22",10,true,"email","destino");assert.equal(key(),key());assert.notEqual(key(),chaveLembrete("tarefa","id","2026-12-23",10,true,"email","destino"));assert.notEqual(key(),chaveLembrete("tarefa","id","2026-12-22",10,true,"whatsapp","destino"));});
test("série antiga expande além das primeiras 200 ocorrências sem duplicação",()=>{const refs=referenciasLembrete({data_vencimento:"2024-01-01",tipo_tarefa:"TAREFA",recorrente:true,recorrencia_tipo:"daily",lembrete_dias:1},"tarefas","2026-12-22");assert.equal(refs[0].ocorrencia,"2026-12-22");assert.equal(new Set(refs.map(x=>x.ocorrencia)).size,refs.length);});
test("audiência e evento usam suas próprias datas sem processo",()=>{assert.equal(referenciasLembrete({data_audiencia:"2026-12-22T15:00:00Z"},"audiencias_detectadas","2026-12-22")[0].referencia,"2026-12-22");assert.equal(referenciasLembrete({data_inicio:"2026-12-23T01:00:00Z"},"eventos_agenda","2026-12-22")[0].referencia,"2026-12-22");});

test("lembrete antigo vira lista e lista vazia prevalece",()=>{
 assert.deepEqual(lembretesDoItem({lembrete_dias:10,lembrete_uteis:true}),[{dias:10,uteis:true}]);
 assert.deepEqual(lembretesDoItem({lembrete_dias:10,lembretes_personalizados:[]}),[]);
 assert.deepEqual(lembretesDoItem({lembretes_personalizados:[{dias:3,uteis:false},{dias:1,uteis:true}]}),[{dias:3,uteis:false},{dias:1,uteis:true}]);
});
