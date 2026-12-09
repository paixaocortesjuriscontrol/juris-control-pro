import { test } from "node:test";
import assert from "node:assert/strict";
const expect = (v: any) => ({ toEqual: (x: any) => assert.deepEqual(v, x), toBe: (x: any) => assert.equal(v, x), toBeUndefined: () => assert.equal(v, undefined) });
import { lerPlanilhaRetificacao } from "./retificarDistribuicaoTst";

const cab = ["Processo", "DOSSIÊ", "ADVOGADO INTERNO", "Publicação no DJEN", "Centralizador", "Pedidos"];

test("linha com #N/A e 'BANCO NÃO É PARTE' não altera nada", () => {
  expect(lerPlanilhaRetificacao([cab, ["1001625-29.2024.5.02.0067", "BANCO NÃO É PARTE", "#N/A", "01/10/2026", "#N/A", "#N/A"]])).toEqual([]);
});

test("lê dossiê, advogado, centralizador e pedidos sem repetir", () => {
  const [l] = lerPlanilhaRetificacao([cab, ["0001443-47.2025.5.19.0004", "07.02.033.0004620780/25", "BIANCA", "05/10/2026", "Centralizador X", "Custas | Honorários | custas"]]);
  expect(l.dossie).toBe("07.02.033.0004620780/25");
  expect(l.advogado).toBe("BIANCA");
  expect(l.centralizador).toBe("Centralizador X");
  expect(l.pedidos).toEqual(["Custas", "Honorários"]);
  expect(l.equipe).toBeUndefined();
});

test("coluna Equipe é lida quando existir", () => {
  const [l] = lerPlanilhaRetificacao([["Processo", "Equipe"], ["0001443-47.2025.5.19.0004", "Núcleo Execução"]]);
  expect(l.equipe).toBe("Núcleo Execução");
});
