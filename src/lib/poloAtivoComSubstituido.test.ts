import { test } from "node:test";
import assert from "node:assert/strict";
import { poloAtivoComSubstituido } from "./poloAtivoComSubstituido";

test("mantém o sindicato e acrescenta a pessoa substituída", () => {
  assert.equal(poloAtivoComSubstituido("Sindicato Nacional dos Aeroviários", "ALLYSSON DE SOUZA JUNIOR"), "Sindicato Nacional dos Aeroviários (substituído: ALLYSSON DE SOUZA JUNIOR)");
});
test("não repete o mesmo nome com diferenças de caixa, acentos e espaços", () => {
  assert.equal(poloAtivoComSubstituido("José Carlos Ferreira", " JOSE  CARLOS FERREIRA "), "José Carlos Ferreira");
});
test("não repete sindicato já presente no polo", () => {
  assert.equal(poloAtivoComSubstituido("SINDICATO NACIONAL DOS AEROVIARIOS / PARTE OCULTADA", "Sindicato Nacional dos Aeroviários"), "SINDICATO NACIONAL DOS AEROVIARIOS / PARTE OCULTADA");
});
test("polo já complementado permanece igual", () => {
  const polo = "S. N. A. (substituído: João Silva)";
  assert.equal(poloAtivoComSubstituido(polo, "JOAO SILVA"), polo);
});
test("sem substituído mantém o polo original", () => {
  assert.equal(poloAtivoComSubstituido(" Sindicato ", " "), "Sindicato");
  assert.equal(poloAtivoComSubstituido("Sindicato", null), "Sindicato");
});
test("polo vazio mostra a pessoa conhecida, sem inventar sindicato", () => {
  assert.equal(poloAtivoComSubstituido(null, "João Silva"), "João Silva");
  assert.equal(poloAtivoComSubstituido(null, null), "");
});
test("nome parcialmente parecido não omite outra pessoa", () => {
  assert.equal(poloAtivoComSubstituido("Joana Silva", "Ana Silva"), "Joana Silva (substituído: Ana Silva)");
});
