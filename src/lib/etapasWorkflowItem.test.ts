import { test } from "node:test";
import assert from "node:assert/strict";
import { comporEtapasWorkflow, situacaoEtapaWorkflow } from "./etapasWorkflowItem";

test("mantém todas as etapas cumpridas, atuais e ainda não iniciadas", () => {
  const etapas = comporEtapasWorkflow([
    { id: "3", titulo: "Protocolar", ordem: 3 },
    { id: "1", titulo: "Preparar", ordem: 1 },
    { id: "2", titulo: "Revisar", ordem: 2 },
  ], [
    { id: "e1", etapa_id: "1", item_id: "t1", status: "concluida", sucesso: true, ordem: 1 },
    { id: "e2", etapa_id: "2", item_id: "t2", status: "materializada", ordem: 2 },
  ]);
  assert.deepEqual(etapas.map((e) => e.titulo), ["Preparar", "Revisar", "Protocolar"]);
  assert.deepEqual(etapas.map((e) => situacaoEtapaWorkflow(e.exec)), ["Cumprida", "Em andamento", "Não iniciada"]);
});

test("preserva etapas executadas removidas do modelo e não esconde canceladas", () => {
  const etapas = comporEtapasWorkflow([], [
    { id: "e1", etapa_id: null, item_id: "t1", status: "concluida", sucesso: true, ordem: 1 },
    { id: "e2", etapa_id: "2", item_id: null, status: "cancelada", ordem: 2 },
  ]);
  assert.equal(etapas.length, 2);
  assert.deepEqual(etapas.map((e) => situacaoEtapaWorkflow(e.exec)), ["Cumprida", "Cancelada"]);
});