import { test } from "node:test";
import assert from "node:assert/strict";
import { itemCasaNumeroBusca } from "./numerosBuscaItem.ts";
test("acha número digitado nas observações sem processo ligado", () => {
  assert.equal(itemCasaNumeroBusca({ observacoes: "TST - 1001513-71.2024.5.02.0710" }, "10015137120245020710"), true);
});
test("não acha número diferente", () => {
  assert.equal(itemCasaNumeroBusca({ observacoes: "1000786-15.2024.5.02.0710" }, "10015137120245020710"), false);
});
