import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { carregarConfigsUsuarios, resolverConfig } from "../_shared/config-notificacoes.ts";
import { carregarTelefonesPermitidos, selecionarTelefones } from "./preferencias.ts";

const pessoas = [{ id: "a", telefone: "(11) 99999-1234" }];
const instante = (hora: number) => new Date(`2027-01-14T${String(hora + 3).padStart(2, "0")}:00:00Z`);
async function configs(rows: any[]) {
  return await carregarConfigsUsuarios({ from: () => ({ select: () => ({ in: async () => ({ data: rows, error: null }) }) }) }, ["a", "b"]);
}
Deno.test("sem preferência segue WhatsApp ligado das 8h às 20h de Brasília", async () => {
  const c = await configs([]);
  assertEquals(selecionarTelefones(pessoas, c, "coord", instante(8)).telefones, ["5511999991234"]);
  assertEquals(selecionarTelefones(pessoas, c, "coord", instante(19)).telefones.length, 1);
  assertEquals(selecionarTelefones(pessoas, c, "coord", instante(7)).motivo, "preferencia");
  assertEquals(selecionarTelefones(pessoas, c, "coord", instante(20)).motivo, "preferencia");
});
Deno.test("WhatsApp desligado bloqueia mesmo com outros canais ligados", async () => {
  const c = await configs([{ usuario_id: "a", canal_whatsapp: false, canal_email: true }]);
  assertEquals(selecionarTelefones(pessoas, c, "coord", instante(14)), { telefones: [], motivo: "preferencia" });
});
Deno.test("coordenação desligada não recebe lembrete", async () => {
  const c = await configs([{ usuario_id: "a", coordenacao_id: "coord", ativo: false }]);
  assertEquals(selecionarTelefones(pessoas, c, "coord", instante(14)).motivo, "preferencia");
});
Deno.test("personalização supera padrão e outras coordenações usam padrão", async () => {
  const c = await configs([{ usuario_id: "a", canal_whatsapp: false }, { usuario_id: "a", coordenacao_id: "coord", canal_whatsapp: true }]);
  assertEquals(selecionarTelefones(pessoas, c, "coord", instante(14)).telefones.length, 1);
  assertEquals(selecionarTelefones(pessoas, c, "outra", instante(14)).motivo, "preferencia");
  assertEquals(selecionarTelefones(pessoas, c, null, instante(14)).motivo, "preferencia");
});
Deno.test("janela personalizada inclui início e exclui fim", async () => {
  const c = await configs([{ usuario_id: "a", janela_hora_inicio: 10, janela_hora_fim: 12 }]);
  assertEquals(selecionarTelefones(pessoas, c, null, instante(9)).motivo, "preferencia");
  assertEquals(selecionarTelefones(pessoas, c, null, instante(10)).telefones.length, 1);
  assertEquals(selecionarTelefones(pessoas, c, null, instante(12)).motivo, "preferencia");
});
Deno.test("número compartilhado normalizado é bloqueado se um destinatário bloqueou", async () => {
  const c = await configs([{ usuario_id: "b", canal_whatsapp: false }]);
  const ps = [...pessoas, { id: "b", telefone: "+55 11 99999-1234" }];
  assertEquals(selecionarTelefones(ps, c, "coord", instante(14)), { telefones: [], motivo: "preferencia" });
});
Deno.test("número compartilhado autorizado só recebe uma vez", async () => {
  const c = await configs([]);
  const ps = [...pessoas, { id: "b", telefone: "+55 11 99999-1234" }];
  assertEquals(selecionarTelefones(ps, c, "coord", instante(14)).telefones, ["5511999991234"]);
});
Deno.test("telefone ausente ou inválido é distinto de bloqueio por preferência", async () => {
  const c = await configs([]);
  assertEquals(selecionarTelefones([{ id: "a", telefone: "123" }], c, "coord", instante(14)).motivo, "sem_telefone");
});
Deno.test("erro de preferências impede prosseguir até leitura de telefones", async () => {
  let leiturasPerfis = 0;
  const sb = { from: (t: string) => {
    if (t === "profiles") leiturasPerfis++;
    return { select: () => ({ in: async () => ({ data: null, error: new Error("leitura indisponível") }) }) };
  } };
  await assertRejects(() => carregarTelefonesPermitidos(sb, ["a"], "coord", instante(14)), Error, "leitura indisponível");
  assertEquals(leiturasPerfis, 0);
});
Deno.test("sem destinatários não simula falha de canal ou bloqueio individual", async () => {
  assertEquals(await carregarTelefonesPermitidos({}, [], "coord", instante(14)), { telefones: [], motivo: "sem_destinatarios" });
});
Deno.test("resolvedor compartilhado mantém desativação geral e específica", async () => {
  const c = await configs([{ usuario_id: "a", ativo: false }, { usuario_id: "a", coordenacao_id: "coord", ativo: true }]);
  assertEquals(resolverConfig(c, "a", "outra"), null);
  assertEquals(resolverConfig(c, "a", "coord")?.ativo, true);
  assertEquals(resolverConfig(c, "desconhecido", "coord"), undefined);
});
Deno.test("janela das 7h até meia-noite permite o dia e exclui meia-noite", async () => {
  const c = await configs([{ usuario_id: "a", janela_hora_inicio: 7, janela_hora_fim: 0 }]);
  assertEquals(selecionarTelefones(pessoas, c, null, instante(7)).telefones.length, 1);
  assertEquals(selecionarTelefones(pessoas, c, null, new Date("2027-01-15T02:00:00Z")).telefones.length, 1);
  assertEquals(selecionarTelefones(pessoas, c, null, instante(0)).motivo, "preferencia");
  assertEquals(selecionarTelefones(pessoas, c, null, instante(6)).motivo, "preferencia");
});
Deno.test("janela das 22h às 6h atravessa meia-noite sem bloquear a noite inteira", async () => {
  const c = await configs([{ usuario_id: "a", janela_hora_inicio: 22, janela_hora_fim: 6 }]);
  for (const iso of ["2027-01-15T01:00:00Z", "2027-01-15T02:00:00Z", "2027-01-15T03:00:00Z", "2027-01-15T08:00:00Z"]) {
    assertEquals(selecionarTelefones(pessoas, c, null, new Date(iso)).telefones.length, 1);
  }
  assertEquals(selecionarTelefones(pessoas, c, null, instante(6)).motivo, "preferencia");
  assertEquals(selecionarTelefones(pessoas, c, null, instante(14)).motivo, "preferencia");
});