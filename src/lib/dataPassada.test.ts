import { test } from "node:test";
import { strict as assert } from "node:assert";
import { ehDataPassada, itensComDataPassada, avisoDataPassada, avisoSeDataPassada } from "./dataPassada";
test("bloqueia dia anterior", () => assert.equal(ehDataPassada("2026-11-15", "2026-11-16"), true));
test("permite hoje", () => assert.equal(ehDataPassada("2026-11-16T10:00", "2026-11-16"), false));
test("permite futuro", () => assert.equal(ehDataPassada("2026-11-17", "2026-11-16"), false));
test("importação separa só os itens com data anterior a hoje", () => {
  const itens = [
    { t: "ontem", d: "2026-11-15" },
    { t: "hoje", d: "2026-11-16" },
    { t: "amanhã", d: "2026-11-17" },
    { t: "sem data", d: null },
  ];
  assert.deepEqual(itensComDataPassada(itens, (i) => i.d, "2026-11-16").map((i) => i.t), ["ontem"]);
});
test("aviso do fim da importação só aparece quando há atrasados", () => {
  assert.equal(avisoDataPassada(0), "");
  assert.match(avisoDataPassada(1), /^1 item importado ficou com data anterior a hoje/);
  assert.match(avisoDataPassada(7), /^7 itens importados ficaram com data anterior a hoje/);
});
test("data anterior a hoje gera aviso, sem bloquear", () => {
  assert.match(avisoSeDataPassada(["2026-11-21", null], "2026-11-23"), /21\/11\/2026/);
});
test("data de hoje não gera aviso", () => assert.equal(avisoSeDataPassada(["2026-11-23"], "2026-11-23"), ""));
import { textoDatasGravadas } from "./dataPassada";
test("aviso de sucesso mostra a data limite e a fatal gravadas", () => {
  assert.equal(textoDatasGravadas("limite", "2026-12-24", "2026-12-24"), "Salvo: limite 24/12/2026, fatal 24/12/2026");
  assert.equal(textoDatasGravadas("prevista", "2026-12-24", null), "Salvo: prevista 24/12/2026");
});
