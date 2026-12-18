import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dividirEmLotes, iaValeNoProcesso, opcaoProcessoTravada, rotuloCategoria,
} from "./resumoIaAcompanhamento";

test("coordenação em 'todos' liga a IA em qualquer processo; em 'por_processo' só no escolhido", () => {
  assert.equal(iaValeNoProcesso("todos", false), true);
  assert.equal(iaValeNoProcesso("por_processo", true), true);
  assert.equal(iaValeNoProcesso("por_processo", false), false);
  assert.equal(iaValeNoProcesso(null, undefined), false);
});

test("opção do processo só fica travada quando a coordenação liga para todos", () => {
  assert.equal(opcaoProcessoTravada("todos"), true);
  assert.equal(opcaoProcessoTravada("por_processo"), false);
  assert.equal(opcaoProcessoTravada(undefined), false);
});

test("lotes do saneamento têm no máximo 4 processos", () => {
  assert.deepEqual(dividirEmLotes([1, 2, 3, 4, 5, 6, 7, 8, 9]).map((l) => l.length), [4, 4, 1]);
  assert.deepEqual(dividirEmLotes([]), []);
});

test("rótulo da categoria", () => {
  assert.equal(rotuloCategoria("transito_em_julgado"), "Trânsito em julgado");
  assert.equal(rotuloCategoria("qualquer"), null);
  assert.equal(rotuloCategoria(null), null);
});
