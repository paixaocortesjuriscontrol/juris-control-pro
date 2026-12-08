import { test } from "node:test";
import assert from "node:assert/strict";
import { separarLinks } from "./separarLinks";

test("separa link do texto e tira pontuação final", () => {
  assert.deepEqual(separarLinks("Veja: https://pje.tst.jus.br/x?instancia=3."), [
    { texto: "Veja: " },
    { texto: "https://pje.tst.jus.br/x?instancia=3", url: "https://pje.tst.jus.br/x?instancia=3" },
    { texto: "." },
  ]);
  assert.deepEqual(separarLinks("sem link"), [{ texto: "sem link" }]);
});
