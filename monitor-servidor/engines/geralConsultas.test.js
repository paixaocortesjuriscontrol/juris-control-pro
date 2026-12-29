const test = require("node:test");
const assert = require("node:assert/strict");
const { consultasExtrasGeral } = require("./geralConsultas");

test("Busca Geral consulta o DJEN também por advogado e por parte", () => {
  const r = consultasExtrasGeral({ tipo: "geral", termo_busca: "OSMAR MENDES PAIXÃO CORTES" });
  assert.deepEqual(r.map((c) => [c.campo, c.valor]), [
    ["nomeAdvogado", "OSMAR MENDES PAIXAO CORTES"],
    ["nomeParte", "OSMAR MENDES PAIXAO CORTES"],
  ]);
});

test("variações do termo também são consultadas, sem repetir a mesma", () => {
  const r = consultasExtrasGeral({
    tipo: "geral",
    termo_busca: "Osmar Mendes Paixão Côrtes",
    termos_or: ["OSMAR MENDES PAIXAO CORTES", "OSMAR PAIXAO CORTES"],
  });
  assert.deepEqual(r.map((c) => `${c.campo}=${c.valor}`), [
    "nomeAdvogado=Osmar Mendes Paixao Cortes",
    "nomeParte=Osmar Mendes Paixao Cortes",
    "nomeAdvogado=OSMAR PAIXAO CORTES",
    "nomeParte=OSMAR PAIXAO CORTES",
  ]);
});

test("termo que é número de processo consulta por processo, não por nome", () => {
  const r = consultasExtrasGeral({ tipo: "geral", termo_busca: "0001823-46.2026.5.10.0017" });
  assert.deepEqual(r, [{ campo: "numeroProcesso", valor: "00018234620265100017", termo: "0001823-46.2026.5.10.0017" }]);
});

test("buscas por Parte, Advogado e Palavra-chave continuam com uma consulta só", () => {
  for (const tipo of ["parte", "advogado", "palavra-chave", "processo", "nome"]) {
    assert.deepEqual(consultasExtrasGeral({ tipo, termo_busca: "BANCO SANTANDER" }), []);
  }
});

test("termo composto usa a parte mais longa e ignora o trecho de OAB", () => {
  const r = consultasExtrasGeral({ tipo: "geral", termo_busca: "GOL + GOL LINHAS AEREAS + OAB DF 15553" });
  assert.deepEqual(r.map((c) => c.valor), ["GOL LINHAS AEREAS", "GOL LINHAS AEREAS"]);
});
