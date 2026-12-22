import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adicionarExecucaoUnica, erroVinculoAudienciaWorkflow, idsParaSincronizar, situacaoExecucao } from './audienciaWorkflows.ts';
const a = { coordenacao_id: 'c1' };
const e = { id: 'e1', coordenacao_id: 'c1', status: 'em_andamento' };
test('vários workflows na mesma audiência, sem repetir o mesmo', () => {
  const dois = adicionarExecucaoUnica([e], { ...e, id: 'e2' });
  assert.equal(dois.length, 2); assert.equal(adicionarExecucaoUnica(dois, e).length, 2);
});
test('workflow em andamento da mesma coordenação é permitido', () => assert.equal(erroVinculoAudienciaWorkflow(a, e), null));
test('workflow de outra coordenação sem acesso é recusado', () => assert.match(erroVinculoAudienciaWorkflow(a, { ...e, coordenacao_id: 'c2' })!, /coordenação/));
test('workflow de outra coordenação acessível é permitido', () => {
  assert.equal(erroVinculoAudienciaWorkflow(a, { ...e, coordenacao_id: 'c2' }, ['c2']), null);
  assert.equal(erroVinculoAudienciaWorkflow(a, { ...e, coordenacao_id: 'c2' }, 'todas'), null);
});
test('workflow concluído ou cancelado não entra pela busca', () => {
  assert.match(erroVinculoAudienciaWorkflow(a, { ...e, status: 'concluido' })!, /em andamento/);
  assert.match(erroVinculoAudienciaWorkflow(a, { ...e, status: 'cancelado' })!, /em andamento/);
});
test('audiência sem coordenação não vincula', () => assert.match(erroVinculoAudienciaWorkflow({ coordenacao_id: null }, e)!, /coordenação/));
test('salvar junta mantidos e iniciados sem duplicar', () => assert.deepEqual(idsParaSincronizar([{ id: 'e1' }, { id: 'e2' }], ['e2', 'e3']), ['e1', 'e2', 'e3']));
test('situação da execução em português', () => { assert.equal(situacaoExecucao('em_andamento'), 'Em andamento'); assert.equal(situacaoExecucao(null), '—'); });
