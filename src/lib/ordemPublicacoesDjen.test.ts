import { test } from "node:test";
import { strict as assert } from "node:assert";
import { normalizarOrdemDjen, OPCOES_ORDEM_DJEN } from "./ordemPublicacoesDjen";

test("padrão é capturadas mais recentes", () => {
  assert.equal(normalizarOrdemDjen(undefined), "captura_desc");
  assert.equal(normalizarOrdemDjen("qualquer"), "captura_desc");
});
test("aceita as opções pedidas, incluindo número do processo", () => {
  assert.equal(normalizarOrdemDjen("processo"), "processo");
  assert.deepEqual(OPCOES_ORDEM_DJEN.map((o) => o.value),
    ["captura_desc", "captura_asc", "disp_desc", "disp_asc", "pub_desc", "pub_asc", "processo"]);
});
