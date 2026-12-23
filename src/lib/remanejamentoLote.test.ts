import test from "node:test";
import assert from "node:assert/strict";
import { agruparDePara, planoDesfazerLote } from "./remanejamentoLote";

const m = (key: string, de: string | null, para: string, alteradoHoje = false) =>
  ({ key, titulo: key, processo: null, de, para, alteradoHoje });

test("conferência agrupa por data de origem e destino", () => {
  const g = agruparDePara([m("a", "2026-12-24", "2026-12-28"), m("b", "2026-12-23", "2026-12-28"), m("c", "2026-12-24", "2026-12-28", true)]);
  assert.deepEqual(g.map((x) => [x.de, x.para, x.itens.length, x.alteradosHoje]), [
    ["2026-12-23", "2026-12-28", 1, 0],
    ["2026-12-24", "2026-12-28", 2, 1],
  ]);
});

test("item que já está na data de destino não entra na conferência", () => {
  assert.deepEqual(agruparDePara([m("a", "2026-12-28", "2026-12-28")]), []);
});

test("desfazer devolve só o que continua com a data gravada pelo lote", () => {
  const lote = [
    { id: "1", tabela: "tarefas", titulo: "A", anteriores: { data_vencimento: "2026-12-24" }, gravadas: { data_vencimento: "2026-12-28" } },
    { id: "2", tabela: "tarefas", titulo: "B", anteriores: { data_vencimento: "2026-12-24" }, gravadas: { data_vencimento: "2026-12-28" } },
    { id: "3", tabela: "tarefas", titulo: "C", anteriores: { data_vencimento: "2026-12-24" }, gravadas: { data_vencimento: "2026-12-28" } },
  ];
  const r = planoDesfazerLote(lote, {
    "1": { data_vencimento: "2026-12-28" },
    "2": { data_vencimento: "2026-12-30" }, // alterado depois
  });
  assert.deepEqual(r.desfazer.map((e) => e.id), ["1"]);
  assert.deepEqual(r.ignorados.map((e) => e.id), ["2", "3"]);
});

test("desfazer compara horários de eventos pelo instante, não pelo texto", () => {
  const lote = [{ id: "1", tabela: "eventos_agenda", titulo: "E", anteriores: { data_inicio: "2026-12-24T12:00:00.000Z" }, gravadas: { data_inicio: "2026-12-28T12:00:00.000Z" } }];
  const r = planoDesfazerLote(lote, { "1": { data_inicio: "2026-12-28T12:00:00+00:00" } });
  assert.equal(r.desfazer.length, 1);
});
