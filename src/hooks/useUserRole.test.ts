import { test } from "node:test";
import assert from "node:assert/strict";
import { ehCoordenadorPorRoleOuCargo } from "./coordenadorPorCargo";

test("advogado com cargo Coordenador na coordenação é coordenador", () => {
  assert.equal(ehCoordenadorPorRoleOuCargo("advogado", ["coordenador"]), true);
});
test("advogado sem cargo de gestão não é coordenador", () => {
  assert.equal(ehCoordenadorPorRoleOuCargo("advogado", ["advogado"]), false);
});
test("perfil geral coordenador vale sem cargo", () => {
  assert.equal(ehCoordenadorPorRoleOuCargo("coordenador", []), true);
});
test("assistente coordenador pode acessar a área de gestão de assuntos", () => {
  assert.equal(ehCoordenadorPorRoleOuCargo("assistente_coordenador", []), true);
  assert.equal(ehCoordenadorPorRoleOuCargo("advogado", ["Assistente Coordenador"]), true);
});
