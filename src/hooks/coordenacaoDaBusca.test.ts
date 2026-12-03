import { test } from "node:test";
import assert from "node:assert/strict";
import { coordenacaoDaBusca } from "./useProcessosPaginados";

test("com texto de busca ignora a coordenação selecionada", () => {
  assert.equal(coordenacaoDaBusca({ search: "0000524-17", coordenacao_id: "abc" }), null);
});
test("sem busca mantém o filtro de coordenação", () => {
  assert.equal(coordenacaoDaBusca({ search: "", coordenacao_id: "abc" }), "abc");
});
