import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { serializarAgenda, desserializarAgenda, VALIDADE_CACHE_AGENDA_MS } from "./agendaCachePersistido";

describe("cache da agenda do Painel", () => {
  it("preserva itens e o indicador de próxima página", () => {
    const p1 = Object.assign([{ id: "a" }], { __temMais: true });
    const p2 = Object.assign([{ id: "b", eh_defesa: true }], { __temMais: false });
    const r = desserializarAgenda(JSON.parse(JSON.stringify(serializarAgenda([p1, p2], [0, 1], 1000))), 2000)!;
    assert.deepEqual(r.pages.map((p) => p.__temMais), [true, false]);
    assert.deepEqual(r.pages[1][0], { id: "b", eh_defesa: true });
  });
  it("descarta após 24 horas", () => {
    const reg = serializarAgenda([], [], 0);
    assert.equal(desserializarAgenda(reg, VALIDADE_CACHE_AGENDA_MS + 1), null);
  });
  it("descarta versão diferente", () => {
    const reg = { ...serializarAgenda([], [], 0), v: 999 };
    assert.equal(desserializarAgenda(reg, 1), null);
  });
});
