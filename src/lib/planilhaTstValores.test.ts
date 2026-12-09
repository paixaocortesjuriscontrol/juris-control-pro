import { test } from "node:test";
import assert from "node:assert/strict";
const expect = (v: any) => ({ toBe: (x: any) => assert.equal(v, x), toEqual: (x: any) => assert.deepEqual(v, x) });
import { ehMarcadorNaoDefinido, ehValorNuloPlanilha, valorAproveitavel } from "./planilhaTstValores";

test('"N/D" é marcador de não definido', () => {
  expect(ehMarcadorNaoDefinido("N/D")).toBe(true);
  expect(ehMarcadorNaoDefinido("n/d")).toBe(true);
  expect(ehMarcadorNaoDefinido(" N. D. ")).toBe(true);
  expect(ehMarcadorNaoDefinido("ND")).toBe(true);
  expect(ehMarcadorNaoDefinido("Não Definido")).toBe(true);
});

test("valores reais não são marcadores", () => {
  expect(ehMarcadorNaoDefinido("07.02.033.0004620780/25")).toBe(false);
  expect(ehMarcadorNaoDefinido("BIANCA")).toBe(false);
  expect(ehMarcadorNaoDefinido("NÚCLEO")).toBe(false);
  expect(ehMarcadorNaoDefinido("0001443-47.2025.5.19.0004")).toBe(false);
});

test('"N/D" e "BANCO NÃO É PARTE" nunca são gravados', () => {
  expect(ehValorNuloPlanilha("N/D")).toBe(true);
  expect(ehValorNuloPlanilha("BANCO NÃO É PARTE")).toBe(true);
  expect(ehValorNuloPlanilha("#N/A")).toBe(true);
  expect(ehValorNuloPlanilha("")).toBe(true);
  expect(ehValorNuloPlanilha("Centralizador X")).toBe(false);
  expect(valorAproveitavel("N/D")).toBe(null);
  expect(valorAproveitavel("  BIANCA  ")).toBe("BIANCA");
});
