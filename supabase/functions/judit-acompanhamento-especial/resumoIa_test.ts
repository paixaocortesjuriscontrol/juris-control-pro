import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  classificarPorRegra,
  deveResumirEvento,
  iaValeNoProcesso,
  interpretarResposta,
  montarMensagemUsuario,
  prefixoAviso,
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

Deno.test("categoria das regras prevalece sobre a da IA", () => {
  const r = interpretarResposta(
    JSON.stringify({ itens: [
      { id: "a", categoria: "outra", resumo: "Foi certificado o trânsito em julgado." },
      { id: "b", categoria: "outra", resumo: "Uma petição foi juntada aos autos." },
    ] }),
    eventos,
  );
  assertEquals(r.length, 2);
  assertEquals(r[0], { id: "a", categoria: "transito_em_julgado", resumo: "Foi certificado o trânsito em julgado.", confianca: "alta", origem: "regra" });
  assertEquals(r[1].categoria, "outra");
  assertEquals(r[1].origem, "ia");
  assertEquals(r[1].confianca, "media");
});

Deno.test("resposta inválida, id desconhecido, sem resumo ou repetido é descartada", () => {
  assertEquals(interpretarResposta("não é json", eventos), []);
  const r = interpretarResposta(
    '```json\n{"itens":[{"id":"x","categoria":"prazo","resumo":"inventado"},{"id":"b","categoria":"prazo","resumo":""},{"id":"a","categoria":"baixa","resumo":"ok"},{"id":"a","categoria":"baixa","resumo":"de novo"}]}\n```',
    eventos,
  );
  assertEquals(r.map((x) => x.id), ["a"]);
});

Deno.test("categoria desconhecida vinda da IA vira outra", () => {
  const r = interpretarResposta('{"itens":[{"id":"b","categoria":"urgente","resumo":"Petição juntada."}]}', eventos);
  assertEquals(r[0].categoria, "outra");
});

Deno.test("mensagem enviada corta textos longos e informa a categoria das regras", () => {
  const m = JSON.parse(montarMensagemUsuario([{ id: "z", data: null, conteudo: "Baixa definitiva " + "x".repeat(5000) }]));
  assertEquals(m.itens[0].texto.length, 1500);
  assertEquals(m.itens[0].categoria_regra, "baixa");
  assertEquals("categoria_regra" in JSON.parse(montarMensagemUsuario([eventos[1]])).itens[0], false);
});

Deno.test("aviso só ganha prefixo quando há categoria conhecida e resumo", () => {
  assertEquals(prefixoAviso("decisao", "Pedido julgado procedente."), "[Decisão] Pedido julgado procedente.");
  assertEquals(prefixoAviso("decisao", null), "");
  assertEquals(prefixoAviso(null, "x"), "");
});

Deno.test("movimentação retroativa nunca entra na IA mesmo quando gera aviso", () => {
  assertEquals(deveResumirEvento(true, false, true), false);
});
Deno.test("novidade nasce pendente antes da IA; primeira carga e IA desligada não", () => {
  assertEquals(deveResumirEvento(true, false, false), true);
  assertEquals(deveResumirEvento(true, true, false), false);
  assertEquals(deveResumirEvento(false, false, false), false);
});
