import { test as it } from "node:test";
import { strict as assert } from "node:assert";
import { agruparAtividadesDaAgenda, filtrarPorAtividades, dataDoItemNaAgenda, itemCaiNoDia } from "./atividadesDaAgenda";
import { modeloAtualDoRegistro, montarCatalogoModelos } from "./modeloTarefa";

const itens = [
  { id: "1", origem: "tarefa", tipo: "tarefa", titulo: "x", data_vencimento: "2026-11-13" },
  { id: "2", origem: "tarefa", tipo: "prazo", titulo: "Defesa", data_vencimento: "2026-11-13" },
  { id: "3", origem: "tarefa", tipo: "prazo", titulo: "DEFESA ", data_vencimento: "2026-11-14" },
  { id: "4", origem: "audiencia", tipo: "audiencia", titulo: "UNA", data_inicio: "2026-11-13" },
];
const modelos = new Map([["1", { nome: "Simulador 1ª fase", cor: "#f00" }]]);

  it("lista só os nomes presentes, com quantidade, sem audiências", () => {
    const g = agruparAtividadesDaAgenda(itens, modelos);
    assert.deepEqual(g.map((a) => [a.nome, a.quantidade]), [["Defesa", 2], ["Simulador 1ª fase", 1]]);
  });
  it("filtra pela atividade escolhida", () => {
    assert.deepEqual(filtrarPorAtividades(itens, ["defesa"], modelos).map((i) => i.id), ["2", "3"]);
  });
  it("sem seleção devolve tudo", () => {
    assert.equal(filtrarPorAtividades(itens, [], modelos).length, 4);
  });
  it("prazo convertido aparece em DEFESA e não mais em DEFESA FICTA", () => {
    const modelos = [
      { nome: "DEFESA FICTA", tipo: "tarefa", coordenacao_id: "civel", padroes: { cor: "#f5008f" }, ativo: true },
      { nome: "DEFESA", tipo: "prazo", coordenacao_id: "civel", padroes: { cor: "#ffd300" }, ativo: true },
    ];
    const modeloAtual = modeloAtualDoRegistro(
      { titulo: "DEFESA", coordenacao_id: "civel", modelo_tarefa_id: "antigo", tipo_tarefa: "PRAZO" },
      montarCatalogoModelos(modelos),
      new Map([["antigo", modelos[0]]]),
      { nome: "DEFESA FICTA", cor: "#f5008f" },
    );
    const prazo = { id: "convertido", origem: "tarefa", tipo: "prazo", titulo: "DEFESA" };
    const porTarefa = new Map([["convertido", modeloAtual!]]);
    assert.deepEqual(filtrarPorAtividades([prazo], ["defesa"], porTarefa).map((i) => i.id), ["convertido"]);
    assert.deepEqual(filtrarPorAtividades([prazo], ["defesa ficta"], porTarefa), []);
  });
  it("data do item usa vencimento ou início", () => {
    assert.equal(dataDoItemNaAgenda(itens[2]), "2026-11-14");
    assert.equal(dataDoItemNaAgenda(itens[3]), "2026-11-13");
  });


  it("evento de vários dias aparece em todos os dias do intervalo", () => {
    const ev = { id: "e", origem: "evento", data_inicio: "2026-12-01T12:00:00", data_fim: "2026-12-03T18:00:00" };
    assert.equal(itemCaiNoDia(ev, "2026-12-01"), true);
    assert.equal(itemCaiNoDia(ev, "2026-12-02"), true);
    assert.equal(itemCaiNoDia(ev, "2026-12-03"), true);
    assert.equal(itemCaiNoDia(ev, "2026-12-04"), false);
    assert.equal(itemCaiNoDia(ev, "2026-11-30"), false);
  });

it("evento gravado em UTC segue os dias de Brasília", () => {
  const ev = { id: "t", origem: "evento", data_inicio: "2026-12-03 12:00:00+00", data_fim: "2026-12-08 13:00:00+00" };
  for (const d of ["2026-12-03", "2026-12-05", "2026-12-08"]) assert.equal(itemCaiNoDia(ev, d), true);
  assert.equal(itemCaiNoDia(ev, "2026-12-09"), false);
  const diaInteiro = { id: "d", origem: "evento", data_inicio: "2026-12-16 03:00:00+00", data_fim: "2026-12-18 02:59:59+00" };
  assert.equal(itemCaiNoDia(diaInteiro, "2026-12-17"), true);
  assert.equal(itemCaiNoDia(diaInteiro, "2026-12-18"), false);
});
