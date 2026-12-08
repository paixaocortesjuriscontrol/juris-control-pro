import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { filtrarCitacoes, RespostaIa } from "./ia.ts";
const p = (id: string) => ({ id, numero: id, orgao: "", relator: "", julgamento: "", resultado: "", tese: "" });
Deno.test("descarta precedentes que não vieram da busca e repetidos", () => {
  const r: RespostaIa = { resumo: "", tese: [], precedentes: [p("a"), p("x"), p("a"), p("b")], citados_nos_votos: [], pendencias: [], divergencias: [], ressalvas: [] };
  assertEquals(filtrarCitacoes(r, new Set(["a", "b"])).precedentes.map((x) => x.id), ["a", "b"]);
});
