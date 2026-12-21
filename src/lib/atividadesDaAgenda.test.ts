import { test as it } from "node:test";
import { strict as assert } from "node:assert";
import { agruparAtividadesDaAgenda, filtrarPorAtividades, dataDoItemNaAgenda, itemCaiNoDia, itemSemProcesso, idRegistroBase, chaveItemDiaReferencia } from "./atividadesDaAgenda";
import { agruparDiasEmJanelas, coordenacoesDaDescoberta, diasForaDoIntervalo, janelaBrtDoDia } from "./listaDiaReferencia";
import { juntarItensDiaReferencia } from "./atividadesDaAgenda";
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

// Reclamação da Jéssica: prazo com data-base 03/12 vence em outro dia e não aparecia ao escolher o dia 3.
const prazoJessica = {
  id: "p", origem: "tarefa", tipo: "prazo", data_base: "2026-12-03", data_vencimento: "2026-12-11",
  data_fatal: "2026-12-15", created_at: "2026-12-04T01:30:00+00:00", processo_id: null,
};
it("data limite continua sendo o padrão do dia", () => {
  assert.equal(itemCaiNoDia(prazoJessica, "2026-12-03"), false);
  assert.equal(itemCaiNoDia(prazoJessica, "2026-12-11"), true);
});
it("data-base mostra o prazo no dia usado para contar, não no vencimento", () => {
  assert.equal(itemCaiNoDia(prazoJessica, "2026-12-03", false, "base"), true);
  assert.equal(itemCaiNoDia(prazoJessica, "2026-12-11", false, "base"), false);
  assert.equal(itemCaiNoDia({ id: "e", origem: "evento", data_inicio: "2026-12-03T12:00:00Z" }, "2026-12-03", false, "base"), false);
});
it("data fatal compara só a fatal, sem cair na limite", () => {
  assert.equal(itemCaiNoDia(prazoJessica, "2026-12-15", false, "fatal"), true);
  assert.equal(itemCaiNoDia({ ...prazoJessica, data_fatal: null }, "2026-12-11", false, "fatal"), false);
});
it("data do cadastro usa o dia de Brasília (22h30 do dia 3 é dia 3, não dia 4)", () => {
  assert.equal(itemCaiNoDia(prazoJessica, "2026-12-03", false, "cadastro"), true);
  assert.equal(itemCaiNoDia(prazoJessica, "2026-12-04", false, "cadastro"), false);
  assert.equal(itemCaiNoDia({ ...prazoJessica, created_at: "2026-12-03T02:59:00+00:00" }, "2026-12-03", false, "cadastro"), false);
});
it("sem processo: nem vínculo nem número gravado", () => {
  assert.equal(itemSemProcesso(prazoJessica), true);
  assert.equal(itemSemProcesso({ processo_id: "x" }), false);
  assert.equal(itemSemProcesso({ processo_id: null, processo: { numero: "0001" } }), false);
});
it("ocorrências de uma série valem como um registro", () => {
  assert.equal(idRegistroBase({ id: "abc::2026-12-03" }), "abc");
  assert.equal(idRegistroBase({ id: "abc-x", recorrencia_pai_id: "abc" }), "abc");
});
it("dia de Brasília vira a janela certa em UTC", () => {
  assert.deepEqual(janelaBrtDoDia("2026-12-03"), { inicioIso: "2026-12-03T03:00:00.000Z", fimIso: "2026-12-04T03:00:00.000Z" });
});
it("Todas encontra cada referência no dia 03, inclusive vencimentos fora do mês", () => {
  const registros = [
    { id: "limite", origem: "tarefa", data_vencimento: "2026-12-03" },
    { id: "fatal", origem: "tarefa", data_fatal: "2026-12-03", data_vencimento: "2027-01-10" },
    { id: "base", origem: "tarefa", data_base: "2026-12-03", data_vencimento: "2027-02-10" },
    { id: "cadastro", origem: "tarefa", created_at: "2026-12-04T01:30:00Z", data_vencimento: "2027-03-10" },
    { id: "fora", origem: "tarefa", data_base: "2026-12-04", data_vencimento: "2026-12-05" },
    { id: "vazio", origem: "tarefa" },
  ];
  assert.deepEqual(registros.filter((i) => itemCaiNoDia(i, "2026-12-03", false, "todas")).map((i) => i.id),
    ["limite", "fatal", "base", "cadastro"]);
  assert.equal(itemCaiNoDia({ ...registros[3], created_at: "2026-12-03T02:59:00Z" }, "2026-12-03", false, "todas"), false);
});
it("Todas preserva eventos de vários dias e cadastro de audiências", () => {
  assert.equal(itemCaiNoDia({ id: "e", origem: "evento", data_inicio: "2026-12-01T12:00:00Z", data_fim: "2026-12-05T12:00:00Z" }, "2026-12-03", false, "todas"), true);
  assert.equal(itemCaiNoDia({ id: "a", origem: "audiencia", data_inicio: "2027-01-05", created_at: "2026-12-03T15:00:00Z" }, "2026-12-03", false, "todas"), true);
});
it("Todas não duplica datas coincidentes ou cadastros recorrentes e preserva origens distintas", () => {
  const registro = { ...prazoJessica, data_vencimento: "2026-12-03", data_fatal: "2026-12-03" };
  const repetidos = [registro, registro, { ...registro, id: "p::2026-12-03", recorrencia_pai_id: "p" }];
  const chaves = repetidos.filter((i) => itemCaiNoDia(i, "2026-12-03", false, "todas"))
    .map((i) => chaveItemDiaReferencia(i, "todas"));
  assert.equal(new Set(chaves).size, 1);
  assert.notEqual(chaveItemDiaReferencia(registro, "todas"), chaveItemDiaReferencia({ ...registro, origem: "evento" }, "todas"));
  assert.notEqual(chaveItemDiaReferencia(registro, "limite"), chaveItemDiaReferencia(repetidos[2], "limite"));
});
it("dias próximos viram um período; distantes ficam separados; respeita o máximo", () => {
  assert.deepEqual(
    agruparDiasEmJanelas(["2026-12-17", "2026-12-04", "2026-12-05", "2026-12-04", "2027-03-01", ""]),
    [{ inicio: "2026-12-04", fim: "2026-12-05" }, { inicio: "2026-12-17", fim: "2026-12-17" }, { inicio: "2027-03-01", fim: "2027-03-01" }],
  );
  const espalhados = Array.from({ length: 40 }, (_, i) => `2026-${String(1 + (i % 12)).padStart(2, "0")}-${String(1 + ((i * 7) % 28)).padStart(2, "0")}`);
  assert.ok(agruparDiasEmJanelas(espalhados, 12).length <= 12);
  assert.deepEqual(agruparDiasEmJanelas([]), []);
});

it("dias espalhados não viram um período único: une só os mais próximos até caber no limite", () => {
  // Uma semana útil, outra semana útil e um dia isolado meses depois.
  const dias = ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-28", "2026-12-29", "2027-04-19"];
  assert.deepEqual(agruparDiasEmJanelas(dias), [
    { inicio: "2026-12-21", fim: "2026-12-23" },
    { inicio: "2026-12-28", fim: "2026-12-29" },
    { inicio: "2027-04-19", fim: "2027-04-19" },
  ]);
  // Com limite de 2, junta as duas semanas (distância menor) e mantém abril separado.
  assert.deepEqual(agruparDiasEmJanelas(dias, 2), [
    { inicio: "2026-12-21", fim: "2026-12-29" },
    { inicio: "2027-04-19", fim: "2027-04-19" },
  ]);
});
it("dias do mês já carregado não são lidos de novo", () => {
  const dias = ["2026-12-04", "2026-12-21", "2026-12-31", "2027-01-04"];
  assert.deepEqual(diasForaDoIntervalo(dias, { inicio: "2026-12-01", fim: "2026-12-31" }), ["2027-01-04"]);
  assert.deepEqual(diasForaDoIntervalo(dias, null), dias);
});
it("lista por referência junta o mês carregado com o buscado fora dele, sem repetir", () => {
  const noMes = { id: "a", origem: "tarefa", data_vencimento: "2026-12-28", data_base: "2026-12-21", created_at: "2026-12-10T15:00:00Z" };
  const outroDia = { id: "b", origem: "tarefa", data_vencimento: "2026-12-29", data_base: "2026-12-15", created_at: "2026-12-10T15:00:00Z" };
  const foraDoMes = { id: "c", origem: "tarefa", data_vencimento: "2027-02-01", data_base: "2026-12-21", created_at: "2026-12-10T15:00:00Z" };
  const junto = juntarItensDiaReferencia([noMes, outroDia], [foraDoMes, noMes], "2026-12-21", "todas");
  assert.deepEqual(junto.map((i) => i.id), ["a", "c"]);
});
it("descoberta dos dias só recorta por coordenação no escopo escritório", () => {
  assert.deepEqual(coordenacoesDaDescoberta({ coordenacaoIds: ["c1"], fetchAll: false }, "u1"), ["c1"]);
  // Admin vendo todas as coordenações: sem recorte.
  assert.equal(coordenacoesDaDescoberta({ fetchAll: true }, "u1"), undefined);
  // Pessoal: a agenda não escolhe por coordenação.
  assert.equal(coordenacoesDaDescoberta({ responsavelIds: ["u1"], fetchAll: false }, "u1"), undefined);
  // Coordenação restrita (com pessoa): a agenda usa outra regra, então sem recorte.
  assert.equal(coordenacoesDaDescoberta({ coordenacaoIds: ["c1"], responsavelIds: ["u1"], fetchAll: false }, "u1"), undefined);
});
