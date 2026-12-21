import { test } from "node:test";
import assert from "node:assert/strict";
import {
  desfazerLote, guardarUltimoLote, lerUltimoLote, VALIDADE_DESFAZER_MS,
  type GravadorDesfazer, type ItemDesfazer, type RegistroLote,
} from "./desfazerConclusaoLote.ts";

const memoria = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};
const item = (id: string, statusAnterior = "pendente", alvo: ItemDesfazer["alvo"] = "tarefa"): ItemDesfazer =>
  ({ alvo, id, titulo: id, statusAnterior, dataAnterior: null });
const carimbo = "2026-12-21T17:22:46.350Z";
const registro = (itens: ItemDesfazer[]): RegistroLote => ({ userId: "u1", carimbo, itens });

test("devolve cada atividade à situação que tinha antes do lote", async () => {
  const chamadas: any[] = [];
  const gravador: GravadorDesfazer = {
    restaurar: async (alvo, ids, anterior, c) => { chamadas.push({ alvo, ids, anterior, c }); return { data: ids.map((id) => ({ id })), error: null }; },
    restaurarOcorrencia: async () => true,
  };
  const r = await desfazerLote(registro([item("a"), item("b", "em_andamento"), item("c")]), gravador);
  assert.deepEqual(r.restaurados.map((i) => i.id).sort(), ["a", "b", "c"]);
  assert.equal((chamadas).length, 2);
  assert.deepEqual(chamadas.find((c) => c.anterior.status === "em_andamento").ids, ["b"]);
  assert.equal(chamadas.every((c) => c.c === carimbo && c.anterior.data === null), true);
});

test("deixa como está a atividade alterada depois do lote", async () => {
  const gravador: GravadorDesfazer = {
    // O banco só altera a linha que ainda tem a situação e o carimbo do lote: "b" foi baixada depois.
    restaurar: async (_alvo, ids) => ({ data: ids.filter((id) => id !== "b").map((id) => ({ id })), error: null }),
    restaurarOcorrencia: async () => false,
  };
  const r = await desfazerLote(registro([item("a"), item("b"), { ...item("s"), alvo: "ocorrencia", origem: "tarefa", dataOcorrencia: "2026-12-22" }]), gravador);
  assert.deepEqual(r.restaurados.map((i) => i.id), ["a"]);
  assert.deepEqual(r.alteradosDepois.map((i) => i.id), ["b", "s"]);
});

test("item sem permissão não impede os outros de voltar", async () => {
  const recusa = { message: "Somente o responsável pode alterar a situação deste item." };
  const gravador: GravadorDesfazer = {
    restaurar: async (_alvo, ids) => ids.includes("x") ? { data: null, error: recusa } : { data: ids.map((id) => ({ id })), error: null },
    restaurarOcorrencia: async () => true,
  };
  const r = await desfazerLote(registro([item("a"), item("x")]), gravador);
  assert.deepEqual(r.restaurados.map((i) => i.id), ["a"]);
  assert.deepEqual(r.semPermissao.map((i) => i.id), ["x"]);
});

test("só mostra o lote da própria pessoa e por até 24 horas", () => {
  const arm = memoria();
  const quando = Date.parse(carimbo);
  guardarUltimoLote(registro([item("a")]), arm);
  assert.equal((lerUltimoLote("u1", quando + 60_000, arm)?.itens).length, 1);
  assert.equal(lerUltimoLote("u2", quando + 60_000, arm), null);
  assert.equal(lerUltimoLote("u1", quando + VALIDADE_DESFAZER_MS + 1, arm), null);
});

test("um lote novo substitui o anterior", () => {
  const arm = memoria();
  guardarUltimoLote(registro([item("a"), item("b")]), arm);
  guardarUltimoLote(registro([item("z")]), arm);
  assert.deepEqual(lerUltimoLote("u1", Date.parse(carimbo), arm)?.itens.map((i) => i.id), ["z"]);
});
