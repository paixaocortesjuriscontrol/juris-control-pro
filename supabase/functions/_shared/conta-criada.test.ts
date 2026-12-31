import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { deveLiberarContaRecemCriada } from "./conta-criada.ts";

const agora = Date.parse("2026-12-31T22:00:00Z");

Deno.test("conta sem perfil criada há 2 minutos é liberada pelo administrador", () => {
  assertEquals(deveLiberarContaRecemCriada("2026-12-31T21:58:00Z", false, agora), true);
});
Deno.test("conta antiga sem perfil não é ativada ao ser editada", () => {
  assertEquals(deveLiberarContaRecemCriada("2026-12-21T13:24:00Z", false, agora), false);
});
Deno.test("conta que já tem perfil não é alterada", () => {
  assertEquals(deveLiberarContaRecemCriada("2026-12-31T21:59:00Z", true, agora), false);
});
Deno.test("data ausente ou inválida não libera", () => {
  assertEquals(deveLiberarContaRecemCriada(null, false, agora), false);
  assertEquals(deveLiberarContaRecemCriada("x", false, agora), false);
});
