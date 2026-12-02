import { test } from "node:test";
import { strict as assert } from "node:assert";
import { datasPeriodoFeriados, agruparPeriodosFeriados } from "./periodoFeriados.ts";

test("recesso de 21/12/2026 a 19/01/2027 inclui todos os 30 dias, inclusive as pontas", () => {
  const datas = datasPeriodoFeriados("2026-12-21", "2027-01-19");
  assert.equal(datas.length, 30);
  assert.equal(datas[0], "2026-12-21");
  assert.equal(datas.at(-1), "2027-01-19");
  assert.ok(datas.includes("2026-12-22"));
  assert.ok(datas.includes("2027-01-18"));
  assert.ok(!datas.includes("2027-01-20"));
});

test("dia único continua sendo um único feriado", () => {
  assert.deepEqual(datasPeriodoFeriados("2026-12-21", "2026-12-21"), ["2026-12-21"]);
});

test("período invertido é recusado", () => {
  assert.throws(() => datasPeriodoFeriados("2027-01-19", "2026-12-21"), /data final/);
});

test("datas impossíveis são recusadas", () => {
  assert.throws(() => datasPeriodoFeriados("2026-02-30", "2026-03-01"), /datas válidas/);
});

test("dois feriados nas pontas não são apresentados como período completo", () => {
  const grupos = agruparPeriodosFeriados([
    { id: "1", data: "2026-12-21", nome: "RECESSO FORENSE" },
    { id: "2", data: "2027-01-19", nome: "RECESSO FORENSE" },
  ]);
  assert.equal(grupos.length, 2);
});

test("intervalo completo é agrupado sem perder os IDs dos dias", () => {
  const grupos = agruparPeriodosFeriados(datasPeriodoFeriados("2026-12-21", "2027-01-19")
    .map((data, i) => ({ id: String(i), data, nome: "RECESSO FORENSE" })));
  assert.equal(grupos.length, 1);
  assert.equal(grupos[0].ids.length, 30);
  assert.equal(grupos[0].fim, "2027-01-19");
});