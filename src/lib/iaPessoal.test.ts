import { test } from "node:test";
import { strict as assert } from "node:assert";
import { ehFalhaIaPessoal, rotuloIaEmUso } from "./iaPessoal";

test("sem IA pessoal, ou com ela desligada, responde o Gemini do escritório", () => {
  assert.equal(rotuloIaEmUso(null), "Gemini do escritório");
  assert.equal(rotuloIaEmUso({ configurada: false, ativo: false }), "Gemini do escritório");
  assert.equal(rotuloIaEmUso({ configurada: true, ativo: false, fornecedor: "openai" }), "Gemini do escritório");
});

test("a IA pessoal só aparece quando está ativa", () => {
  assert.equal(rotuloIaEmUso({ configurada: true, ativo: true, fornecedor: "anthropic" }), "Sua IA pessoal: Claude");
});

test("reconhece a falha vinda da IA pessoal", () => {
  assert.equal(ehFalhaIaPessoal("Sua IA pessoal (OpenAI) recusou a chave."), true);
  assert.equal(ehFalhaIaPessoal("A IA não respondeu agora."), false);
});
