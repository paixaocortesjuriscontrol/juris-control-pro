import { test } from "node:test";
import assert from "node:assert/strict";
import { isPrazoDefesa, contarDefesas, camposMarcacaoDefesa } from "./prazoDefesa";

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