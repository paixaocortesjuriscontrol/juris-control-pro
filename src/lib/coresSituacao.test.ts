import { test } from "node:test";
import { strict as assert } from "node:assert";
import { corSituacao } from "./coresSituacao";

test("usa as cores padrão", () => {
  assert.equal(corSituacao("pendente"), "laranja");
  assert.equal(corSituacao("em_execucao"), "azul");
  assert.equal(corSituacao("cumprido"), "verde");
  assert.equal(corSituacao("cumprida"), "verde");
});
test("aplica a cor escolhida pela coordenação", () => {
  assert.equal(corSituacao("pendente", { pendente: "vermelho" }), "vermelho");
  assert.equal(corSituacao("cumprida", { cumprido: "azul" }), "azul");
});
test("ignora cor fora da paleta", () => {
  assert.equal(corSituacao("pendente", { pendente: "#fff" }), "laranja");
});
