import { test } from "node:test";
import assert from "node:assert/strict";
import { itensDaAba } from "./atividadesProcesso";

const itens = [
  { id: "a", status: "cumprido" },
  { id: "b", status: "pendente" },
  { id: "c", status: "cancelado" },
  { id: "d", status: "pendente" },
];
const aberto = (i: { id: string; status: string }) => i.status === "pendente";

test("Todas lista todas as atividades, sem limite, com as abertas primeiro", () => {
  assert.deepEqual(itensDaAba(itens, "todas", aberto).map((i) => i.id), ["b", "d", "a", "c"]);
  const muitos = Array.from({ length: 40 }, (_, n) => ({ id: String(n), status: "pendente" }));
  assert.equal(itensDaAba(muitos, "todas", aberto).length, 40);
});

test("Pendências lista somente o que está em aberto", () => {
  assert.deepEqual(itensDaAba(itens, "pendencias", aberto).map((i) => i.id), ["b", "d"]);
});
