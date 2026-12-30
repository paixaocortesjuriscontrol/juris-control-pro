import { test } from "node:test";
import assert from "node:assert/strict";
import { DOCUMENTOS_POR_PAGINA, condicaoTipoDocumento, filtroBuscaDocumentos, intervaloPaginaDocumentos, rotuloTipoDocumento, termoBuscaDocumentos } from "./documentosBusca";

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


test("filtro de tipo usa os formatos realmente gravados", () => {
  assert.deepEqual(condicaoTipoDocumento("pdf"), { operacao: "in", valores: ["application/pdf"] });
  assert.deepEqual(condicaoTipoDocumento("word"), {
    operacao: "in",
    valores: ["application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  });
  assert.deepEqual(condicaoTipoDocumento("imagem"), { operacao: "in", valores: ["image/png", "image/jpeg", "image/jpg"] });
  assert.deepEqual(condicaoTipoDocumento("all"), { operacao: "nenhuma" });
});

test("sem tipo e outros são filtros diferentes", () => {
  assert.deepEqual(condicaoTipoDocumento("sem_tipo"), { operacao: "is" });
  const outros = condicaoTipoDocumento("outros");
  assert.equal(outros.operacao, "notIn");
  assert.ok(outros.valores.includes("application/pdf"));
  assert.ok(outros.valores.includes("image/png"));
});

test("tipos técnicos aparecem com nomes compreensíveis", () => {
  assert.equal(rotuloTipoDocumento("application/pdf"), "PDF");
  assert.equal(rotuloTipoDocumento("application/msword"), "Word");
  assert.equal(rotuloTipoDocumento("image/png"), "Imagem PNG");
  assert.equal(rotuloTipoDocumento(null), "Sem tipo");
  assert.equal(rotuloTipoDocumento("peticao"), "Petição");
});
