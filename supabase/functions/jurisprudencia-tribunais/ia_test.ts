import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { filtrarCitacoes, filtrarMarkdown, ordenarMaisRecentes } from "./ia.ts";
import type { RespostaIaTribunal } from "./tipos.ts";

const p = (id: string) => ({ id, numero: id, orgao: "", relator: "", julgamento: "", resultado: "", tese: "" });

Deno.test("IA: descarta precedentes que não vieram da busca e repetidos", () => {
  const r: RespostaIaTribunal = { resumo: "", tese: [], precedentes: [p("a"), p("x"), p("a"), p("b")], citados_nos_votos: [], pendencias: [], divergencias: [], ressalvas: [] };
  assertEquals(filtrarCitacoes(r, new Set(["a", "b"])).precedentes.map((x) => x.id), ["a", "b"]);
});

Deno.test("IA: ordena do mais recente", () => {
  const r = ordenarMaisRecentes([{ d: "2020-01-01" }, { d: null }, { d: "2025-05-01" }], (x) => x.d);
  assertEquals(r.map((x) => x.d), ["2025-05-01", "2020-01-01", null]);
});

Deno.test("IA: aceita link real e remove identificador, link externo e CNJ inventados", () => {
  const md = "ARE 1336085 [Íntegra](#stf-a) e 0001095-15.2025.5.23.0005 [Íntegra](https://x.com) [Íntegra](#stf-z)";
  const r = filtrarMarkdown(md, new Set(["a"]), "material sem o número citado");
  assertEquals(r.markdown, "ARE 1336085 [Íntegra](#stf-a) e 0001095-15.2025.5.23.0005 [número não conferido no acervo] Íntegra Íntegra");
  assertEquals(r.removidos, 3);
});

Deno.test("IA: preserva somente links do tribunal consultado", () => {
  const r = filtrarMarkdown("[Íntegra](#trf4-123) [Outro](#stf-123)", new Set(["123"]), "material", "TRF4");
  assertEquals(r.markdown, "[Íntegra](#trf4-123) Outro");
  assertEquals(r.removidos, 1);
});

Deno.test("IA: CNJ presente no material não é marcado", () => {
  const r = filtrarMarkdown("Processo 0001095-15.2025.5.23.0005 [Íntegra](#stf-a)", new Set(["a"]), "00010951520255230005");
  assertEquals(r.removidos, 0);
  assertEquals(r.markdown, "Processo 0001095-15.2025.5.23.0005 [Íntegra](#stf-a)");
});
