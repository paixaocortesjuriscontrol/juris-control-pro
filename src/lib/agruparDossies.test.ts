import { test } from "node:test";
import assert from "node:assert/strict";
import { agruparDossies, dossieDeProcesso } from "./agruparDossies";

test("agrupa dossiês por dígitos, sem repetir e ignorando vazios", () => {
  const m = agruparDossies([
    { processo: "0011536-25.2023.5.18.0018", dossie: "123" },
    { processo: "00115362520235180018", dossie: "123" },
    { processo: "00115362520235180018", dossie: "456" },
    { processo: "1", dossie: "" },
  ]);
  assert.deepEqual(m.get("00115362520235180018"), ["123", "456"]);
  assert.equal(m.size, 1);
});

test("dossieDeProcesso aceita número com ou sem máscara e separa vários dossiês", () => {
  const m = agruparDossies([
    { processo: "00115362520235180018", dossie: "123" },
    { processo: "00115362520235180018", dossie: "456" },
  ]);
  assert.equal(dossieDeProcesso(m, "0011536-25.2023.5.18.0018"), "123 / 456");
  assert.equal(dossieDeProcesso(m, "00115362520235180018"), "123 / 456");
});

test("dossieDeProcesso devolve null sem mapa, sem processo ou sem dossiê", () => {
  const m = agruparDossies([{ processo: "00115362520235180018", dossie: "123" }]);
  assert.equal(dossieDeProcesso(undefined, "0011536-25.2023.5.18.0018"), null);
  assert.equal(dossieDeProcesso(m, null), null);
  assert.equal(dossieDeProcesso(m, "0000000-00.0000.0.00.0000"), null);
});
