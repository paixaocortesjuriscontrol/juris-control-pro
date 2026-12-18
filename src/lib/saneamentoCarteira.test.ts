import { test } from "node:test";
import assert from "node:assert/strict";
import {
  idsParaContinuar, nomesCamposDivergentes, resultadoDoItem, situacaoSaneamento, type ItemSaneamento,
} from "./saneamentoCarteira";

const item = (p: Partial<ItemSaneamento>): ItemSaneamento => ({
  id: "i", saneamento_id: "s", processo_id: "p", numero: "1", partes: null, situacao: "sem_novidade",
  motivo: null, erro: null, movimentacoes_vistas: 0, movimentacoes_novas: 0, partes_atualizadas: 0,
  andamentos_registrados: 0, campos_preenchidos: 0, divergencias: 0, campos_divergentes: [],
  categorias_ia: null, resumo_ia_pendente: false, consultado_em: null, ...p,
});

test("continuar só leva os processos não consultados", () => {
  assert.deepEqual(idsParaContinuar([
    { situacao: "nao_consultado", processo_id: "a" },
    { situacao: "falha", processo_id: "b" },
    { situacao: "sem_novidade", processo_id: "c" },
    { situacao: "ja_em_consulta", processo_id: "d" },
    { situacao: "nao_consultado", processo_id: null },
  ]), ["a"]);
});

test("saneamento em andamento sem gravar há mais de 3 minutos aparece como interrompido", () => {
  const agora = new Date("2026-12-18T18:00:00Z");
  const base = { falhas: 0, sem_dados: 0 };
  assert.equal(situacaoSaneamento({ ...base, status: "em_andamento", updated_at: "2026-12-18T17:59:00Z" }, agora), "em_andamento");
  assert.equal(situacaoSaneamento({ ...base, status: "em_andamento", updated_at: "2026-12-18T17:50:00Z" }, agora), "interrompido");
  assert.equal(situacaoSaneamento({ ...base, status: "interrompido", updated_at: "2026-12-18T17:59:59Z" }, agora), "interrompido");
  assert.equal(situacaoSaneamento({ ...base, status: "concluido", updated_at: "2026-12-18T17:00:00Z" }, agora), "concluido");
  assert.equal(situacaoSaneamento({ falhas: 2, sem_dados: 0, status: "concluido", updated_at: "2026-12-18T17:00:00Z" }, agora), "concluido_com_falhas");
});

test("resultado do processo conta o que a Judit mostrou mesmo sem novidade", () => {
  assert.equal(
    resultadoDoItem(item({ movimentacoes_vistas: 245, partes_atualizadas: 7 })),
    "245 movimentação(ões), nenhuma nova · 7 parte(s) atualizadas",
  );
  assert.equal(
    resultadoDoItem(item({ situacao: "com_novidade", movimentacoes_vistas: 10, movimentacoes_novas: 2 })),
    "2 movimentação(ões) nova(s) de 10",
  );
  assert.equal(resultadoDoItem(item({ situacao: "nao_consultado" })), "Aguardando consulta");
  assert.equal(resultadoDoItem(item({ situacao: "nao_consultado", motivo: "sem-cnj" })), "Processo sem número cadastrado");
  assert.equal(resultadoDoItem(item({ situacao: "falha", erro: "tempo esgotado" })), "tempo esgotado");
});

test("campos divergentes saem com o nome da ficha", () => {
  assert.deepEqual(nomesCamposDivergentes(["orgao_julgador", "data_distribuicao", "campo_novo"]),
    ["Órgão julgador", "Data de distribuição", "campo novo"]);
});
