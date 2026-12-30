import { test } from "node:test";
import assert from "node:assert/strict";
import { DOCUMENTOS_POR_PAGINA, filtroBuscaDocumentos, intervaloPaginaDocumentos, termoBuscaDocumentos } from "./documentosBusca";

test("cada página pede 50 documentos e mais um, nunca a tabela inteira", () => {
  assert.equal(DOCUMENTOS_POR_PAGINA, 50);
  assert.deepEqual(intervaloPaginaDocumentos(0), [0, 50]);
  assert.deepEqual(intervaloPaginaDocumentos(2), [100, 150]);
  assert.deepEqual(intervaloPaginaDocumentos(-1), [0, 50]);
});

test("texto da busca não quebra o filtro", () => {
  assert.equal(termoBuscaDocumentos("  contrato (v2), 100%  "), "contrato v2 100");
  assert.equal(termoBuscaDocumentos(""), "");
});

test("busca cobre nome, processo e quem cadastrou", () => {
  assert.equal(filtroBuscaDocumentos("ata", [], []), "nome.ilike.%ata%");
  assert.equal(
    filtroBuscaDocumentos("ata", ["p1", "p2"], ["u1"]),
    "nome.ilike.%ata%,processo_id.in.(p1,p2),uploaded_by.in.(u1)",
  );
});
