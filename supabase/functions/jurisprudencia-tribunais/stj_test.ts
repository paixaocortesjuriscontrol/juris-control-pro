import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { mapearDocumentoStj, mapearPesquisaStj } from "./stj.ts";

const FILTROS_TESTE = { base: "acordaos" as const, ordenacao: "relevancia" as const, pagina: 1, tamanho: 20 };

const documento = {
  seq_documento: 416600532, data_publicacao: "2026-12-11", tipo_documento: "DECISÃO",
  numero_registro: "202503852067", processo: "REsp 2236727", ministro: "REYNALDO SOARES DA FONSECA",
  teor: "Concedendo", tem_inteiro_teor: false,
  fonte_url: "https://processo.stj.jus.br/processo/revista/documento/mediado/?sequencial=416600532",
  total: 1,
};

Deno.test("STJ: decisão usa publicação, relator e identificador oficial", () => {
  const d = mapearDocumentoStj(documento);
  assertEquals(d.tribunal, "STJ");
  assertEquals(d.id, "416600532");
  assertEquals(d.base, "decisoes");
  assertEquals(d.numero_formatado, "REsp 2236727");
  assertEquals(d.classe, "REsp");
  assertEquals(d.dta_publicacao, "2026-12-11");
  assertEquals(d.dta_julgamento, null);
  assertEquals(d.tem_inteiro_teor, false);
});

Deno.test("STJ: ausência de íntegra não apaga os metadados da pesquisa", () => {
  const r = mapearPesquisaStj([documento], { ...FILTROS_TESTE, base: "decisoes" });
  assertEquals(r.total, 1);
  assertEquals(r.decisoes.length, 1);
  assertEquals(r.decisoes[0].documento_url, undefined);
  assertEquals(r.decisoes[0].dispositivo, "Concedendo");
});
