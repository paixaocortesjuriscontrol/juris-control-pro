import { test } from "node:test";
import assert from "node:assert/strict";
import { allMenuItems, menuItemsPublicos, menuItemsAdmin, ordenarMenu } from "./menuItems";

const ESPERADO: [string, string[]][] = [
  ["amarelo", ["Análise DJEN", "Minhas responsabilidades", "Monitoramento", "Painel de Controle", "Processos e Casos", "Termos DJEN"]],
  ["branco", ["Assuntos", "Clientes", "Config. Notificações", "Coordenações", "Envio em lote de processos", "Etiquetas", "Modelos de checklist", "Modelos de tarefas", "Reatribuir Processos", "Workflow"]],
  ["azul", ["Admin. TST", "Compara Docs TST", "Distribuição TST", "Matérias Benner", "Pautas de Julgamento TST", "Prazos TST", "Remessas Benner"]],
  ["verde", ["Indicadores", "Ranking Atendimento", "Rel. Auditoria"]],
  ["roxo", ["Assistente IA", "Banco de Teses", "Documentos", "Inteligência Jurídica", "Jurisprudência — Demais Tribunais", "Jurisprudência TST", "Manual Sistema", "Minhas credenciais PJe", "Prompt IA (Publicações)", "Prompt IA TST", "Repositório IA"]],
  ["administracao", ["Administração", "Análise DJEN Servidor", "Auditoria de Itens", "Comparação Kurier × Teste", "Comparar DJEN", "Configurações", "DJEN Cadernos", "DJEN Local", "DJEN Servidor", "Migração Projuris", "Pool de Proxies DJEN", "Valida Kurier"]],
];

test("menu completo segue os blocos de cor, em ordem alfabética dentro de cada um", () => {
  const ordenado = ordenarMenu(allMenuItems);
  assert.deepEqual(ordenado.map((i) => i.label), ESPERADO.flatMap(([, labels]) => labels));
  assert.deepEqual(ordenado.map((i) => i.bloco), ESPERADO.flatMap(([bloco, labels]) => labels.map(() => bloco)));
});

test("menu parcial (perfil com poucos itens) também não mistura os blocos", () => {
  const visiveis = allMenuItems.filter((i) => !i.adminOnly && !i.adminOrCoordOnly && !i.restrictedCoordenacoes);
  const blocos = ordenarMenu(visiveis).map((i) => i.bloco);
  const trechos = blocos.filter((b, idx) => idx === 0 || blocos[idx - 1] !== b);
  assert.equal(new Set(trechos).size, trechos.length);
});

test("regras de visibilidade preservadas: telas do DJEN Servidor e Comparar DJEN continuam na lista principal", () => {
  const publicos = new Set(menuItemsPublicos.map((i) => i.path));
  for (const p of ["/comparar-dj-santander", "/djen-servidor", "/analise-djen-servidor", "/djen-local", "/djen-cadernos", "/comparacao-kurier-teste"]) {
    assert.ok(publicos.has(p), p);
    assert.equal(menuItemsPublicos.find((i) => i.path === p)!.adminOnly, true);
  }
  assert.equal(menuItemsPublicos.length, 43);
  assert.equal(menuItemsAdmin.length, 6);
});
