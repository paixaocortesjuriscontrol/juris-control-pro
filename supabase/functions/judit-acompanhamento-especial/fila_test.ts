import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  classificarFalha,
  decidirConsulta,
  deveCederRodada,
  diasUteisEntre,
  estaAtrasado,
  limiteDiasUteis,
  periodoDaHora,
  tentativasAposConsulta,
} from "./fila.ts";

// Horário de Brasília → instante (BRT = UTC-3). 16/12/2026 é quarta-feira.
const brt = (dia: string, hora: string) => new Date(`${dia}T${hora}:00-03:00`);
const base = {
  automatico: true,
  freq: 1,
  slot: 10,
  agora: brt("2026-12-16", "11:03"),
  ultimaChecagem: null as string | null,
  ultimaTentativa: null as string | null,
  tentativasDia: 0,
  ultimaFalha: null as string | null,
};
const iso = (dia: string, hora: string) => brt(dia, hora).toISOString();

Deno.test("verificado às 11h não é consultado de novo às 11h03", () => {
  const r = decidirConsulta({ ...base, ultimaChecagem: iso("2026-12-16", "11:00"), ultimaTentativa: iso("2026-12-16", "11:00") });
  assertEquals(r, { consultar: false, motivo: "ja-rodou-neste-slot" });
  assertEquals(periodoDaHora(13), 10);
});

Deno.test("uma vez por dia não roda às 14h nem às 18h depois de verificado", () => {
  const chec = iso("2026-12-16", "10:05");
  for (const [slot, hora] of [[14, "14:00"], [18, "18:00"]] as const) {
    const r = decidirConsulta({ ...base, slot, agora: brt("2026-12-16", hora), ultimaChecagem: chec, ultimaTentativa: chec });
    assertEquals(r, { consultar: false, motivo: "slot-fora-da-freq" });
  }
});

Deno.test("duas e três vezes por dia rodam só nos seus períodos", () => {
  const chec = iso("2026-12-16", "10:05");
  const em = (freq: number, slot: number, hora: string) =>
    decidirConsulta({ ...base, freq, slot, agora: brt("2026-12-16", hora), ultimaChecagem: chec, ultimaTentativa: chec }).consultar;
  assertEquals(em(3, 14, "14:00"), true);
  assertEquals(em(2, 14, "14:00"), false);
  assertEquals(em(2, 18, "18:00"), true);
  assertEquals(em(3, 18, "18:00"), true);
});

Deno.test("quem ainda não foi verificado hoje é alcançado em período posterior", () => {
  const r = decidirConsulta({ ...base, slot: 18, agora: brt("2026-12-16", "18:30"), ultimaChecagem: iso("2026-11-26", "10:10") });
  assertEquals(r.consultar, true);
});

Deno.test("sem dados na Judit: uma tentativa por dia", () => {
  const falha = { ultimaTentativa: iso("2026-12-16", "10:00"), tentativasDia: 1, ultimaFalha: "sem_dados" };
  assertEquals(decidirConsulta({ ...base, ...falha, agora: brt("2026-12-16", "10:03") }), { consultar: false, motivo: "sem-dados-hoje" });
  assertEquals(decidirConsulta({ ...base, ...falha, slot: 18, agora: brt("2026-12-16", "19:00") }).consultar, false);
  // Recém-marcado segue diário: tenta de novo no dia seguinte.
  assertEquals(
    decidirConsulta({ ...base, ...falha, ativadoEm: iso("2026-12-15", "09:00"), agora: brt("2026-12-17", "10:00") }).consultar,
    true,
  );
});

Deno.test("falha passageira: espera 1 hora e para na terceira tentativa", () => {
  const falha = { ultimaTentativa: iso("2026-12-16", "10:00"), tentativasDia: 1, ultimaFalha: "passageira" };
  assertEquals(decidirConsulta({ ...base, ...falha, agora: brt("2026-12-16", "10:30") }), { consultar: false, motivo: "aguardando-nova-tentativa" });
  assertEquals(decidirConsulta({ ...base, ...falha, agora: brt("2026-12-16", "11:01") }).consultar, true);
  assertEquals(
    decidirConsulta({ ...base, ...falha, tentativasDia: 3, ultimaTentativa: iso("2026-12-16", "12:10"), slot: 14, agora: brt("2026-12-16", "15:00") }),
    { consultar: false, motivo: "limite-tentativas-dia" },
  );
});

Deno.test("acionamento manual sempre consulta", () => {
  const r = decidirConsulta({ ...base, automatico: false, ultimaTentativa: iso("2026-12-16", "11:00"), tentativasDia: 1, ultimaFalha: "sem_dados" });
  assertEquals(r, { consultar: true });
});

Deno.test("classificação da falha e contador do dia", () => {
  assertEquals(classificarFalha("sem dados na Judit (busca nova e cópia vazias)"), "sem_dados");
  assertEquals(classificarFalha('{"error":{"message":"Invalid tribunal in CNJ code: 341"}}'), "sem_dados");
  assertEquals(classificarFalha("timeout"), "passageira");
  assertEquals(tentativasAposConsulta(iso("2026-12-16", "10:00"), 1, brt("2026-12-16", "11:01")), 2);
  assertEquals(tentativasAposConsulta(iso("2026-12-16", "10:00"), 3, brt("2026-12-17", "10:00")), 1);
  assertEquals(tentativasAposConsulta(null, 0, brt("2026-12-17", "10:00")), 1);
});

Deno.test("atraso conta dias úteis, pulando o fim de semana", () => {
  // Segunda 14/12/2026 às 18h, 2 dias úteis antes = quinta 10/12 00h BRT
  const limite = limiteDiasUteis(brt("2026-12-14", "18:00"), 2);
  assertEquals(limite.toISOString(), "2026-12-10T03:00:00.000Z");
  assertEquals(estaAtrasado({ acompanhamento_ultima_checagem_em: iso("2026-12-09", "10:10") }, limite), true);
  assertEquals(estaAtrasado({ acompanhamento_ultima_checagem_em: iso("2026-12-11", "10:10") }, limite), false);
  assertEquals(estaAtrasado({ acompanhamento_ultima_checagem_em: null, acompanhamento_ativado_em: iso("2026-12-14", "09:00") }, limite), false);
});

// ── Economia: parado há mais de 5 dias úteis → a cada 2 dias úteis ──────────
// 16/12/2026 é quarta; 15/12 terça; 14/12 segunda; 11/12 sexta; 08/12 terça.
const parado = { ...base, ultimoStep: iso("2026-11-10", "09:00"), ativadoEm: iso("2026-10-01", "09:00") };

Deno.test("movimentou ontem: consulta hoje mesmo tendo sido verificado ontem", () => {
  const r = decidirConsulta({ ...parado, ultimoStep: iso("2026-12-15", "15:00"), ultimaChecagem: iso("2026-12-15", "10:05") });
  assertEquals(r, { consultar: true });
});

Deno.test("movimentou há exatamente 5 dias úteis: ainda diário; há 6, espaçado", () => {
  const ontem = iso("2026-12-15", "10:05");
  assertEquals(decidirConsulta({ ...parado, ultimoStep: iso("2026-12-09", "09:00"), ultimaChecagem: ontem }).consultar, true);
  assertEquals(decidirConsulta({ ...parado, ultimoStep: iso("2026-12-08", "09:00"), ultimaChecagem: ontem }), {
    consultar: false,
    motivo: "parado-espacado",
  });
});

Deno.test("parado e verificado ontem: pula; verificado há 2 dias úteis: consulta", () => {
  assertEquals(decidirConsulta({ ...parado, ultimaChecagem: iso("2026-12-15", "10:05") }), {
    consultar: false,
    motivo: "parado-espacado",
  });
  assertEquals(decidirConsulta({ ...parado, ultimaChecagem: iso("2026-12-14", "10:05") }), { consultar: true });
});

Deno.test("parado verificado na sexta: pula na segunda e consulta na terça", () => {
  const sexta = iso("2026-12-11", "10:05");
  assertEquals(diasUteisEntre(new Date(sexta), brt("2026-12-14", "10:03")), 1);
  assertEquals(decidirConsulta({ ...parado, agora: brt("2026-12-14", "10:03"), ultimaChecagem: sexta }).consultar, false);
  assertEquals(decidirConsulta({ ...parado, agora: brt("2026-12-15", "10:03"), ultimaChecagem: sexta }).consultar, true);
});

Deno.test("recém-marcado sem movimentação: diário nos primeiros 5 dias úteis", () => {
  const r = decidirConsulta({ ...parado, ultimoStep: null, ativadoEm: iso("2026-12-14", "09:00"), ultimaChecagem: iso("2026-12-15", "10:05") });
  assertEquals(r, { consultar: true });
});

Deno.test("parado nunca verificado entra na fila", () => {
  assertEquals(decidirConsulta({ ...parado, ultimaChecagem: null }), { consultar: true });
});

Deno.test("parado 'sem dados' ontem: a tentativa conta e ele só volta em 2 dias úteis", () => {
  const e = { ...parado, ultimoStep: null, ultimaFalha: "sem_dados", tentativasDia: 1 };
  assertEquals(decidirConsulta({ ...e, ultimaTentativa: iso("2026-12-15", "10:05") }), {
    consultar: false,
    motivo: "parado-espacado",
  });
  assertEquals(decidirConsulta({ ...e, ultimaTentativa: iso("2026-12-14", "10:05") }), { consultar: true });
});

Deno.test("parado com falha passageira ontem: tenta de novo hoje", () => {
  const r = decidirConsulta({ ...parado, ultimaChecagem: iso("2026-12-11", "10:05"), ultimaTentativa: iso("2026-12-15", "10:05"), ultimaFalha: "passageira", tentativasDia: 3 });
  assertEquals(r, { consultar: true });
});

Deno.test("acionamento manual consulta sempre, mesmo parado e verificado ontem", () => {
  const r = decidirConsulta({ ...parado, automatico: false, ultimaChecagem: iso("2026-12-15", "10:05") });
  assertEquals(r, { consultar: true });
});

// ── Duas rodadas automáticas no mesmo instante ───────────────────────────────
Deno.test("rodada automática cede quando outra começou há menos de 2 minutos", () => {
  const agora = brt("2026-12-17", "14:00");
  assertEquals(deveCederRodada({ automatico: true, outrasEmExecucao: [iso("2026-12-17", "13:59")], agora }), true);
  assertEquals(deveCederRodada({ automatico: true, outrasEmExecucao: [], agora }), false);
});

Deno.test("rodada antiga presa em andamento não bloqueia; manual nunca cede", () => {
  const agora = brt("2026-12-17", "14:03");
  assertEquals(deveCederRodada({ automatico: true, outrasEmExecucao: [iso("2026-12-17", "14:00")], agora }), false);
  assertEquals(deveCederRodada({ automatico: false, outrasEmExecucao: [iso("2026-12-17", "14:02")], agora }), false);
});
