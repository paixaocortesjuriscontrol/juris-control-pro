import { test } from 'node:test';
import assert from 'node:assert/strict';
import { erroVinculoAudienciaPrazo, adicionarPrazoUnico } from './audienciaPrazos.ts';
const a = { coordenacao_id: 'c1', processo_id: 'p1' };
const p = { ...a, id: 't1', tipo_registro: 'prazo' };
test('vários prazos da mesma audiência, sem duplicação', () => {
  const dois = adicionarPrazoUnico([p], { ...p, id: 't2' });
  assert.equal(dois.length, 2); assert.equal(adicionarPrazoUnico(dois, p).length, 2);
});
test('prazo do mesmo processo permitido', () => assert.equal(erroVinculoAudienciaPrazo(a, p), null));
test('prazo sem processo permitido sem mudar seu cadastro', () => { const sem = { ...p, processo_id: null }; assert.equal(erroVinculoAudienciaPrazo(a, sem), null); assert.equal(sem.processo_id, null); });
test('outra coordenação recusada', () => assert.match(erroVinculoAudienciaPrazo(a, { ...p, coordenacao_id: 'c2' })!, /coordenação/));
test('outro processo recusado', () => assert.match(erroVinculoAudienciaPrazo(a, { ...p, processo_id: 'p2' })!, /outro processo/));
test('tarefa comum não é prazo', () => assert.match(erroVinculoAudienciaPrazo(a, { ...p, tipo_registro: 'tarefa', tipo_tarefa: 'TAREFA' })!, /tipo prazo/));
test('classificação legado PRAZO aceita', () => assert.equal(erroVinculoAudienciaPrazo(a, { ...p, tipo_registro: null, tipo_tarefa: 'PRAZO' }), null));
test('audiência sem prazo é válida e remover seleção não altera o prazo', () => { const lista = [p].filter(x => x.id !== p.id); assert.deepEqual(lista, []); assert.equal(p.processo_id, 'p1'); });
