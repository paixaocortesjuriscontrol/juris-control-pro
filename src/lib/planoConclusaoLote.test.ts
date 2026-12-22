import { test } from "node:test";
import assert from "node:assert/strict";
import { gravarComRecuo, itemJaEncerrado, resumoConclusaoLote, separarItensParaConclusao } from "./planoConclusaoLote.ts";

const bloqueio = { code: "42501", message: "Somente o responsável pode alterar a situação deste item." };

test("protocolado e baixado entram no lote; cumprido e cancelado ficam de fora", () => {
  const { abertos, ignorados } = separarItensParaConclusao([
    { id: "1", status: "pendente" }, { id: "2", status: "baixado" }, { id: "3", status: "protocolado" },
    { id: "4", status: "cumprido" }, { id: "5", status: "em_execucao" }, { id: "6", status: "cancelado" },
    { id: "7", status: null },
  ]);
  assert.deepEqual(abertos.map((i) => i.id), ["1", "2", "3", "5", "7"]);
  assert.deepEqual(ignorados.map((i) => i.id), ["4", "6"]);
  assert.equal(itemJaEncerrado({ status: "Protocolado" }), false);
  assert.equal(itemJaEncerrado({ status: "Concluído" }), true);
});

test("sem recusa, grava tudo de uma vez", async () => {
  let unitarias = 0;
  const r = await gravarComRecuo(["a", "b"], async () => ({ error: null }), async () => { unitarias++; return { error: null }; });
  assert.deepEqual(r, { ok: ["a", "b"], semPermissao: [] });
  assert.equal(unitarias, 0);
});

test("um item sem permissão não derruba o lote: os outros são concluídos", async () => {
  const r = await gravarComRecuo(
    ["a", "b", "c"],
    async () => ({ error: bloqueio }),
    async (id) => ({ error: id === "b" ? bloqueio : null }),
  );
  assert.deepEqual(r, { ok: ["a", "c"], semPermissao: ["b"] });
});

test("erro que não é de permissão continua interrompendo", async () => {
  await assert.rejects(gravarComRecuo(["a"], async () => ({ error: { message: "rede caiu" } }), async () => ({ error: null })));
  await assert.rejects(gravarComRecuo(["a"], async () => ({ error: bloqueio }), async () => ({ error: { message: "rede caiu" } })));
});

test("aviso final conta concluídas, ignoradas e recusadas", () => {
  assert.equal(resumoConclusaoLote({ concluidos: 31, ignorados: 0, semPermissao: 0 }), "31 atividade(s) concluída(s).");
  const texto = resumoConclusaoLote({ concluidos: 31, ignorados: 7, semPermissao: 2 });
  assert.match(texto, /31 atividade/);
  assert.match(texto, /7 já estava/);
  assert.match(texto, /2 não foi/);
});
