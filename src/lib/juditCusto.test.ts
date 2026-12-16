import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { custoConsultaJudit } from "./juditCusto";

describe("custo da consulta Judit", () => {
  it("consulta comum mantém o valor da tabela", () => {
    assert.equal(custoConsultaJudit(0.25, false), 0.25);
  });
  it("busca em tribunais superiores custa 30% a mais", () => {
    assert.equal(custoConsultaJudit(0.25, true), 0.325);
    assert.equal(custoConsultaJudit(3.75, true), 4.875);
  });
});
