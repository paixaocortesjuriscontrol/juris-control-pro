import { test } from "node:test";
import assert from "node:assert/strict";
import { paginaKanban } from "./paginacaoKanban";

test("3.434 concluídos: 50 por vez, total integral e navegação sem perdas ou repetições", () => {
  const itens = Array.from({ length: 3434 }, (_, i) => i);
  const primeira = paginaKanban(itens, 0);
  assert.equal(primeira.total, 3434);
  assert.equal(primeira.itens.length, 50);
  assert.equal(primeira.inicio, 1);
  assert.equal(primeira.fim, 50);
  assert.equal(primeira.temAnterior, false);
  assert.equal(primeira.temProxima, true);
  const todas = Array.from({ length: 69 }, (_, p) => paginaKanban(itens, p).itens).flat();
  assert.deepEqual(todas, itens);
  const ultima = paginaKanban(itens, 68);
  assert.equal(ultima.inicio, 3401);
  assert.equal(ultima.fim, 3434);
  assert.equal(ultima.temProxima, false);
});

for (const total of [0, 1, 50, 51]) {
  test(`${total} itens: limite e controles nas bordas`, () => {
    const itens = Array.from({ length: total }, (_, i) => i);
    const p = paginaKanban(itens, 0);
    assert.equal(p.itens.length, Math.min(total, 50));
    assert.equal(p.total, total);
    assert.equal(p.inicio, total ? 1 : 0);
    assert.equal(p.temProxima, total > 50);
  });
}

test("redução da coluna ajusta a página, sem deixar uma página vazia", () => {
  assert.deepEqual(paginaKanban([1, 2, 3], 68).itens, [1, 2, 3]);
  assert.equal(paginaKanban([], 68).pagina, 0);
});

test("colunas independentes, mantendo a ordem recebida e sem alterar a lista", () => {
  const a = Array.from({ length: 110 }, (_, i) => 110 - i);
  const copia = [...a];
  assert.deepEqual(paginaKanban(a, 1).itens, copia.slice(50, 100));
  assert.deepEqual(paginaKanban(["outra coluna"], 0).itens, ["outra coluna"]);
  assert.deepEqual(a, copia);
});

test("página inválida volta à primeira; página além do fim usa a última", () => {
  const itens = Array.from({ length: 51 }, (_, i) => i);
  for (const p of [-1, NaN, Infinity]) assert.equal(paginaKanban(itens, p).pagina, 0);
  assert.equal(paginaKanban(itens, 99).pagina, 1);
});