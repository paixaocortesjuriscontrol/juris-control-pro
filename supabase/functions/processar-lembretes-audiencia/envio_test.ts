import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { enviarTelefones, reservarLembrete } from "./envio.ts";

Deno.test("reserva condicional impede duas execuções de enviar o mesmo lembrete", async () => {
  let reservado = false;
  const filtros: Array<[string, unknown]> = [];
  const query: any = {
    eq: (campo: string, valor: unknown) => { filtros.push([campo, valor]); return query; },
    select: async () => {
      if (reservado) return { data: [], error: null };
      reservado = true;
      return { data: [{ id: "lembrete" }], error: null };
    },
  };
  const sb = { from: () => ({ update: () => query }) };
  const resultados = await Promise.all([1, 2].map(() => reservarLembrete(sb, "lembrete", new Date("2027-01-14T17:00:00Z"))));
  assertEquals(resultados.filter(Boolean).length, 1);
  assertEquals(filtros.filter(([campo, valor]) => campo === "enviado" && valor === false).length, 2);
});
Deno.test("erro de reserva não autoriza envio", async () => {
  const query: any = { eq: () => query, select: async () => ({ data: null, error: new Error("reserva indisponível") }) };
  await assertRejects(() => reservarLembrete({ from: () => ({ update: () => query }) }, "l", new Date()), Error);
});
Deno.test("falha de WhatsApp conta como zero entregas, sem chamada real", async () => {
  assertEquals(await enviarTelefones(["telefone-ficticio"], async () => { throw new Error("rede"); }), 0);
  assertEquals(await enviarTelefones(["telefone-ficticio"], async () => false), 0);
});
Deno.test("falha de um destinatário não impede outro; entregas parciais são preservadas", async () => {
  const chamadas: string[] = [];
  const resultado = await enviarTelefones(["ficticio-a", "ficticio-b"], async (t) => {
    chamadas.push(t);
    if (t === "ficticio-a") throw new Error("rede");
    return true;
  });
  assertEquals(chamadas, ["ficticio-a", "ficticio-b"]);
  assertEquals(resultado, 1);
});
Deno.test("nenhum destinatário autorizado resulta em zero chamadas", async () => {
  let chamadas = 0;
  assertEquals(await enviarTelefones([], async () => { chamadas++; return true; }), 0);
  assertEquals(chamadas, 0);
});