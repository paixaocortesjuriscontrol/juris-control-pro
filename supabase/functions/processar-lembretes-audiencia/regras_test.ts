import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { decidirLembrete } from "./regras.ts";

const AUD = "2027-01-15T17:00:00Z"; // 14:00 de Brasília
const em = (iso: string) => Date.parse(iso);

Deno.test("na hora: 1 dia antes, 1 hora antes e 15 minutos antes são enviados", () => {
  assertEquals(decidirLembrete(em("2027-01-14T17:00:30Z"), AUD, 1440, "pendente"), "enviar");
  assertEquals(decidirLembrete(em("2027-01-15T16:01:00Z"), AUD, 60, "confirmado"), "enviar");
  assertEquals(decidirLembrete(em("2027-01-15T16:46:00Z"), AUD, 15, "pendente"), "enviar");
});

Deno.test("antes da hora aguarda, sem encerrar", () => {
  assertEquals(decidirLembrete(em("2027-01-14T16:59:00Z"), AUD, 1440, "pendente"), "aguardar");
});

Deno.test("mais de 30 minutos de atraso encerra sem enviar", () => {
  assertEquals(decidirLembrete(em("2027-01-14T17:30:00Z"), AUD, 1440, "pendente"), "enviar");
  assertEquals(decidirLembrete(em("2027-01-14T17:31:00Z"), AUD, 1440, "pendente"), "encerrar");
});

Deno.test("audiência que já começou nunca recebe lembrete", () => {
  assertEquals(decidirLembrete(em("2027-01-15T17:00:00Z"), AUD, 15, "pendente"), "encerrar");
  assertEquals(decidirLembrete(em("2027-01-15T17:20:00Z"), AUD, 60, "pendente"), "encerrar");
});

Deno.test("audiência cancelada, concluída, tratada ou reagendada encerra sem enviar", () => {
  for (const s of ["cancelado", "concluido", "tratado", "reagendado", "cancelado_oculto", null]) {
    assertEquals(decidirLembrete(em("2027-01-15T16:01:00Z"), AUD, 60, s), "encerrar");
  }
});

Deno.test("data inválida encerra sem enviar", () => {
  assertEquals(decidirLembrete(em("2027-01-15T16:01:00Z"), "data-invalida", 60, "pendente"), "encerrar");
});
