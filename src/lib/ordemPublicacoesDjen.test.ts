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

import { ordenarPublicacoesDjen } from "./ordemPublicacoesDjen";
test("ordena por captura mais antiga e por número do processo", () => {
  const l = [
    { id: "a", created_at: "2026-12-07T10:00:00Z", processo_numero: "0011536-25.2023.5.18.0018" },
    { id: "b", created_at: "2026-12-05T10:00:00Z", processo_numero: "0000453-94.2015.5.09.0130" },
  ];
  assert.deepEqual(ordenarPublicacoesDjen(l, "captura_asc").map((x) => x.id), ["b", "a"]);
  assert.deepEqual(ordenarPublicacoesDjen(l, "processo").map((x) => x.id), ["b", "a"]);
});
