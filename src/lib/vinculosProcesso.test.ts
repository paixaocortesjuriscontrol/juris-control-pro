import { test } from "node:test";
import assert from "node:assert/strict";
import { resultadoBuscaVinculo, vinculoValido } from "./vinculosProcesso";

test("não oferece o próprio processo aberto e explica o motivo", () => {
  const r = resultadoBuscaVinculo([{ id: "a" }], "a");
  assert.deepEqual(r.candidatos, []);
  assert.match(r.aviso ?? "", /próprio processo/);
  assert.equal(r.podeCriar, false);
});

test("oferece os outros processos sem aviso", () => {
  const r = resultadoBuscaVinculo([{ id: "a" }, { id: "b" }], "a");
  assert.deepEqual(r.candidatos, [{ id: "b" }]);
  assert.equal(r.aviso, null);
});

test("sem resultado, avisa e permite criar o processo vinculado", () => {
  const r = resultadoBuscaVinculo([], "a");
  assert.match(r.aviso ?? "", /Nenhum processo/);
  assert.equal(r.podeCriar, true);
});

test("outro processo encerrado continua disponível para vínculo Apenso", () => {
  const outro = { id: "379fcb83-ae4e-4450-8652-269f6ff4d4e7", numero: "0001823-46.2026.5.10.0017", status: "encerrado" };
  const r = resultadoBuscaVinculo([outro], "af84aba7-be3e-4e29-924a-517552ead5b4");
  assert.deepEqual(r.candidatos, [outro]);
  assert.equal(r.aviso, null);
  assert.equal(vinculoValido("Apenso", "Processo arquivado"), true);
});
