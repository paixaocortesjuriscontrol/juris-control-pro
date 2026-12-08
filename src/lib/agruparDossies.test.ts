import { test } from "node:test";
import assert from "node:assert/strict";
import { agruparDossies } from "./agruparDossies";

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
