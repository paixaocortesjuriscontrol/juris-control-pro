import { test } from "node:test";
import { strict as assert } from "node:assert";
import { selecionarItensVisiveisCalendario } from "./comentariosCalendario";

type ItemTeste = { id: string; origem: string; titulo: string };

const item = (id: string, origem = "tarefa"): ItemTeste => ({ id, origem, titulo: id });

test("calendário consulta somente os cinco primeiros itens de um dia cheio", () => {
  const itens = Array.from({ length: 8 }, (_, indice) => item(`t${indice + 1}`));
  const resultado = selecionarItensVisiveisCalendario(new Map([["2026-12-21", itens]]));

  assert.deepEqual(resultado.map(({ id }) => id), ["t1", "t2", "t3", "t4", "t5"]);
});

test("calendário não descarta nenhum item quando o dia tem até cinco", () => {
  const itens = [item("t1"), item("t2"), item("e1", "evento")];
  const resultado = selecionarItensVisiveisCalendario(new Map([["2026-12-21", itens]]));

  assert.deepEqual(resultado, itens);
});

test("evento exibido em mais de um dia entra uma única vez na consulta inicial", () => {
  const evento = item("e1", "evento");
  const resultado = selecionarItensVisiveisCalendario(new Map([
    ["2026-12-21", [evento, item("t1")]],
    ["2026-12-22", [evento, item("t2")]],
  ]));

  assert.deepEqual(resultado.map(({ id }) => id), ["e1", "t1", "t2"]);
});

test("itens de origens distintas não são confundidos na seleção", () => {
  const resultado = selecionarItensVisiveisCalendario(new Map([
    ["2026-12-21", [item("mesmo-id", "tarefa"), item("mesmo-id", "audiencia")]],
  ]));

  assert.equal(resultado.length, 2);
  assert.deepEqual(resultado.map(({ origem }) => origem), ["tarefa", "audiencia"]);
});
