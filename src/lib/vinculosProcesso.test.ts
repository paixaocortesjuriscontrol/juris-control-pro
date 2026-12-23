import { test } from "node:test";
import assert from "node:assert/strict";
import { resultadoBuscaVinculo } from "./vinculosProcesso";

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
