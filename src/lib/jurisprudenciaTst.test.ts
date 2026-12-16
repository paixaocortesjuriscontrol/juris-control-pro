import { test } from "node:test";
import assert from "node:assert/strict";
import { chaveHistoricoIaTst, dataBr, referenciaDecisao, filtrosVazios } from "./jurisprudenciaTst";

test("data em formato brasileiro", () => {
  assert.equal(dataBr("2026-12-09"), "09/12/2026");
  assert.equal(dataBr(null), "");
});

test("referência da decisão", () => {
  assert.equal(
    referenciaDecisao({ numero_formatado: "Ag-AIRR - 0002211-69.2014.5.02.0088", orgao_judicante: "6ª Turma", relator: "augusto cesar leite de carvalho", dta_julgamento: "2026-11-30", dta_publicacao: "2026-12-09" }),
    "TST, Ag-AIRR - 0002211-69.2014.5.02.0088, 6ª Turma, Relator Min. Augusto Cesar Leite de Carvalho, julgado em 30/11/2026, publicado em 09/12/2026.",
  );
});

test("pesquisa sem nenhum critério é recusada", () => {
  assert.equal(filtrosVazios({ tipos: ["ACORDAO"] }), true);
  assert.equal(filtrosVazios({ todas: "horas extras" }), false);
});

test("histórico de IA do TST é separado por conta", () => {
  assert.notDeepEqual(chaveHistoricoIaTst("conta-a"), chaveHistoricoIaTst("conta-b"));
  assert.equal(chaveHistoricoIaTst(undefined)[1], undefined);
});
