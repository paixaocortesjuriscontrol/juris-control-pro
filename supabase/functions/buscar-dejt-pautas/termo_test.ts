import { assert, assertFalse } from "jsr:@std/assert@1";
import { contemTermoInteiro } from "./termo.ts";
Deno.test("TACA casa palavra inteira", () => {
  assert(contemTermoInteiro("recorrido taca s.a.", "taca"));
  assert(contemTermoInteiro("taca", "taca"));
});
Deno.test("TACA não casa dentro de sustentacao/alimentacao", () => {
  assertFalse(contemTermoInteiro("inscricao para sustentacao oral", "taca"));
  assertFalse(contemTermoInteiro("paramineiroca alimentacao ltda", "taca"));
});
Deno.test("expressão com várias palavras", () => {
  assert(contemTermoInteiro("x banco santander brasil s.a.", "banco santander"));
});
