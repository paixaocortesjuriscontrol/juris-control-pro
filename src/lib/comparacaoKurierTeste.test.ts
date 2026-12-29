import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ajustesManuais, ehPerdaReal, fatiarPeriodo, indicadores, montarVereditos, somarTotais, ultimosDiasUteis, vereditoTermo,
  type DiaComparacao,
} from "./comparacaoKurierTeste";

const dia = (data: string, perdas = 0) => ({ data, kurier: 10, perdas, fora: 0, nao_consta: 0 });
const uteis = (n: number) => ultimosDiasUteis("2026-12-29", n);

test("reproduz a conferência de 17, 18 e 21/12: 10 pontos em aberto e 99,7% do alcançável", () => {
  const t = somarTotais([
    { kurier: 3947, id: 3256, id_outro: 582, aprox_conf: 15, aprox_nao: 4, fora: 39, nao_consta: 34, nao_capturada: 17 },
  ]);
  const r = indicadores(t, { descartadas: 11, confirmadas: 0 });
  assert.equal(r.capturadas, 3853);
  assert.equal(r.perdas, 10);
  assert.equal(r.baseAlcancavel, 3863);
  assert.equal((r.coberturaAlcancavel! * 100).toFixed(1), "99.7");
  assert.equal((r.coberturaTotal! * 100).toFixed(1), "97.6");
});

test("termo pode sair depois de 10 dias úteis seguidos sem perda real", () => {
  const v = vereditoTermo("GOL LINHAS", uteis(10).map((d) => dia(d)), 10);
  assert.equal(v.situacao, "pode_sair");
  assert.equal(v.diasSemPerda, 10);
});

test("com menos dias observados que o exigido, o termo fica em observação", () => {
  const v = vereditoTermo("SMILES", uteis(8).map((d) => dia(d)), 10);
  assert.equal(v.situacao, "em_observacao");
  assert.equal(v.diasSemPerda, 8);
});

test("perda real dentro dos últimos 10 dias úteis impede a saída", () => {
  const dias = uteis(12).map((d, i) => dia(d, i === 9 ? 2 : 0));
  const v = vereditoTermo("HEINZ", dias, 10);
  assert.equal(v.situacao, "ainda_nao");
  assert.equal(v.perdasNaJanela, 2);
  assert.equal(v.diasSemPerda, 2);
});

test("perda anterior aos 10 dias úteis seguidos não impede a saída", () => {
  const dias = uteis(12).map((d, i) => dia(d, i === 1 ? 1 : 0));
  assert.equal(vereditoTermo("WEBJET", dias, 10).situacao, "pode_sair");
});

test("conferência manual: ruído e mesma publicação deixam de ser perda; perda confirmada continua", () => {
  const item = (categoria: string, conferencia_manual: string | null = null) =>
    ({ lado: "kurier" as const, categoria, conferencia_manual });
  assert.equal(ehPerdaReal(item("nao_capturada")), true);
  assert.equal(ehPerdaReal(item("aproximado_nao_confirmado")), true);
  assert.equal(ehPerdaReal(item("nao_capturada", "ruido_kurier")), false);
  assert.equal(ehPerdaReal(item("nao_capturada", "mesma_publicacao")), false);
  assert.equal(ehPerdaReal(item("nao_capturada", "perda_confirmada")), true);
  assert.equal(ehPerdaReal(item("fora_djen")), false);
  assert.equal(ehPerdaReal(item("termo_nao_consta")), false);
  assert.deepEqual(
    ajustesManuais([item("nao_capturada", "ruido_kurier"), item("nao_capturada", "mesma_publicacao"), item("fora_djen", "ruido_kurier")]),
    { descartadas: 1, confirmadas: 1 },
  );
});

test("vereditos ignoram fim de semana e listam termo desligado como sem base", () => {
  const base = { totais: {}, por_tribunal: [], outro_termo: [], origem: "automatico", atualizado_em: "" };
  const dias: DiaComparacao[] = [
    { ...base, data: "2026-12-18", por_termo: [{ termo: "SMILES", kurier: 5 }], sem_base: [{ termo: "CITIBANK", kurier: 3 }] },
    { ...base, data: "2026-12-19", por_termo: [{ termo: "SMILES", kurier: 1 }], sem_base: [{ termo: "CITIBANK", kurier: 9 }] },
    { ...base, data: "2026-12-21", por_termo: [{ termo: "SMILES", kurier: 2 }], sem_base: [{ termo: "CITIBANK", kurier: 1 }] },
  ];
  const itens = [{ data: "2026-12-21", termo: "SMILES", lado: "kurier" as const, categoria: "nao_capturada", conferencia_manual: null }];
  const v = montarVereditos(dias, itens, 2);
  const smiles = v.find((x) => x.termo === "SMILES")!;
  assert.equal(smiles.diasObservados, 2);
  assert.equal(smiles.situacao, "ainda_nao");
  const citi = v.find((x) => x.termo === "CITIBANK")!;
  assert.equal(citi.situacao, "sem_base");
  assert.equal(citi.kurier, 4);
});

test("período é dividido em fatias de até 7 dias para a atualização", () => {
  assert.deepEqual(fatiarPeriodo("2026-12-17", "2026-12-29"), [
    { de: "2026-12-17", ate: "2026-12-23" },
    { de: "2026-12-24", ate: "2026-12-29" },
  ]);
  assert.deepEqual(ultimosDiasUteis("2026-12-29", 5), ["2026-12-23", "2026-12-24", "2026-12-25", "2026-12-28", "2026-12-29"]);
});

 test("10 dias sem perda e só 19 publicações não liberam termo raro", () => {
  const dias = uteis(10).map((data, i) => ({ ...dia(data), kurier: i === 0 ? 19 : 0 }));
  assert.equal(vereditoTermo("BELANA", dias, 10, 20).situacao, "pouco_movimento");
  dias[0].kurier = 20;
  assert.equal(vereditoTermo("BELANA", dias, 10, 20).situacao, "pode_sair");
  assert.equal(vereditoTermo("BELANA", dias, 10, 21).situacao, "pouco_movimento");
 });
 test("mínimo conta só a janela e perda tem prioridade sobre pouca amostra", () => {
  const dias = uteis(12).map((data, i) => ({ ...dia(data), kurier: i < 2 ? 100 : 0 }));
  assert.equal(vereditoTermo("TAFAMUS", dias, 10, 20).situacao, "pouco_movimento");
  dias[11].perdas = 1;
  assert.equal(vereditoTermo("TAFAMUS", dias, 10, 20).situacao, "ainda_nao");
 });
