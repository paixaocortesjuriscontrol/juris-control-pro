import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import {
  indicadorBuscaLigado,
  mesclarPublicacoesProcesso,
  numeroCnjParaBusca,
  planejarCadastroBusca,
  tribunalSugeridoDoCnj,
} from "./buscaDjenProcesso";

const busca = (p: Partial<any>) => ({ id: "b1", coordenacao_id: "c1", ativo: true, arquivado: false, tribunais: ["TST"], ...p });

describe("busca por processo no DJEN Termos", () => {
  it("só aceita número CNJ completo e grava no formato do DJEN Termos", () => {
    assert.equal(numeroCnjParaBusca("00671011520248190000"), "0067101-15.2024.8.19.0000");
    assert.equal(numeroCnjParaBusca("001343.2026.23.000/4"), null);
  });

  it("sugere o tribunal de origem pelo número", () => {
    assert.equal(tribunalSugeridoDoCnj("0067101-15.2024.8.19.0000"), "TJRJ");
    assert.equal(tribunalSugeridoDoCnj("0001095-15.2025.5.23.0005"), "TRT23");
    assert.equal(tribunalSugeridoDoCnj("0001095-15.2025.5.00.0000"), "TST");
    assert.equal(tribunalSugeridoDoCnj("0001095-15.2025.4.01.0005"), "TRF1");
  });

  it("indicador fica ligado só com busca ativa e não arquivada", () => {
    assert.equal(indicadorBuscaLigado([]), false);
    assert.equal(indicadorBuscaLigado([busca({ ativo: false })]), false);
    assert.equal(indicadorBuscaLigado([busca({ arquivado: true })]), false);
    assert.equal(indicadorBuscaLigado([busca({ ativo: false }), busca({ id: "b2" })]), true);
  });

  it("não repete a busca na mesma coordenação: junta tribunais e religa", () => {
    assert.deepEqual(planejarCadastroBusca([], "c1", ["TST", "TST"]), { acao: "criar", tribunais: ["TST"] });
    assert.deepEqual(planejarCadastroBusca([busca({ ativo: false })], "c1", ["STJ"]), {
      acao: "atualizar", id: "b1", tribunais: ["TST", "STJ"], religar: true,
    });
    assert.deepEqual(planejarCadastroBusca([busca({})], "c2", ["STJ"]), { acao: "criar", tribunais: ["STJ"] });
    assert.deepEqual(planejarCadastroBusca([busca({ arquivado: true, ativo: false })], "c1", ["STJ"]), { acao: "arquivada", id: "b1" });
  });

  it("junta as publicações das buscas às da ficha sem repetir", () => {
    const r = mesclarPublicacoesProcesso(
      [{ id: "a", id_djen: "1", data_publicacao: "2026-12-01" }],
      [
        { id: "b", id_djen: "1", data_publicacao: "2026-12-01" },
        { id: "c", id_djen: "2", data_publicacao: "2026-12-10" },
      ],
    );
    assert.deepEqual(r.map((p) => [p.id, p.origem_tabela]), [["c", "termo"], ["a", "processo"]]);
  });
});
