import { test } from "node:test";
import assert from "node:assert/strict";
import { itemCasaNumeroBusca } from "./numerosBuscaItem.ts";
test("acha número digitado nas observações sem processo ligado", () => {
  assert.equal(itemCasaNumeroBusca({ observacoes: "TST - 1001513-71.2024.5.02.0710" }, "10015137120245020710"), true);
});
test("não acha número diferente", () => {
  assert.equal(itemCasaNumeroBusca({ observacoes: "1000786-15.2024.5.02.0710" }, "10015137120245020710"), false);
});

import { padroesNumeroNoTexto } from "./numerosBuscaItem.ts";
test("número completo vira dígitos e formato CNJ para achar atividade sem processo pelo título", () => {
  assert.deepEqual(padroesNumeroNoTexto("0011783-34.2026.5.03.0142"), ["00117833420265030142", "0011783-34.2026.5.03.0142"]);
  assert.equal(
    itemCasaNumeroBusca({ titulo: "JUNTADA: CARTA DE PREPOSIÇÃO E SUSBTABELECIMENTO - 0011783-34.2026.5.03.0142", processo_id: null }, "00117833420265030142"),
    true,
  );
});
test("número curto não dispara a busca no texto", () => {
  assert.deepEqual(padroesNumeroNoTexto("0011783"), []);
});
