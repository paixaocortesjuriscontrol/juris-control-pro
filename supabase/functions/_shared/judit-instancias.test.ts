import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  corpoRequisicaoJudit,
  relacionadosSuperiores,
  resumirInstancias,
  selecionarInstancia,
} from "./judit-instancias.ts";

const tj = { code: "0067101-15.2024.8.19.0000", tribunal_acronym: "TJRJ", instance: 2, steps: Array(40).fill({ step_date: "2026-08-07T00:00:00Z" }) };
const stj = { code: "0067101-15.2024.8.19.0000", tribunal_acronym: "STJ", instance: 3, steps: [{ step_date: "2026-12-01T00:00:00Z" }] };

Deno.test("busca comum não pede tribunais superiores", () => {
  const corpo: any = corpoRequisicaoJudit("x", 0, false, false);
  assertEquals(corpo.search.search_params, undefined);
});

Deno.test("busca superior envia o parâmetro da Judit", () => {
  const corpo: any = corpoRequisicaoJudit("x", 0, false, true);
  assertEquals(corpo.search.search_params, { should_search_superior_instances: true });
});

Deno.test("só TJ: capa continua no TJ", () => {
  assertEquals(selecionarInstancia([tj], true).tribunal_acronym, "TJRJ");
});

Deno.test("TJ + STJ: busca superior leva o STJ para a capa, mesmo com menos andamentos", () => {
  assertEquals(selecionarInstancia([tj, stj], true).tribunal_acronym, "STJ");
});

Deno.test("TJ + STJ sem busca superior: mantém a instância com mais andamentos", () => {
  assertEquals(selecionarInstancia([tj, stj], false).tribunal_acronym, "TJRJ");
});

Deno.test("apenas número relacionado no tribunal superior é devolvido como referência", () => {
  const comRel = { ...tj, related_lawsuits: [
    { code: "0001234-56.2026.3.00.0000", instance: 3, tags: {} },
    { code: "0009999-99.2020.8.19.0001", instance: 1, tags: {} },
    { code: "0067101-15.2024.8.19.0000", instance: 3, tags: {} },
  ] };
  assertEquals(relacionadosSuperiores([comRel], "0067101-15.2024.8.19.0000"), [
    { numero: "0001234-56.2026.3.00.0000", instancia: 3, tribunal: null },
  ]);
});

Deno.test("resumo lista cada instância, a mais alta primeiro", () => {
  const r = resumirInstancias([tj, stj]);
  assertEquals(r.map((i) => i.tribunal), ["STJ", "TJRJ"]);
  assertEquals(r[0].superior, true);
  assertEquals(r[1].andamentos, 40);
});
