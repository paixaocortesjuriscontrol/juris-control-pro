import { test } from "node:test";
import assert from "node:assert/strict";
import { isPrazoDefesa, contarDefesas, camposMarcacaoDefesa, tituloContemDefesa, tiposConsultaExportacao, itemCasaTiposExportacao } from "./prazoDefesa";

test("digitar a palavra defesa reconhece início, meio, fim e pontuação sem distinguir maiúsculas", () => {
  for (const titulo of ["DEFESA prévia", "Prazo de DeFeSa para audiência", "APRESENTAR DEFESA", "(defesa)", "defesa: documentos", "Apresentar-defesa"]) {
    assert.equal(tituloContemDefesa(titulo), true, titulo);
  }
});

test("títulos sem a palavra inteira defesa não ativam a marcação", () => {
  for (const titulo of ["", "Apresentar documentos", "defesas", "defesante", "autodefesa", "prédefesa", "defesa2", "defesa_" ]) {
    assert.equal(tituloContemDefesa(titulo), false, titulo);
  }
});

test("Defesas inclui somente prazo marcado, sem depender do título ou do processo", () => {
  const defesa = { id: "defesa", tipo: "prazo", eh_defesa: true, titulo: "Solicitar documentos", processo_id: "caso" };
  const comum = { id: "comum", tipo: "prazo", eh_defesa: false, titulo: "Apresentar defesa", processo_id: "caso" };
  assert.deepEqual([defesa, comum].filter(isPrazoDefesa).map(i => i.id), ["defesa"]);
});

test("não presume Defesa em registros antigos ou em outros tipos", () => {
  assert.equal(isPrazoDefesa({ tipo: "prazo" }), false);
  assert.equal(isPrazoDefesa({ tipo: "evento", eh_defesa: true }), false);
  assert.equal(isPrazoDefesa({ tipo_tarefa: "ATA", eh_defesa: true }), false);
});

test("Defesa mantém o tipo prazo e conta uma vez no recorte já filtrado", () => {
  const itens = [{ tipo: "prazo", eh_defesa: true }, { tipo: "prazo", eh_defesa: false }];
  assert.equal(contarDefesas(itens), 1);
  assert.equal(itens.filter(i => i.tipo === "prazo").length, 2);
  assert.equal(itens.length, 2);
});

test("marcar e desmarcar salva apenas o indicador, sem mudar datas ou vínculos", () => {
  assert.deepEqual(camposMarcacaoDefesa(true, false), { eh_defesa: true });
  assert.deepEqual(camposMarcacaoDefesa(false, true), { eh_defesa: false });
  assert.deepEqual(camposMarcacaoDefesa(true, true), {});
  assert.deepEqual(camposMarcacaoDefesa(false), { eh_defesa: false });
});

const itensExportacao = [
  { id: "defesa", tipo: "prazo", eh_defesa: true },
  { id: "comum", tipo: "prazo", eh_defesa: false },
  { id: "evento", tipo: "evento", eh_defesa: false },
];
for (const [tipos, esperado] of [
  [["defesa"], ["defesa"]],
  [["prazo"], ["defesa", "comum"]],
  [["prazo", "defesa"], ["defesa", "comum"]],
  [["defesa", "evento"], ["defesa", "evento"]],
  [[], ["defesa", "comum", "evento"]],
] as [string[], string[]][]) {
  test(`exportação ${tipos.join(" + ") || "todos"} respeita o recorte sem duplicar`, () => {
    assert.deepEqual(itensExportacao.filter(i => itemCasaTiposExportacao(i, i.tipo, tipos)).map(i => i.id), esperado);
  });
}
test("consulta Defesas como prazo e remove tipos repetidos", () => {
  assert.deepEqual(tiposConsultaExportacao(["defesa"]), ["prazo"]);
  assert.deepEqual(tiposConsultaExportacao(["prazo", "defesa", "evento"]), ["prazo", "evento"]);
});