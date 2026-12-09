import { test } from "node:test";
import { strict as assert } from "node:assert";
import { nomesResponsaveisTarefas, nomesResponsaveisDeLinha } from "./nomesResponsaveisTarefa";

test("mostra todos os responsáveis, inclusive os existentes só nos vínculos", () => {
  const resultado = nomesResponsaveisTarefas([{ id: "t1", responsavel_id: "a" }], [
    { tarefa_id: "t1", usuario_id: "a" },
    { tarefa_id: "t1", usuario_id: "b" },
    { tarefa_id: "outra", usuario_id: "c" },
  ], [{ id: "a", nome: "Ana" }, { id: "b", nome: "Bruna" }, { id: "c", nome: "Carla" }]);
  assert.equal(resultado[0].responsaveis_nomes, "Ana, Bruna");
});

test("preserva responsável legado e não inventa responsáveis para tarefa sem vínculo", () => {
  const resultado = nomesResponsaveisTarefas([
    { id: "t1", responsavel_id: "a", responsavel: { nome: "Ana" } },
    { id: "t2" },
  ], [], []);
  assert.equal(resultado[0].responsaveis_nomes, "Ana");
  assert.equal(resultado[1].responsaveis_nomes, "");
});

test("linha da ficha usa a lista consolidada e não só o responsável legado", () => {
  assert.deepEqual(
    nomesResponsaveisDeLinha({ responsaveis_nomes: "Ana, Bruna", responsavel: { nome: "Carla" } }),
    ["Ana", "Bruna"]
  );
});

test("linha sem lista consolidada mantém o responsável legado", () => {
  assert.deepEqual(nomesResponsaveisDeLinha({ responsavel: { nome: "Ana" } }), ["Ana"]);
  assert.deepEqual(nomesResponsaveisDeLinha({ responsaveis_nomes: "  " }), []);
});