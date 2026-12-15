import { test } from "node:test";
import { strict as assert } from "node:assert";
import { montarCatalogoModelos, modeloAtualDoRegistro, modeloIdPeloTitulo, modeloSemVinculo } from "./modeloTarefa";

const catalogo = montarCatalogoModelos([
  { nome: "LEITURA DE SENTENÇA", tipo: "prazo", coordenacao_id: "civel", padroes: { cor: "#f5008f" }, ativo: true },
  { nome: "DEFESA", tipo: "prazo", coordenacao_id: "civel", padroes: { cor: null }, ativo: true },
]);

test("prazo sem vínculo herda a cor do modelo único de mesmo título, tipo e coordenação", () => {
  const modelo = modeloSemVinculo(
    { titulo: "  leitura de sentenca  ", coordenacao_id: "civel", modelo_tarefa_id: null },
    catalogo,
    "PRAZO",
  );
  assert.deepEqual(modelo, { nome: "LEITURA DE SENTENÇA", cor: "#f5008f" });
});

test("modelo sem cor definida deixa o prazo sem faixa colorida", () => {
  const modelo = modeloSemVinculo(
    { titulo: "DEFESA", coordenacao_id: "civel", modelo_tarefa_id: null },
    catalogo,
    "PRAZO",
  );
  assert.equal(modelo?.nome, "DEFESA");
  assert.equal(modelo?.cor, null);
});

test("título sem modelo na mesma coordenação e tipo fica sem cor", () => {
  assert.equal(modeloSemVinculo({ titulo: "LEITURA DE SENTENÇA", coordenacao_id: "outra" }, catalogo, "PRAZO"), undefined);
  assert.equal(modeloSemVinculo({ titulo: "LEITURA DE SENTENÇA", coordenacao_id: "civel" }, catalogo, "TAREFA"), undefined);
  assert.equal(modeloSemVinculo({ titulo: "SEM MODELO", coordenacao_id: "civel" }, catalogo, "PRAZO"), undefined);
});

test("modelos ativos duplicados não geram uma cor arbitrária", () => {
  const ambiguo = montarCatalogoModelos([
    { nome: "ACORDO", tipo: "tarefa", coordenacao_id: "civel", padroes: { cor: "#f5008f" }, ativo: true },
    { nome: "ACORDO", tipo: "tarefa", coordenacao_id: "civel", padroes: { cor: "#00ffff" }, ativo: true },
  ]);
  assert.equal(modeloSemVinculo({ titulo: "ACORDO", coordenacao_id: "civel" }, ambiguo, "TAREFA"), undefined);
});

test("busca por título não substitui o modelo já vinculado à tarefa", () => {
  assert.equal(modeloSemVinculo(
    { titulo: "LEITURA DE SENTENÇA", coordenacao_id: "civel", modelo_tarefa_id: "modelo-vinculado" },
    catalogo,
    "PRAZO",
  ), undefined);
});

test("tarefa convertida em prazo usa o modelo atual, não o nome do modelo antigo", () => {
  const modelos = [
    { nome: "DEFESA FICTA", tipo: "tarefa", coordenacao_id: "civel", padroes: { cor: "#f5008f" }, ativo: true },
    { nome: "DEFESA", tipo: "prazo", coordenacao_id: "civel", padroes: { cor: "#ffd300" }, ativo: true },
  ];
  const atual = modeloAtualDoRegistro(
    {
      titulo: "DEFESA",
      coordenacao_id: "civel",
      modelo_tarefa_id: "modelo-antigo",
      tipo_tarefa: "PRAZO",
      tipo_registro: "prazo",
    },
    montarCatalogoModelos(modelos),
    new Map([["modelo-antigo", modelos[0]]]),
    { nome: "DEFESA FICTA", cor: "#f5008f" },
  );
  assert.deepEqual(atual, { nome: "DEFESA", cor: "#ffd300" });
});

test("etapa de workflow sem modelo mantém a cor da etapa", () => {
  const atual = modeloAtualDoRegistro(
    { titulo: "DEFESA", coordenacao_id: "civel", tipo_tarefa: "PRAZO", origem: "workflow" },
    catalogo,
    new Map(),
    { nome: "", cor: "#123456" },
  );
  assert.deepEqual(atual, { nome: "", cor: "#123456" });
});

test("conversão sem modelo do tipo atual remove o nome antigo e mantém o título atual", () => {
  const modelos = [
    { nome: "DEFESA FICTA", tipo: "tarefa", coordenacao_id: "civel", padroes: { cor: "#f5008f" }, ativo: true },
  ];
  const atual = modeloAtualDoRegistro(
    { titulo: "DEFESA", coordenacao_id: "civel", modelo_tarefa_id: "modelo-antigo", tipo_tarefa: "PRAZO" },
    montarCatalogoModelos(modelos),
    new Map([["modelo-antigo", modelos[0]]]),
    { nome: "DEFESA FICTA", cor: "#f5008f" },
  );
  assert.equal(atual, undefined);
});

test("tarefa renomeada para o nome de outro modelo ativo aparece no modelo do nome novo", () => {
  const modelos = [
    { id: "valor", nome: "VERIFICAÇÃO DO VALOR DA CAUSA", tipo: "tarefa", coordenacao_id: "civel", padroes: { cor: "#f5008f" }, ativo: true },
    { id: "fluxo", nome: "FLUXO EXTINÇÃO", tipo: "tarefa", coordenacao_id: "civel", padroes: { cor: "#00ffff" }, ativo: true },
  ];
  const cat = montarCatalogoModelos(modelos);
  const porId = new Map(modelos.map((m) => [m.id, m]));
  assert.deepEqual(
    modeloAtualDoRegistro({ titulo: "FLUXO EXTINÇÃO", coordenacao_id: "civel", modelo_tarefa_id: "valor" }, cat, porId, { nome: "VERIFICAÇÃO DO VALOR DA CAUSA", cor: "#f5008f" }),
    { nome: "FLUXO EXTINÇÃO", cor: "#00ffff" },
  );
  // Nome livre, que não é de nenhum modelo: continua no modelo gravado.
  assert.deepEqual(
    modeloAtualDoRegistro({ titulo: "VALOR DA CAUSA - URGENTE", coordenacao_id: "civel", modelo_tarefa_id: "valor" }, cat, porId, { nome: "VERIFICAÇÃO DO VALOR DA CAUSA", cor: "#f5008f" }),
    { nome: "VERIFICAÇÃO DO VALOR DA CAUSA", cor: "#f5008f" },
  );
});

test("ao salvar nome novo, o vínculo vai para o modelo ativo de mesmo nome, tipo e coordenação", () => {
  const modelos = [
    { id: "fluxo", nome: "FLUXO EXTINÇÃO", tipo: "tarefa", coordenacao_id: "civel", ativo: true },
    { id: "fluxo-prazo", nome: "FLUXO EXTINÇÃO", tipo: "prazo", coordenacao_id: "civel", ativo: true },
    { id: "fluxo-outra", nome: "FLUXO EXTINÇÃO", tipo: "tarefa", coordenacao_id: "outra", ativo: true },
    { id: "inativo", nome: "ANTIGO", tipo: "tarefa", coordenacao_id: "civel", ativo: false },
  ];
  assert.equal(modeloIdPeloTitulo(modelos, { titulo: " fluxo extincao ", tipo: null, coordenacao_id: "civel" }), "fluxo");
  assert.equal(modeloIdPeloTitulo(modelos, { titulo: "FLUXO EXTINÇÃO", tipo: "PRAZO", coordenacao_id: "civel" }), "fluxo-prazo");
  assert.equal(modeloIdPeloTitulo(modelos, { titulo: "ANTIGO", tipo: null, coordenacao_id: "civel" }), null);
  assert.equal(modeloIdPeloTitulo(modelos, { titulo: "NOME LIVRE", tipo: null, coordenacao_id: "civel" }, "fluxo"), null);
});
