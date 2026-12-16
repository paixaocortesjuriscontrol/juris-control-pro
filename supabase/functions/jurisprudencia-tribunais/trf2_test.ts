import { assertEquals, assertThrows } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { mapearPesquisaTrf2, montarParametrosTrf2, TRF2_CONFIG } from "./trf2.ts";

Deno.test("TRF2: usa origem e tipos verificados do portal eproc da 2ª região", () => {
  const p = montarParametrosTrf2({ base: "decisoes", termo: "horas extras", tamanho: 20 });
  assertEquals(p.getAll("selOrigem[]"), ["1"]);
  assertEquals(p.getAll("selTipoDocumento[]"), ["2"]);
  assertEquals(TRF2_CONFIG.baseUrl, "https://eproc.jfes.jus.br/eproc/");
  assertThrows(() => montarParametrosTrf2({ base: "sumulas", termo: "trabalho" }));
});

Deno.test("TRF2: resposta vazia mantém a identidade do tribunal", () => {
  const r = mapearPesquisaTrf2("<html><body>Nenhum resultado encontrado</body></html>", { base: "acordaos", pagina: 1, tamanho: 20 });
  assertEquals(r.tribunal, "TRF2");
  assertEquals(r.total, 0);
  assertEquals(r.decisoes, []);

  const zero = mapearPesquisaTrf2("<html><body><h2>0 documentos encontrados</h2><input id=\"hdnTotalResultado\" /></body></html>", { base: "sumulas", pagina: 1, tamanho: 20 });
  assertEquals(zero.total, 0);
  assertEquals(zero.decisoes, []);
});
