import { test } from "node:test";
import assert from "node:assert/strict";
import { classificarStatus } from "./statusItemEquipe";
const passado = "2026-01-02";
for (const status of ["revisao", "minutado_revisao", "protocolado", "baixado"]) {
  test(`${status} vencido não é atrasado`, () => assert.notEqual(classificarStatus({ status, data_fatal: passado }), "atrasada"));
}
test("pendente vencido é atrasado", () => assert.equal(classificarStatus({ status: "pendente", data_fatal: passado }), "atrasada"));
