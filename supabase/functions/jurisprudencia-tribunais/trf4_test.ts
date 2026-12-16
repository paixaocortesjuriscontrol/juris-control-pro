import { assert, assertEquals, assertThrows } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { mapearPesquisaTrf4, montarParametrosTrf4, textoInteiroTeorTrf4 } from "./trf4.ts";

const RESPOSTA = `
<div>
<input id="hdnTotalResultado" value="41"><input id="hdnPaginaAtual" value="1">
<div class="card resultadoItem" id="resultado41797281649120777787845805444">
  <input class="chkDocumento" value="41797281649120777787845805444">
  <a class="inteiroTeor" data-link="externo_controlador.php?acao=jurisprudencia@jurisprudencia/download_inteiro_teor&amp;id_jurisprudencia=41797281649120777787845805444">íntegra</a>
  <div class="resValueTipoJurisprudencia">Acórdão</div>
  <div class="resLabel">PROCESSO</div><div class="resValue"><div class="row"><div class="col-auto"><a class="numero-processo">5003445-43.2025.4.04.7104/TRF4</a></div><div class="col-auto"><span>AC - Apelação Cível</span></div></div></div>
  <div class="col"><div class="resLabel">ÓRGÃO JULGADOR</div><div class="resValue">3ª Turma</div></div>
  <div class="col"><div class="resLabel">DATA DO JULGAMENTO</div><div class="resValue">15/12/2026</div></div>
  <div class="col"><div class="resLabel">DATA DA PUBLICAÇÃO</div><div class="resValue">16/12/2026</div></div>
  <div class="col"><div class="resLabel">RELATOR</div><div class="resValue completo">ROGERIO FAVRETO</div></div>
  <div class="col"><div class="resLabel">DECISÃO</div><div class="resValue completo">Recurso desprovido.</div></div>
  <div class="col"><div class="resLabel">EMENTA <a>content_copy</a></div><div class="resValue completo">DIREITO ADMINISTRATIVO. <b>HORAS EXTRAS</b>.\nI. QUESTÃO EM DISCUSSÃO.</div></div>
</div></div>`;

Deno.test("TRF4: monta pesquisa com operadores, filtros e datas oficiais", () => {
  const p = montarParametrosTrf4({
    base: "decisoes", termo: "horas extras", expressaoExata: "integral dedicação",
    qualquerTermo: "servidor empregado", semTermos: "estagiário", numeroProcesso: "5003445",
    relator: "ROGERIO FAVRETO", orgaoJulgador: "3ª Turma", julgamentoInicial: "2026-01-01",
    publicacaoFinal: "2026-12-16", ordenacao: "data_desc", pagina: 2, tamanho: 20,
  });
  assertEquals(p.get("txtPesquisa"), 'horas extras e "integral dedicação" e (servidor ou empregado) e não (estagiário)');
  assertEquals(p.getAll("selTipoDocumento[]"), ["2"]);
  assertEquals(p.get("txtProcesso"), "5003445");
  assertEquals(p.get("dtDecisaoInicio"), "01/01/2026");
  assertEquals(p.get("dtPublicacaoFim"), "16/12/2026");
  assertEquals(p.get("hdnPaginaAtual"), "2");
  assertEquals(p.get("selOrdenacao"), "1");
});

Deno.test("TRF4: recusa tipo de documento que a fonte não oferece", () => {
  assertThrows(() => montarParametrosTrf4({ base: "sumulas" }));
});

Deno.test("TRF4: normaliza cartão oficial sem perder ementa, relator ou datas", () => {
  const r = mapearPesquisaTrf4(RESPOSTA, { base: "acordaos", pagina: 1, tamanho: 20 });
  assertEquals(r.total, 41);
  assertEquals(r.decisoes.length, 1);
  const d = r.decisoes[0];
  assertEquals(d.id, "41797281649120777787845805444");
  assertEquals(d.tribunal, "TRF4");
  assertEquals(d.numero_formatado, "5003445-43.2025.4.04.7104");
  assertEquals(d.classe, "AC");
  assertEquals(d.orgao_judicante, "3ª Turma");
  assertEquals(d.relator, "ROGERIO FAVRETO");
  assertEquals(d.dta_julgamento, "2026-12-15");
  assertEquals(d.dta_publicacao, "2026-12-16");
  assertEquals(d.dispositivo, "Recurso desprovido.");
  assert(d.ementa?.includes("DIREITO ADMINISTRATIVO. HORAS EXTRAS."));
  assert(d.link_oficial.startsWith("https://jurisprudencia.trf4.jus.br/eproc2trf4/externo_controlador.php"));
});

Deno.test("TRF4: íntegra vira texto sem scripts ou código ativo", () => {
  const texto = textoInteiroTeorTrf4(`<html><head><script>alert('x')</script><style>body{display:none}</style></head><body><h1>TRIBUNAL REGIONAL FEDERAL DA 4ª REGIÃO</h1><p>RELATÓRIO</p><p>Este é um inteiro teor oficial de teste, com conteúdo suficiente para validar a leitura do documento.</p><div>VOTO. Recurso desprovido, nos termos do relatório e dos votos apresentados.</div><script>alert('outro')</script></body></html>`);
  assert(texto.includes("RELATÓRIO"));
  assert(texto.includes("VOTO. Recurso desprovido"));
  assert(!texto.includes("alert"));
  assert(!texto.includes("display:none"));
});
