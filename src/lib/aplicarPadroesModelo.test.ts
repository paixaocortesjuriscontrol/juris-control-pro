import { test } from "node:test";
import assert from "node:assert/strict";
import { resolverPrazoModelo } from "./aplicarPadroesModelo";

test("prazo do modelo não pula o recesso automaticamente", () => {
  const modelo = { padroes: { prazo_dias: 14, prazo_unidade: "uteis" } } as any;
  assert.equal(resolverPrazoModelo(modelo, "2026-12-01"), "2026-12-21");
});
