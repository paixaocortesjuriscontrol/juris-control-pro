import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { prepararItemReagendado, executarReagendamentoOcorrencia } from './reagendarOcorrencia';

const pai = { id: 'serie', titulo: 'ATUALIZAR PLANILHA', coordenacao_id: 'coord', processo_id: 'processo', responsavel_id: 'pessoa', data_vencimento: '2026-12-09', data_fatal: '2026-12-18', recorrente: true, recorrencia_tipo: 'monthly', recorrencia_rrule: 'FREQ=MONTHLY;BYUTIL=ANTES', recorrencia_fim: '2027-12-09', status: 'pendente' };
const params = { itemId: 'serie', dataOcorrencia: '2026-12-09', novaData: '2026-12-10' };

test('mudar somente 09 para 10 não muda a série nem gera outra repetição', () => {
 const antes = JSON.stringify(pai);
 const copia = prepararItemReagendado(pai, params);
 assert.equal(copia.data_vencimento, '2026-12-10');
 assert.equal(copia.recorrente, false);
 assert.equal(copia.recorrencia_rrule, null);
 assert.equal(copia.recorrencia_fim, null);
 assert.equal(copia.processo_id, pai.processo_id);
 assert.equal(copia.responsavel_id, pai.responsavel_id);
 assert.equal(JSON.stringify(pai), antes);
});
test('reagendamento mantém a distância entre data limite e fatal', () => {
 assert.equal(prepararItemReagendado(pai, params).data_fatal, '2026-12-19');
 assert.equal(prepararItemReagendado(pai, { ...params, novaData: '2026-12-08' }).data_fatal, '2026-12-17');
});
test('não inventa data fatal e permite reagendar ocorrência já concluída sem concluir a nova', () => {
 const copia = prepararItemReagendado({ ...pai, data_fatal: null, status: 'cumprido', data_cumprimento: '2026-12-11' }, params);
 assert.equal(copia.data_fatal, null);
 assert.equal(copia.status, 'pendente');
 assert.equal(copia.data_cumprimento, null);
});
test('recusa data vazia, inválida ou igual antes de criar uma cópia', () => {
 for (const novaData of ['', '2026-02-30', '2026-12-09']) assert.throws(() => prepararItemReagendado(pai, { ...params, novaData }));
});

function clienteSimulado(falharPessoas = false, falharLeitura = false) {
 const chamadas: any[] = [];
 const client = { from(tabela: string) {
  let op = 'select', dados: any, id: any;
  const q: any = {
   select() { return q; }, eq(_: string, valor: string) { id = valor; return q; },
   single() { return Promise.resolve(resposta()); },
   insert(valor: any) { op = 'insert'; dados = valor; return q; },
   delete() { op = 'delete'; return q; },
   then(ok: any, erro: any) { return Promise.resolve(resposta()).then(ok, erro); },
  };
  function resposta() {
   chamadas.push({ tabela, op, dados, id });
   if (tabela === 'tarefas') return { data: op === 'insert' ? { id: 'nova' } : op === 'delete' ? [{ id: 'nova' }] : { ...pai }, error: null };
   if (op === 'select') return { data: id === 'serie' ? [{ usuario_id: tabela === 'tarefa_responsaveis' ? 'responsavel' : 'envolvido' }] : [], error: falharLeitura && id === 'serie' ? new Error('Leitura recusada') : null };
   return { data: null, error: falharPessoas ? new Error('Inclusão recusada') : null };
  }
  return q;
 }};
 return { client, chamadas };
}
test('copia responsáveis e envolvidos antes de ocultar só a ocorrência original', async () => {
 const { client, chamadas } = clienteSimulado();
 const id = await executarReagendamentoOcorrencia(client, params, async () => { chamadas.push({ op: 'ocultar' }); });
 assert.equal(id, 'nova');
 assert.deepEqual(chamadas.filter(c => c.op === 'insert' && c.tabela !== 'tarefas').map(c => c.dados), [[{ tarefa_id: 'nova', usuario_id: 'responsavel' }], [{ tarefa_id: 'nova', usuario_id: 'envolvido' }]]);
 assert.equal(chamadas.at(-1).op, 'ocultar');
 assert.equal(chamadas.some(c => c.op === 'update'), false);
});
test('falha ao copiar pessoas remove a cópia incompleta e não oculta a original', async () => {
 const { client, chamadas } = clienteSimulado(true);
 let ocultou = false;
 await assert.rejects(executarReagendamentoOcorrencia(client, params, async () => { ocultou = true; }), /Inclusão recusada/);
 assert.equal(ocultou, false);
 assert.equal(chamadas.at(-1).op, 'delete');
 assert.equal(chamadas.at(-1).id, 'nova');
});
test('erro ao ler pessoas impede a criação, sem esconder a ocorrência', async () => {
 const { client, chamadas } = clienteSimulado(false, true);
 await assert.rejects(executarReagendamentoOcorrencia(client, params, async () => {}), /Leitura recusada/);
 assert.equal(chamadas.some(c => c.op === 'insert'), false);
});
test('falha ao gravar o reagendamento remove a cópia para não duplicar na próxima tentativa', async () => {
 const { client, chamadas } = clienteSimulado();
 await assert.rejects(executarReagendamentoOcorrencia(client, params, async () => { throw new Error('Ocorrência recusada'); }), /Ocorrência recusada/);
 assert.equal(chamadas.at(-1).op, 'delete');
});
