import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import {
  formatarBuscaProcessoAoSair,
  formatarBuscaProcessoDigitacao,
  placeholderNumeroProcesso,
  variantesBuscaNumeroProcesso,
} from "./tipoProcessoNumero";

describe("tipo e número do processo nas atividades", () => {
  it("Judicial aplica a máscara CNJ durante a digitação e ao sair", () => {
    assert.equal(formatarBuscaProcessoDigitacao("0000264092025", "judicial"), "0000264-09.2025");
    assert.equal(
      formatarBuscaProcessoAoSair("00002640920255100011", "judicial"),
      "0000264-09.2025.5.10.0011",
    );
  });

  it("Judicial continua permitindo pesquisar pelo nome da parte", () => {
    assert.equal(formatarBuscaProcessoDigitacao("Banco Santander", "judicial"), "Banco Santander");
    assert.equal(formatarBuscaProcessoAoSair("Banco Santander", "judicial"), "Banco Santander");
  });

  it("Administrativo preserva barras e oferece busca pelo número original e pelos dígitos", () => {
    const numero = "14152.127256/2023-39";
    assert.equal(formatarBuscaProcessoDigitacao(numero, "administrativo"), numero);
    assert.equal(formatarBuscaProcessoAoSair(numero, "administrativo"), numero);
    assert.deepEqual(variantesBuscaNumeroProcesso(numero, "administrativo"), [numero, "14152127256202339"]);
    assert.equal(placeholderNumeroProcesso("administrativo"), numero);
  });

  it("Outro preserva letras e sinais sem reduzir a busca aos dígitos", () => {
    const numero = "PROC-ABC/2026-01";
    assert.equal(formatarBuscaProcessoDigitacao(numero, "outro"), numero);
    assert.equal(formatarBuscaProcessoAoSair(numero, "outro"), numero);
    assert.deepEqual(variantesBuscaNumeroProcesso(numero, "outro"), [numero]);
  });
});
