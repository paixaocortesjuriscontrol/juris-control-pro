import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { construirReferenciasStf, construirReferenciasStj, filtrarCitacoes, filtrarMarkdown, mesclarDecisaoRecuperada, ordenarMaisRecentes } from "./ia.ts";
import type { DecisaoTribunal } from "./tipos.ts";
import type { RespostaIaTribunal } from "./tipos.ts";

const p = (id: string) => ({ id, numero: id, orgao: "", relator: "", julgamento: "", resultado: "", tese: "" });
const refs = (recuperadas: string[] = [], citadasNosVotos: string[] = []) => ({ recuperadas: new Set(recuperadas), citadasNosVotos: new Set(citadasNosVotos) });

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
  const r = filtrarMarkdown(md, new Set(["a"]), "material sem o número citado", "STF", refs(["ARE1336085"]));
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

Deno.test("IA: referência STF inventada é marcada mesmo com link válido ou rótulo de link", () => {
  const validas = refs(["ARE1336085"]);
  const prosa = filtrarMarkdown("ADI 999999 [Íntegra](#stf-a)", new Set(["a"]), "", "STF", validas);
  assertEquals(prosa.markdown, "ADI 999999 [referência não conferida no acervo] [Íntegra](#stf-a)");
  assertEquals(prosa.removidos, 1);

  const rotulo = filtrarMarkdown("[ADI 999999](#stf-z)", new Set(["a"]), "", "STF", validas);
  assertEquals(rotulo.markdown, "ADI 999999 [referência não conferida no acervo]");
  assertEquals(rotulo.removidos, 2);
});

Deno.test("IA: monta referências do STF e preserva citação expressa de voto", () => {
  const decisao: DecisaoTribunal = { id: "a", tribunal: "STF", fonte: "STF", base: "acordaos", tipo: "Acórdão", numero_formatado: "ARE 1336085 RG", classe: "ARE-RG", link_oficial: "https://jurisprudencia.stf.jus.br/" };
  const referencias = construirReferenciasStf([{ decisao, html: "<p>Voto que menciona o precedente ADI 1234.</p>" }]);
  assertEquals(referencias.recuperadas.has("ARE1336085"), true);
  assertEquals(referencias.citadasNosVotos.has("ADI1234"), true);

  const citado = filtrarMarkdown("Precedente citado no voto: ADI 1234.", new Set(), "", "STF", referencias);
  assertEquals(citado.removidos, 0);
  const solto = filtrarMarkdown("ADI 1234.", new Set(), "", "STF", referencias);
  assertEquals(solto.markdown, "ADI 1234 [referência não conferida no acervo].");
});

Deno.test("IA: referência STJ precisa vir do acervo lido", () => {
  const decisao: DecisaoTribunal = { id: "416600532", tribunal: "STJ", fonte: "STJ", base: "decisoes", tipo: "DECISÃO", numero_formatado: "REsp 2236727", classe: "REsp", link_oficial: "https://processo.stj.jus.br/" };
  const referencias = construirReferenciasStj([{ decisao, html: "<p>DECISÃO</p>" }]);
  const valida = filtrarMarkdown("REsp 2236727 [Íntegra](#stj-416600532)", new Set(["416600532"]), "", "STJ", referencias);
  assertEquals(valida.removidos, 0);
  const inventada = filtrarMarkdown("REsp 9999999 [Íntegra](#stj-416600532)", new Set(["416600532"]), "", "STJ", referencias);
  assertEquals(inventada.markdown, "REsp 9999999 [referência não conferida no acervo] [Íntegra](#stj-416600532)");
});

Deno.test("IA: metadados recuperados na pesquisa substituem cache degradado", () => {
  const completa: DecisaoTribunal = { id: "a", tribunal: "TRF4", fonte: "TRF4", base: "decisoes", tipo: "Decisão monocrática", numero_formatado: "5003445-43.2025.4.04.7104", relator: "ROGERIO FAVRETO", ementa: "EMENTA COMPLETA", link_oficial: "https://jurisprudencia.trf4.jus.br/" };
  const degradada: DecisaoTribunal = { ...completa, base: "acordaos", tipo: "Documento", relator: undefined, ementa: undefined };
  assertEquals(mesclarDecisaoRecuperada(degradada, completa), completa);
  assertEquals(mesclarDecisaoRecuperada(degradada), degradada);
});
