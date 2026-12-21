import { test } from "node:test";
import { strict as assert } from "node:assert";
import { QueryClient } from "@tanstack/react-query";
import { consultarIndicadoresEmLotes, LOTES_SIMULTANEOS, precisaResumoGeralComentarios, deveAguardarResumoComentarios } from "./consultaIndicadores";

test("resumo geral de comentários evita duplicar as visões com consulta própria", () => {
  assert.equal(precisaResumoGeralComentarios("lista", "todas"), false);
  assert.equal(precisaResumoGeralComentarios("kanban", "todas"), false);
  assert.equal(precisaResumoGeralComentarios("equipe", "todas"), false);
  assert.equal(precisaResumoGeralComentarios("agenda", "todas"), true);
});

test("filtro de comentários sempre exige o resumo geral, em qualquer visão", () => {
  for (const visao of ["lista", "kanban", "equipe", "agenda"]) {
    assert.equal(precisaResumoGeralComentarios(visao, "com"), true);
    assert.equal(precisaResumoGeralComentarios(visao, "sem"), true);
  }
});

test("filtro espera somente consulta de comentários realmente em andamento", () => {
  assert.equal(deveAguardarResumoComentarios("sem", true), true);
  assert.equal(deveAguardarResumoComentarios("com", true), true);
  assert.equal(deveAguardarResumoComentarios("sem", false), false);
  assert.equal(deveAguardarResumoComentarios("todas", true), false);
});

test("mais páginas reutilizam lotes completos dos indicadores sem omitir os novos", async () => {
  const client = new QueryClient();
  const chamadas: string[][] = [];
  const consultar = async (ids: string[]) => { chamadas.push(ids); return ids; };
  try {
    await consultarIndicadoresEmLotes(client, "indicadores", ["usuario-a"], ["a", "b"], 2, 60_000, consultar);
    const resultado = await consultarIndicadoresEmLotes(client, "indicadores", ["usuario-a"], ["a", "b", "c"], 2, 60_000, consultar);
    assert.deepEqual(chamadas, [["a", "b"], ["c"]]);
    assert.deepEqual(resultado, ["a", "b", "c"]);
  } finally { client.clear(); }
});

test("escopos distintos não compartilham resultados e invalidação atualiza os lotes", async () => {
  const client = new QueryClient();
  let chamadas = 0;
  const consultar = async (ids: string[]) => { chamadas++; return ids; };
  const buscar = (usuario: string) => consultarIndicadoresEmLotes(client, "indicadores", [usuario], ["a"], 2, 60_000, consultar);
  try {
    await buscar("usuario-a");
    await buscar("usuario-b");
    assert.equal(chamadas, 2);
    await client.invalidateQueries({ queryKey: ["indicadores"] });
    await buscar("usuario-a");
    assert.equal(chamadas, 3);
  } finally { client.clear(); }
});

test("falhas de um lote rejeitam o resultado em vez de ocultar indicadores", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  try {
    await assert.rejects(consultarIndicadoresEmLotes(client, "indicadores", [], ["a"], 2, 60_000, async () => { throw new Error("consulta falhou"); }), /consulta falhou/);
  } finally { client.clear(); }
});
test("lotes de indicadores rodam poucos por vez e voltam na ordem dos ids", async () => {
  const client = new QueryClient();
  let ativos = 0;
  let pico = 0;
  const consultar = async (ids: string[]) => {
    ativos++;
    pico = Math.max(pico, ativos);
    await new Promise((r) => setTimeout(r, ids[0] === "0" ? 15 : 2));
    ativos--;
    return ids;
  };
  const ids = Array.from({ length: 20 }, (_, i) => String(i));
  try {
    const resultado = await consultarIndicadoresEmLotes(client, "indicadores", ["u"], ids, 2, 60_000, consultar);
    assert.equal(pico, LOTES_SIMULTANEOS);
    assert.deepEqual(resultado, ids);
  } finally { client.clear(); }
});
