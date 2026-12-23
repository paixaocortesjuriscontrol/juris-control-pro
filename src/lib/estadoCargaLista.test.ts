import { test } from "node:test";
import assert from "node:assert/strict";
import { estadoCargaLista, intervaloReaproveitadoDoMes } from "./estadoCargaLista";

const base = { bloqueante: false, carregando: false, complemento: false, temItens: false };

test("linhas prontas aparecem mesmo com leitura complementar pendente, e o lote fica bloqueado", () => {
  assert.deepEqual(estadoCargaLista({ ...base, complemento: true, temItens: true }), { esqueleto: false, completando: true });
});

test("sem itens e com leitura pendente mostra as barras de espera", () => {
  assert.deepEqual(estadoCargaLista({ ...base, carregando: true }), { esqueleto: true, completando: false });
  assert.deepEqual(estadoCargaLista({ ...base, complemento: true }), { esqueleto: true, completando: false });
});

test("filtro de comentários pendente segura a lista mesmo com itens", () => {
  assert.deepEqual(estadoCargaLista({ ...base, bloqueante: true, temItens: true }), { esqueleto: true, completando: false });
});

test("tudo carregado libera a lista e o lote", () => {
  assert.deepEqual(estadoCargaLista({ ...base, temItens: true }), { esqueleto: false, completando: false });
  assert.deepEqual(estadoCargaLista(base), { esqueleto: false, completando: false });
});

test("com o mês carregando o dia é lido direto; com o mês pronto reaproveita o intervalo", () => {
  const intervalo = { inicio: "2026-11-29", fim: "2027-01-02" };
  assert.equal(intervaloReaproveitadoDoMes(true, false, intervalo), null);
  assert.deepEqual(intervaloReaproveitadoDoMes(true, true, intervalo), intervalo);
  assert.equal(intervaloReaproveitadoDoMes(false, true, intervalo), null);
});
