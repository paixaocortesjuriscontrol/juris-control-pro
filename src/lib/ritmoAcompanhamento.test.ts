import { test } from "node:test";
import assert from "node:assert/strict";
import { acompanhamentoEspacado } from "./ritmoAcompanhamento";

// 16/12/2026 é quarta-feira (horário de Brasília).
const agora = new Date("2026-12-16T11:00:00-03:00");
const antigo = "2026-10-01T09:00:00-03:00";

test("movimentou há 5 dias úteis: ainda diário; há 6: espaçado", () => {
  assert.equal(acompanhamentoEspacado("2026-12-09T09:00:00-03:00", antigo, agora), false);
  assert.equal(acompanhamentoEspacado("2026-12-08T09:00:00-03:00", antigo, agora), true);
});

test("recém-marcado sem movimentação segue diário; sem datas é espaçado", () => {
  assert.equal(acompanhamentoEspacado(null, "2026-12-14T09:00:00-03:00", agora), false);
  assert.equal(acompanhamentoEspacado(null, null, agora), true);
});
