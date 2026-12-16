import { test } from "node:test";
import { strict as assert } from "node:assert";
import { chaveHistoricoIaTribunal, FILTROS_INICIAIS_TRIBUNAL, filtrosDataIaTribunal, filtrosTribunalDaUrl, filtrosTribunalVazios, referenciaDecisaoTribunal } from "./jurisprudenciaTribunais";

test("filtros e página da jurisprudência permanecem na URL", () => {
  const f = { ...FILTROS_INICIAIS_TRIBUNAL, termo: "horas extras", base: "decisoes" as const, pagina: 4 };
  const sp = new URLSearchParams({ f: JSON.stringify(f), p: "4" });
  const lido = filtrosTribunalDaUrl(sp);
  assert.equal(lido.termo, "horas extras");
  assert.equal(lido.base, "decisoes");
  assert.equal(lido.pagina, 4);
  assert.equal(lido.tamanho, 20);
});

test("filtro inválido volta ao padrão sem quebrar a tela", () => {
  const lido = filtrosTribunalDaUrl(new URLSearchParams({ f: "{invalido", p: "2" }));
  assert.equal(lido.base, "acordaos");
  assert.equal(lido.pagina, 2);
});

test("pesquisa exige um critério real, não apenas espaços", () => {
  assert.equal(filtrosTribunalVazios({ ...FILTROS_INICIAIS_TRIBUNAL, termo: "   " }), true);
  assert.equal(filtrosTribunalVazios({ ...FILTROS_INICIAIS_TRIBUNAL, numeroProcesso: "ARE 1336085" }), false);
});

test("referência da decisão identifica o tribunal", () => {
  const r = referenciaDecisaoTribunal({ id: "a", tribunal: "STF", fonte: "STF", base: "acordaos", tipo: "Acórdãos", numero_formatado: "ARE 1", link_oficial: "https://jurisprudencia.stf.jus.br/" });
  assert.match(r, /STF/);
  assert.match(r, /ARE 1/);
});

test("IA do STJ filtra publicação e preserva julgamento nos demais tribunais", () => {
  assert.deepEqual(filtrosDataIaTribunal("STJ", "acordaos", "2025-12-16", "2026-12-16"), {
    base: "acordaos", publicacaoInicial: "2025-12-16", publicacaoFinal: "2026-12-16",
  });
  assert.deepEqual(filtrosDataIaTribunal("STF", "acordaos", "2025-12-16", ""), {
    base: "acordaos", julgamentoInicial: "2025-12-16", julgamentoFinal: null,
  });
});

test("histórico de IA dos demais tribunais é separado por conta e tribunal", () => {
  assert.notDeepEqual(chaveHistoricoIaTribunal("conta-a", "STF"), chaveHistoricoIaTribunal("conta-b", "STF"));
  assert.notDeepEqual(chaveHistoricoIaTribunal("conta-a", "STF"), chaveHistoricoIaTribunal("conta-a", "TRF2"));
  assert.notDeepEqual(chaveHistoricoIaTribunal("conta-a", "STF"), chaveHistoricoIaTribunal("conta-a", "STJ"));
  assert.equal(chaveHistoricoIaTribunal(undefined, "STF")[1], undefined);
});
