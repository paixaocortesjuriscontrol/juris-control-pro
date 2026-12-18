import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dividirEmLotes, iaValeNoProcesso, montarRelatorioSaneamento, opcaoProcessoTravada, rotuloCategoria,
} from "./resumoIaAcompanhamento";

test("coordenação em 'todos' liga a IA em qualquer processo; em 'por_processo' só no escolhido", () => {
  assert.equal(iaValeNoProcesso("todos", false), true);
  assert.equal(iaValeNoProcesso("por_processo", true), true);
  assert.equal(iaValeNoProcesso("por_processo", false), false);
  assert.equal(iaValeNoProcesso(null, undefined), false);
});

test("opção do processo só fica travada quando a coordenação liga para todos", () => {
  assert.equal(opcaoProcessoTravada("todos"), true);
  assert.equal(opcaoProcessoTravada("por_processo"), false);
  assert.equal(opcaoProcessoTravada(undefined), false);
});

test("relatório do saneamento separa consultados, sem dados, falhas e aproveitados", () => {
  const rel = montarRelatorioSaneamento([
    { novos: 2, ia: { categorias: { decisao: 1, prazo: 1 } } },
    { novos: 0 },
    { novos: 1, ia: { categorias: { decisao: 1 }, erro: "IA fora do ar" } },
    { erro: "sem dados na Judit", falha: "sem_dados" },
    { erro: "timeout", falha: "passageira" },
    { skipped: "consulta-em-andamento" },
    { skipped: "sem-cnj" },
    { skipped: "adiado-tempo" },
  ]);
  assert.deepEqual(rel, {
    consultados: 3, comNovidade: 2, novidades: 3, semDados: 1, falhas: 1, aproveitados: 1, naoConsultados: 2,
    categorias: { decisao: 2, prazo: 1 }, resumosPendentes: 1,
    movimentacoesVistas: 0, divergencias: 0, partesAtualizadas: 0, andamentosSincronizados: 0, camposPreenchidos: 0,
  });
});

test("relatório do saneamento mostra o que a Judit mostrou, mesmo quando nada é novidade", () => {
  const rel = montarRelatorioSaneamento([
    { novos: 0, total_steps: 245, sync: { partes: 7, andamentos: 0, divergencias: 8, campos_preenchidos: 0 } },
  ]);
  assert.equal(rel.consultados, 1);
  assert.equal(rel.comNovidade, 0);
  assert.equal(rel.movimentacoesVistas, 245);
  assert.equal(rel.divergencias, 8);
  assert.equal(rel.partesAtualizadas, 7);
  assert.equal(rel.andamentosSincronizados, 0);
  assert.equal(rel.camposPreenchidos, 0);
});

test("lotes do saneamento têm no máximo 4 processos", () => {
  assert.deepEqual(dividirEmLotes([1, 2, 3, 4, 5, 6, 7, 8, 9]).map((l) => l.length), [4, 4, 1]);
  assert.deepEqual(dividirEmLotes([]), []);
});

test("rótulo da categoria", () => {
  assert.equal(rotuloCategoria("transito_em_julgado"), "Trânsito em julgado");
  assert.equal(rotuloCategoria("qualquer"), null);
  assert.equal(rotuloCategoria(null), null);
});
