import { test } from "node:test";
import { strict as assert } from "node:assert";
import { montarCatalogoModelos, modeloSemVinculo } from "./modeloTarefa";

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
