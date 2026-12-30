import test from "node:test";
import assert from "node:assert/strict";
import { CLIENTES_MACIEL, clienteMaciel, lerLinhasMaciel } from "./migracaoMaciel";

const CAB = [
  "Pasta", "Serial Import", "Processo Principal?", "Numero atual do processo", "Estabelecimento", "Natureza",
  "Advogado Principal da Pasta", "Data de Início", "Data de cadastro", "Empresa", "Tipo de Ação", "Autor", "Réu",
  "Área de Negócio", "Centro de Custo", "Adverso Principal", "Status", "Cliente Principal", "Data baixa financeira",
  "Motivo Encerramento", "Prognóstico", "Fase Atual", "Escritório Credenciado Principal", "Data de Encerramento",
  "Tipo de Processo", "Data Atribuição Escritório", "Advogados do Cliente", "Natureza Financeira", "Empresa Variante",
  "Conteúdo Econômico", "Classificação de Faturamento", "Contrato Diferenciado", "Transição",
];

function linha(reg: Record<string, unknown>) {
  return CAB.map((c) => reg[c] ?? null);
}

const base: Record<string, unknown> = {
  Pasta: "94554",
  "Serial Import": "projuris-94554",
  "Numero atual do processo": "0001402-08.2025.5.10.0012",
  Estabelecimento: "Matriz",
  Natureza: "Trabalhista",
  "Advogado Principal da Pasta": "Advogado de origem",
  Empresa: "2 - PROTEGE",
  "Tipo de Ação": "Reclamação Trabalhista",
  Autor: "Autor da ação",
  Réu: "Protege",
  "Área de Negócio": "Transporte de valores",
  "Centro de Custo": "123",
  Status: "Ativo",
  "Cliente Principal": "Protege S/A - Prot. e Transp. De Valores",
  Prognóstico: "Possível",
  "Fase Atual": "Conhecimento",
  "Tipo de Processo": "Judicial",
  "Natureza Financeira": "Faturável",
  "Classificação de Faturamento": "Multiplo Maciel",
  Transição: "Migrar",
};

test("consolida Protege, PROAIR, SEG, PROSESP e Marcelo sem misturar as empresas", () => {
  assert.equal(clienteMaciel("PPROTEGE S/A PROTEÇÃO E TRANSPORTE DE VALORES", "2 - PROTEGE"), "PROTEGE");
  assert.equal(clienteMaciel("PROAIR SERVS AUX DE TRANSP AÉREO LTDA", "4 - PROAIR"), "PROAIR");
  assert.equal(clienteMaciel("SEG SERVIÇOS ESPECIAIS", "2 - PROTEGE"), "SEG");
  assert.equal(clienteMaciel("PROTEGE SERVICOS ESPECIAIS LTDA", "7 - PROSESP"), "PROSESP");
  assert.equal(clienteMaciel("PROTEGE SERVICOS ESPECIAIS LTDA", "2 - PROTEGE"), "PROSESP");
  assert.equal(clienteMaciel("MARCELO BAPTISTA DE OLIVEIRA", "Outras Empresas"), "MARCELO");
});

test("mapeia os campos da ficha e preserva os campos novos nas observações", () => {
  const [l] = lerLinhasMaciel([CAB, linha(base)]);
  assert.equal(l.erro, undefined);
  assert.equal(l.campos.numero, "0001402-08.2025.5.10.0012");
  assert.equal(l.campos.area, "trabalhista");
  assert.equal(l.campos.justica, "Trabalhista");
  assert.equal(l.campos.tribunal, "TRT10");
  assert.equal(l.campos.pasta_cliente, "94554");
  assert.equal(l.campos.identificador_projuris, "projuris-94554");
  assert.equal(l.campos.polo_ativo, "Autor da ação");
  assert.equal(l.campos.polo_passivo, "Protege");
  assert.equal(l.campos.assunto, "Reclamação Trabalhista");
  assert.equal(l.campos._cliente, CLIENTES_MACIEL.PROTEGE);
  assert.deepEqual(l.campos._responsaveis, ["Isabela Ribeiro", "Gisele Santos"]);
  assert.match(l.campos.observacoes_processo, /Estabelecimento: Matriz/);
  assert.match(l.campos.observacoes_processo, /Área de Negócio: Transporte de valores/);
  assert.match(l.campos.observacoes_processo, /Classificação de Faturamento: Multiplo Maciel/);
  assert.doesNotMatch(l.campos.observacoes_processo, /Conteúdo Econômico/);
});

test("rejeita número inválido e cliente não reconhecido", () => {
  const [numero] = lerLinhasMaciel([CAB, linha({ ...base, "Numero atual do processo": "123" })]);
  assert.equal(numero.erro, "Número do processo inválido");
  const [cliente] = lerLinhasMaciel([CAB, linha({ ...base, "Cliente Principal": "Empresa desconhecida", Empresa: "Outra" })]);
  assert.match(cliente.erro || "", /Cliente não reconhecido/);
});
