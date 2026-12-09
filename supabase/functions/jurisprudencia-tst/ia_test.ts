import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { filtrarCitacoes, RespostaIa } from "./ia.ts";
const p = (id: string) => ({ id, numero: id, orgao: "", relator: "", julgamento: "", resultado: "", tese: "" });
Deno.test("descarta precedentes que não vieram da busca e repetidos", () => {
  const r: RespostaIa = { resumo: "", tese: [], precedentes: [p("a"), p("x"), p("a"), p("b")], citados_nos_votos: [], pendencias: [], divergencias: [], ressalvas: [] };
  assertEquals(filtrarCitacoes(r, new Set(["a", "b"])).precedentes.map((x) => x.id), ["a", "b"]);
});

import { ordenarMaisRecentes } from "./ia.ts";
Deno.test("ordena do mais recente", () => {
  const r = ordenarMaisRecentes([{ d: "2020-01-01" }, { d: null }, { d: "2025-05-01" }], (x) => x.d);
  if (r.map((x) => x.d).join() !== "2025-05-01,2020-01-01,") throw new Error(JSON.stringify(r));
});

import { filtrarMarkdown } from "./ia.ts";
Deno.test("markdown: tira link inventado e marca número que não veio da pesquisa", () => {
  const md = "Emb-0011085-75.2023.5.15.0020 [Íntegra](#tst-a) e RR-1-11.2020.5.01.0001 [Íntegra](https://x.com) [Íntegra](#tst-z)";
  const r = filtrarMarkdown(md, new Set(["a"]), "00110857520235150020");
  assertEquals(r.markdown, "Emb-0011085-75.2023.5.15.0020 [Íntegra](#tst-a) e RR-1-11.2020.5.01.0001 [número não conferido no acervo] Íntegra Íntegra");
  assertEquals(r.removidos, 3);
});
