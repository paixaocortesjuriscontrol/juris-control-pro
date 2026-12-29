import { test } from "node:test";
import assert from "node:assert/strict";
import { eventoPaiDaParcela, isParcelamentoAgenda, semPaisDeParcelas } from "./parcelasAgenda";
import { itemCasaTiposExportacao } from "./prazoDefesa";
const itens = [
  { id: "pai", tipo: "parcelamento", data_inicio: "2027-01-04" },
  { id: "parcela-1", tipo: "prazo_parcela", grupo_parcelas: "pai", data_inicio: "2027-01-04" },
  { id: "parcela-2", tipo: "prazo_parcela", grupo_parcelas: "pai", data_inicio: "2027-01-29" },
  { id: "outro", tipo: "parcelamento", data_inicio: "2027-01-29" },
];
test("Parcelamentos inclui parcelas individuais, não tarefas nem prazos comuns", () => {
  assert.equal(isParcelamentoAgenda({ tipo: "prazo_parcela" }), true);
  assert.equal(isParcelamentoAgenda({ tipo: "parcelamento" }), true);
  assert.equal(isParcelamentoAgenda({ tipo: "tarefa" }), false);
  assert.equal(isParcelamentoAgenda({ tipo: "prazo" }), false);
});
test("duas parcelas preservam vencimentos e substituem só o seu cadastro principal", () => {
  const lista = semPaisDeParcelas(itens);
  assert.deepEqual(lista.map(i => [i.id, i.data_inicio]), [["parcela-1", "2027-01-04"], ["parcela-2", "2027-01-29"], ["outro", "2027-01-29"]]);
  assert.equal(itens.length, 4);
});
test("cadastro sem parcelas carregadas continua visível e parcela sem pai carregado permanece", () => {
  assert.deepEqual(semPaisDeParcelas([itens[0]]), [itens[0]]);
  assert.deepEqual(semPaisDeParcelas([itens[2]]), [itens[2]]);
});
test("exportação das parcelas aceita Parcelamentos, Prazos e ambos sem duplicar", () => {
  for (const tipos of [["parcelamento"], ["prazo"], ["prazo", "parcelamento"]]) {
    assert.equal(itemCasaTiposExportacao(itens[1], "parcelamento", tipos), true);
  }
  assert.equal(itemCasaTiposExportacao(itens[1], "parcelamento", ["tarefa"]), false);
});

test("Três parcelas e o cadastro principal vindos de leituras diferentes viram três linhas", () => {
  const leituraDoMes = [
    { id: "parcela-a", tipo: "prazo_parcela", grupo_parcelas: "cpc" },
    { id: "parcela-b", tipo: "prazo_parcela", grupo_parcelas: "cpc" },
    { id: "parcela-c", tipo: "prazo_parcela", grupo_parcelas: "cpc" },
  ];
  const outraLeitura = [{ id: "cpc", tipo: "parcelamento" }];
  const lista = semPaisDeParcelas([...outraLeitura, ...leituraDoMes]);
  assert.deepEqual(lista.map(i => i.id), ["parcela-a", "parcela-b", "parcela-c"]);
});

test("Parcela usa as pessoas do cadastro principal; os demais itens usam as próprias", () => {
  assert.equal(eventoPaiDaParcela({ id: "parcela-a", tipo: "prazo_parcela", grupo_parcelas: "cpc" }), "cpc");
  assert.equal(eventoPaiDaParcela({ id: "parcela-a", grupo_parcelas: "cpc" }), "cpc");
  assert.equal(eventoPaiDaParcela({ id: "cpc", tipo: "parcelamento" }), null);
  assert.equal(eventoPaiDaParcela({ id: "t1", tipo: "tarefa", grupo_parcelas: null }), null);
  assert.equal(eventoPaiDaParcela({ id: "parcela-a", tipo: "prazo_parcela" }), null);
});
