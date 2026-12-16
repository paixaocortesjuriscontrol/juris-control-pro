import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { strToU8, zipSync } from "npm:fflate@0.8.2";
import {
  agruparRecursosStj, dataStj, escolherLoteStj, extrairTextosStjEmFluxo, linkDocumentoStj,
  metadadoStjParaDocumento, STJ_INICIO_ACERVO, textoStjLimpo,
} from "./catalogo.ts";

const r = (id: string, name: string, modified = "") => ({ id, name, url: `https://oficial/${id}`, last_modified: modified });

Deno.test("STJ: agrupa uma data por lote e escolha o recurso mais recente", () => {
  const lotes = agruparRecursosStj([
    r("a", "metadados20261211", "2026-12-12"), r("b", "metadados20261211", "2026-12-16"),
    r("c", "20261211.zip"), r("d", "outro.csv"),
  ]);
  assertEquals(lotes.length, 1);
  assertEquals(lotes[0].data, "2026-12-11");
  assertEquals(lotes[0].metadados.id, "b");
  assertEquals(lotes[0].textos?.id, "c");
});

Deno.test("STJ: backfill começa na data escolhida e não repete dia concluído", () => {
  const lotes = agruparRecursosStj([
    r("a", "metadados20251215"), r("b", "metadados20251216"), r("c", "metadados20251217"),
  ]);
  const escolhido = escolherLoteStj(lotes, "backfill", [
    { data_publicacao: STJ_INICIO_ACERVO, status: "concluido", fonte_textos_url: null },
  ]);
  assertEquals(escolhido?.data, "2025-12-17");
});

Deno.test("STJ: rotina diária recupera ZIP que chegou depois", () => {
  const lotes = agruparRecursosStj([r("a", "metadados20261215"), r("b", "20261215.zip")]);
  assertEquals(lotes[0].textos?.id, "b");
  const escolhido = escolherLoteStj(lotes, "diario", [
    { data_publicacao: "2026-12-15", status: "concluido", fonte_textos_url: null },
  ], undefined, "2026-12-16");
  assertEquals(escolhido?.data, "2026-12-15");
  assertEquals(escolhido?.textos?.id, "b");
});

Deno.test("STJ: datas ISO e milissegundos são convertidas", () => {
  assertEquals(dataStj("2026-12-11T23:00:00Z"), "2026-12-11");
  assertEquals(dataStj(Date.UTC(2026, 11, 11)), "2026-12-11");
});

Deno.test("STJ: texto oficial vira texto seguro, sem tags", () => {
  assertEquals(textoStjLimpo("DECISÃO<br>Trata-se de &quot;teste&quot;.<script>alert(1)</script>"), "DECISÃO\nTrata-se de \"teste\". alert(1)");
});

Deno.test("STJ: metadados preservam íntegra anterior quando o ZIP some", () => {
  const lote = { data: "2026-12-11", metadados: r("m", "metadados20261211") };
  const d = metadadoStjParaDocumento({
    SeqDocumento: 416600532, dataPublicacao: "2026-12-11", tipoDocumento: "DECISÃO",
    numeroRegistro: "202503852067", processo: "REsp 2236727", NM_MINISTRO: "MINISTRO TESTE",
  }, lote, undefined, "ÍNTEGRA JÁ IMPORTADA");
  assertEquals(d?.inteiro_teor, "ÍNTEGRA JÁ IMPORTADA");
  assertEquals(d?.processo, "REsp 2236727");
  assertEquals(d?.data_publicacao, "2026-12-11");
});

Deno.test("STJ: ZIP é lido em fluxo e entrega um texto por vez", async () => {
  const zip = zipSync({ "123.txt": strToU8("DECISÃO<br>Primeira"), "pasta/456.txt": strToU8("ACÓRDÃO<br>Segundo") });
  const recebidos: string[][] = [];
  const resultado = await extrairTextosStjEmFluxo(zip, async (seq, texto) => { recebidos.push([seq, texto]); });
  assertEquals(resultado, { proximo: 2, terminou: true, textos: 2 });
  assertEquals(recebidos, [["123", "DECISÃO\nPrimeira"], ["456", "ACÓRDÃO\nSegundo"]]);
});

Deno.test("STJ: faixa interrompida retoma no arquivo seguinte sem duplicar", async () => {
  const zip = zipSync({ "1.txt": strToU8("um"), "2.txt": strToU8("dois"), "3.txt": strToU8("três") });
  const primeira: string[] = [];
  const segunda: string[] = [];
  const parcial = await extrairTextosStjEmFluxo(zip, async (seq) => { primeira.push(seq); }, 0, 1);
  const final = await extrairTextosStjEmFluxo(zip, async (seq) => { segunda.push(seq); }, parcial.proximo, 2);
  assertEquals(parcial, { proximo: 1, terminou: false, textos: 1 });
  assertEquals(final, { proximo: 3, terminou: true, textos: 2 });
  assertEquals(primeira, ["1"]);
  assertEquals(segunda, ["2", "3"]);
});

Deno.test("STJ: link documental usa identificadores oficiais", () => {
  const link = linkDocumentoStj(416600532, "202503852067", "2026-12-11");
  assertEquals(link.includes("sequencial=416600532"), true);
  assertEquals(link.includes("num_registro=202503852067"), true);
  assertEquals(link.includes("data=20261211"), true);
});
