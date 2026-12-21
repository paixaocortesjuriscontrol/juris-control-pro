import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  classificarPorRegra,
  deveResumirEvento,
  iaValeNoProcesso,
  interpretarResposta,
  montarMensagemUsuario,
  montarTextoAviso,
  resumoAgregaInformacao,
} from "./resumoIa.ts";

Deno.test("IA vale quando a coordenação liga para todos ou o processo é escolhido", () => {
  assertEquals(iaValeNoProcesso("todos", false), true);
  assertEquals(iaValeNoProcesso("por_processo", true), true);
  assertEquals(iaValeNoProcesso("por_processo", false), false);
  assertEquals(iaValeNoProcesso(null, false), false);
  assertEquals(iaValeNoProcesso(undefined, null), false);
});

Deno.test("cada categoria é reconhecida pelas regras de texto", () => {
  assertEquals(classificarPorRegra("Proferida sentença julgando procedente o pedido"), "decisao");
  assertEquals(classificarPorRegra("Expedição de intimação ao advogado da parte autora"), "intimacao");
  assertEquals(classificarPorRegra("Certidão de trânsito em julgado"), "transito_em_julgado");
  assertEquals(classificarPorRegra("Baixa definitiva"), "baixa");
  assertEquals(classificarPorRegra("Decorrido o prazo sem manifestação"), "prazo");
});

Deno.test("movimentação ambígua ou vazia fica para a IA decidir", () => {
  assertEquals(classificarPorRegra("Intimação da decisão que deferiu a liminar"), null);
  assertEquals(classificarPorRegra("Juntada de petição"), null);
  assertEquals(classificarPorRegra(""), null);
});

const eventos = [
  { id: "a", data: "2026-12-18T10:00:00Z", conteudo: "Certidão de trânsito em julgado" },
  { id: "b", data: null, conteudo: "Juntada de petição" },
];

Deno.test("categoria das regras prevalece e paráfrase curta não é gravada como resumo", () => {
  const r = interpretarResposta(
    JSON.stringify({ itens: [
      { id: "a", categoria: "outra", resumo: "Foi certificado o trânsito em julgado." },
      { id: "b", categoria: "outra", resumo: "Uma petição foi juntada aos autos." },
    ] }),
    eventos,
  );
  assertEquals(r.length, 2);
  assertEquals(r[0], { id: "a", categoria: "transito_em_julgado", resumo: "", confianca: "alta", origem: "regra" });
  assertEquals(r[1].categoria, "outra");
  assertEquals(r[1].resumo, "");
  assertEquals(r[1].origem, "ia");
  assertEquals(r[1].confianca, "media");
});

Deno.test("JSON inválido, id desconhecido e item repetido são descartados", () => {
  assertEquals(interpretarResposta("não é json", eventos), []);
  const r = interpretarResposta(
    '```json\n{"itens":[{"id":"x","categoria":"prazo","resumo":"inventado"},{"id":"b","categoria":"prazo","resumo":""},{"id":"b","categoria":"baixa","resumo":"de novo"}]}\n```',
    eventos,
  );
  assertEquals(r.length, 1);
  assertEquals(r[0].id, "b");
  assertEquals(r[0].categoria, "prazo");
  assertEquals(r[0].resumo, "");
});

Deno.test("categoria sem resumo conclui o processamento em texto autoexplicativo", () => {
  const r = interpretarResposta('{"itens":[{"id":"b","categoria":"outra","resumo":""}]}', eventos);
  assertEquals(r.length, 1);
  assertEquals(r[0].id, "b");
  assertEquals(r[0].resumo, "");
});

Deno.test("categoria desconhecida vinda da IA vira outra", () => {
  const r = interpretarResposta('{"itens":[{"id":"b","categoria":"urgente","resumo":"Petição juntada."}]}', eventos);
  assertEquals(r[0].categoria, "outra");
  assertEquals(r[0].resumo, "");
});

Deno.test("mensagem enviada corta textos longos e informa a categoria das regras", () => {
  const m = JSON.parse(montarMensagemUsuario([{ id: "z", data: null, conteudo: "Baixa definitiva " + "x".repeat(5000) }]));
  assertEquals(m.itens[0].texto.length, 1500);
  assertEquals(m.itens[0].categoria_regra, "baixa");
  assertEquals("categoria_regra" in JSON.parse(montarMensagemUsuario([eventos[1]])).itens[0], false);
});

Deno.test("aviso da certidão real não repete a paráfrase da IA", () => {
  const original = "CERTIDÃO AUTOMÁTICA DE CIÊNCIA POR DOMICÍLIO ELETRÔNICO";
  const resumo = "Certidão automática de ciência por domicílio eletrônico registrada no processo.";
  assertEquals(resumoAgregaInformacao(original, resumo), false);
  assertEquals(montarTextoAviso(original, "intimacao", resumo), `[Intimação] ${original}`);
});

Deno.test("aviso do alvará real fica sem paráfrase e sem o rótulo Outra", () => {
  const original = "ALVARÁ ASSINADO PELO JUIZ";
  const resumo = "O alvará foi assinado pelo juiz.";
  assertEquals(resumoAgregaInformacao(original, resumo), false);
  assertEquals(montarTextoAviso(original, "outra", resumo), original);
});

Deno.test("resumo útil de movimentação longa continua junto do original", () => {
  const original = "Diante dos fundamentos expostos, defiro o pedido de tutela de urgência formulado pela parte autora para determinar que a parte ré se abstenha de praticar os atos descritos nos autos, sob pena de multa diária no valor de R$ 1.000,00, sem prejuízo de posterior reavaliação da medida no julgamento do mérito.";
  const resumo = "Tutela de urgência deferida contra a parte ré, com multa diária de R$ 1.000,00 em caso de descumprimento.";
  assertEquals(resumoAgregaInformacao(original, resumo), true);
  assertEquals(
    montarTextoAviso(original, "decisao", resumo),
    `[Decisão] ${resumo} — Texto original: ${original}`,
  );
});

Deno.test("sem resumo a categoria útil acompanha o original uma única vez", () => {
  assertEquals(montarTextoAviso("Baixa definitiva", "baixa", null), "[Baixa] Baixa definitiva");
});

Deno.test("movimentação retroativa nunca entra na IA mesmo quando gera aviso", () => {
  assertEquals(deveResumirEvento(true, false, true), false);
});

Deno.test("novidade nasce pendente antes da IA; primeira carga e IA desligada não", () => {
  assertEquals(deveResumirEvento(true, false, false), true);
  assertEquals(deveResumirEvento(true, true, false), false);
  assertEquals(deveResumirEvento(false, false, false), false);
});
