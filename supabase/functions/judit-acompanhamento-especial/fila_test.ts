import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  classificarFalha,
  decidirConsulta,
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
  assertEquals(decidirConsulta({ ...base, ...falha, agora: brt("2026-12-17", "10:00") }).consultar, true);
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
