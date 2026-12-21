import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dividirEmLotes, iaValeNoProcesso, opcaoProcessoTravada, resumoAgregaInformacao, rotuloCategoria,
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

test("ficha não mostra a paráfrase da certidão real como um segundo texto", () => {
  assert.equal(resumoAgregaInformacao(
    "CERTIDÃO AUTOMÁTICA DE CIÊNCIA POR DOMICÍLIO ELETRÔNICO",
    "Certidão automática de ciência por domicílio eletrônico registrada no processo.",
  ), false);
});

test("ficha não mostra a paráfrase do alvará real como um segundo texto", () => {
  assert.equal(resumoAgregaInformacao(
    "ALVARÁ ASSINADO PELO JUIZ",
    "O alvará foi assinado pelo juiz.",
  ), false);
});

test("ficha mantém resumo que sintetiza movimentação longa", () => {
  const original = "Diante dos fundamentos expostos, defiro o pedido de tutela de urgência formulado pela parte autora para determinar que a parte ré se abstenha de praticar os atos descritos nos autos, sob pena de multa diária no valor de R$ 1.000,00, sem prejuízo de posterior reavaliação da medida no julgamento do mérito.";
  const resumo = "Tutela de urgência deferida contra a parte ré, com multa diária de R$ 1.000,00 em caso de descumprimento.";
  assert.equal(resumoAgregaInformacao(original, resumo), true);
});
