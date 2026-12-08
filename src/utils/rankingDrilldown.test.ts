import { test } from "node:test";
import assert from "node:assert/strict";
import { passaMetricaRanking } from "./rankingDrilldown";

// Regra pedida: o mesmo tratamento de atrasos da visão Equipe vale no ranking.
// Itens já tratados (revisão, protocolado, baixado, concluído) ou cancelados
// nunca contam como "prazo perdido"; itens realmente em aberto continuam contando.
const INICIO = "2026-01-01";
const FIM = "2026-01-31";
const HOJE = "2026-01-20";
const VENCIDO = "2026-01-05";

const item = (status: string, extra: Record<string, unknown> = {}) => ({
  status,
  data_fatal: VENCIDO,
  origem: "manual",
  ...extra,
});

const perdido = (it: any) => passaMetricaRanking(it, "perdidos", INICIO, FIM, HOJE);

for (const status of [
  "revisao",
  "minutado_revisao",
  "em_revisao",
  "protocolado",
  "baixado",
  "cumprido",
  "tratado",
  "concluido_sem_sucesso",
  "cancelado",
  "cancelado_oculto",
]) {
  test(`${status} vencido não é prazo perdido`, () => assert.equal(perdido(item(status)), false));
}

test("item em aberto com data de cumprimento registrada não é prazo perdido", () => {
  assert.equal(perdido(item("pendente", { data_cumprimento: "2026-01-06T10:00:00-03:00" })), false);
});

for (const status of ["pendente", "em_execucao", "reagendado", "a_confirmar"]) {
  test(`${status} vencido é prazo perdido`, () => assert.equal(perdido(item(status)), true));
}

test("enviado para revisão não conta como concluído", () => {
  assert.equal(passaMetricaRanking(item("revisao"), "concluidos", INICIO, FIM, HOJE), false);
});
