import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { buscarInteiroTeorStf, linkPesquisaStf, mapearPesquisaStf, montarConsultaStf, textoParaHtmlSeguro } from "./stf.ts";

Deno.test("STF: filtros, datas e paginação chegam à consulta", () => {
  const c: any = montarConsultaStf({
    termo: "horas extras", semTermos: "rural", numeroProcesso: "ARE 1336085",
    relator: "Luiz Fux", orgaoJulgador: "Tribunal Pleno", base: "informativos",
    julgamentoInicial: "2020-01-01", julgamentoFinal: "2026-12-31",
    pagina: 3, tamanho: 20, ordenacao: "data_desc",
  });
  assertEquals(c.from, 40);
  assertEquals(c.size, 20);
  assertEquals(c.query.bool.filter[0], { term: { base: "novo_informativo" } });
  assertEquals(c.query.bool.must_not.length, 1);
  assertEquals(c.query.bool.filter.at(-1), { range: { julgamento_data: { gte: "2020-01-01", lte: "2026-12-31" } } });
  assertEquals(c.sort[0].julgamento_data.order, "desc");
});

Deno.test("STF: resposta real é normalizada e duplicidades são removidas", () => {
  const hit = {
    _id: "repercussao-geral12023",
    _source: {
      base: "acordaos", id: "repercussao-geral12023", titulo: "ARE 1336085 RG",
      processo_codigo_completo: "ARE 1336085 RG", processo_classe_processual_unificada_sigla: "ARE-RG",
      relator_processo_nome: "MINISTRO PRESIDENTE", orgao_julgador: "Tribunal Pleno",
      julgamento_data: "2021-08-26", publicacao_data: "2021-09-03",
      ementa_texto: "RECURSO EXTRAORDINÁRIO COM AGRAVO. HORA EXTRA.",
      acordao_ata: "Decisão: O Tribunal reconheceu a inexistência de repercussão geral.",
      inteiro_teor_url: "https://portal.stf.jus.br/jurisprudencia/obterInteiroTeor.asp?idDocumento=757121654",
    },
  };
  const r = mapearPesquisaStf({ search_id: "real", result: { hits: { total: { value: 917 }, hits: [hit, hit] } } }, { pagina: 1, tamanho: 20 });
  assertEquals(r.total, 917);
  assertEquals(r.decisoes.length, 1);
  assertEquals(r.decisoes[0].numero_formatado, "ARE 1336085 RG");
  assertEquals(r.decisoes[0].tribunal, "STF");
  assertEquals(r.decisoes[0].dta_julgamento, "2021-08-26");
  assertEquals(r.decisoes[0].link_oficial, linkPesquisaStf("ARE 1336085 RG"));
});

Deno.test("STF: ausência de resultados e resposta inválida", () => {
  const vazio = mapearPesquisaStf({ result: { hits: { total: { value: 0 }, hits: [] } } }, {});
  assertEquals(vazio.total, 0);
  assertEquals(vazio.decisoes, []);
  let erro = false;
  try { mapearPesquisaStf({ result: null }, {}); } catch { erro = true; }
  assertEquals(erro, true);
});

Deno.test("STF: inteiro teor vira HTML seguro", () => {
  assertEquals(textoParaHtmlSeguro('Primeiro <script>alert("x")</script>\n\nSegundo & último'), '<p>Primeiro &lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;</p><p>Segundo &amp; último</p>');
});

Deno.test("STF: identificador inválido não gera chamada externa", async () => {
  await assertRejects(() => buscarInteiroTeorStf("../outro"));
});
