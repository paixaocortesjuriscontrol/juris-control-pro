import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { eventoConsolidavel, planejarConsolidacao } from "./consolidar.ts";

const rotulo = (s?: string | null) => (s ? s.toUpperCase() : "—");
const item = (id: string, tipo: string, entidade_id: string, seg: number, extra: Record<string, unknown> = {}) => ({
  id, tipo_evento: tipo, entidade: "tarefa", entidade_id, created_at: `2026-12-16T18:00:${String(seg).padStart(2, "0")}Z`, ...extra,
});

Deno.test("baixa com comentário vira um aviso principal com o resumo dos outros dois", () => {
  const { ordenados, resumos } = planejarConsolidacao([
    item("a", "alteracao", "t1", 9, { contexto: { campos: ["Data de cumprimento"] } }),
    item("c", "comentario", "t1", 9, { contexto: { conteudo: "Protocolado hoje." } }),
    item("s", "mudanca_situacao", "t1", 9, { status_anterior: "pendente", status_novo: "cumprido" }),
  ], rotulo);
  assertEquals(ordenados.map((i) => i.id), ["s", "c", "a"]);
  assertEquals(resumos.get("s"), ['Comentário: "Protocolado hoje."', "Campos alterados: Data de cumprimento"]);
  assertEquals(resumos.size, 1);
});

Deno.test("cadastro: a criação vai primeiro e a inclusão de pessoas não entra no resumo", () => {
  const { ordenados, resumos } = planejarConsolidacao([
    item("p1", "participante_incluido", "t2", 1),
    item("s", "mudanca_situacao", "t2", 0, { status_novo: "pendente", contexto: { criacao: true } }),
    item("p2", "participante_incluido", "t2", 1),
  ], rotulo);
  assertEquals(ordenados.map((i) => i.id), ["s", "p1", "p2"]);
  assertEquals(resumos.size, 0);
});

Deno.test("itens diferentes não se misturam e menção ou cobrança nunca é absorvida", () => {
  const { ordenados, resumos } = planejarConsolidacao([
    item("x", "comentario", "t3", 0, { contexto: { conteudo: "oi" } }),
    item("y", "comentario", "t4", 1, { contexto: { conteudo: "olá" } }),
    item("m", "mencao", "t4", 2),
  ], rotulo);
  assertEquals(ordenados.map((i) => i.id), ["x", "m", "y"]);
  assertEquals(resumos.size, 0);
  assertEquals(eventoConsolidavel("mencao"), false);
  assertEquals(eventoConsolidavel("cobranca"), false);
  assertEquals(eventoConsolidavel("comentario"), true);
});
