import { test } from "node:test";
import { strict as assert } from "node:assert";
import { dataSegura, anoDataPermitido } from "./dataSegura";
test("rejeita ano de 5 dígitos", () => { assert.equal(dataSegura("22027-02-22T11:00:00+00:00"), null); });
test("aceita data normal", () => { assert.equal(dataSegura("2027-02-22T11:00:00Z")?.toISOString(), "2027-02-22T11:00:00.000Z"); });
test("ano permitido só 2000–2100", () => {
  assert.equal(anoDataPermitido("2027-02-22"), true);
  assert.equal(anoDataPermitido("0026-11-05"), false);
});
