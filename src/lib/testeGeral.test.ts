import { test } from "node:test";
import { strict as assert } from "node:assert";
import { avaliarBusca, avaliarTesteGeral, resumoTesteGeral, type FatosTesteGeral } from "./testeGeral";

const AGORA = Date.parse("2026-12-31T23:40:00Z");
const base = (): FatosTesteGeral => ({
  conferido_em: "2026-12-31T23:40:00Z",
  documentos: [
    { rotulo: "Documento de processo", abriu: true, motivo: null },
    { rotulo: "Anexo de tarefa", abriu: true, motivo: null },
    { rotulo: "Anexo da Judit", abriu: null, motivo: "nenhum arquivo desse tipo encontrado" },
  ],
  status_endereco_publico: 400,
  status_modelo_importacao: 206,
  cadastro_aberto_no_supabase: false,
  banco: {
    cron: { total: 2100, falhas: 0, rotinas_com_falha: [] },
    conta_nova_inativa: true, conta_nova_sem_perfil: true, avisos_parados: 0, lembretes_parados: 0,
  },
  buscas: {
    djen: { status: "concluido", quando: "2026-12-31T13:44:00Z", finalizada: true, erro: null },
    kurier: { status: "concluido", quando: "2026-12-31T15:35:00Z", finalizada: true, erro: null },
    dejt: { status: "concluido", quando: "2026-12-31T22:20:00Z", finalizada: true, erro: null },
  },
});
const situacao = (f: FatosTesteGeral, chave: string) => avaliarTesteGeral(f, AGORA).find((c) => c.chave === chave)!;

test("tudo em ordem fica verde, e amostra inexistente não derruba Documentos", () => {
  const lista = avaliarTesteGeral(base(), AGORA);
  assert.deepEqual(resumoTesteGeral(lista), { ok: lista.length, falhou: 0, naoConferido: 0 });
});

test("documento que não abre fica vermelho com o motivo", () => {
  const f = base();
  f.documentos[1] = { rotulo: "Anexo de tarefa", abriu: false, motivo: "o arquivo respondeu 400" };
  const c = situacao(f, "documentos");
  assert.equal(c.situacao, "falhou");
  assert.ok((c.detalhe).includes("Anexo de tarefa: o arquivo respondeu 400"));
});

test("documento abrindo por endereço público é falha", () => {
  const f = base();
  f.status_endereco_publico = 200;
  assert.equal(situacao(f, "pastas").situacao, "falhou");
});

test("conta nova ativa ou com perfil automático é falha; cadastro ligado no Supabase só avisa", () => {
  const f = base();
  f.banco!.conta_nova_inativa = false;
  assert.equal(situacao(f, "cadastro").situacao, "falhou");
  const g = base();
  g.cadastro_aberto_no_supabase = true;
  const c = situacao(g, "cadastro");
  assert.equal(c.situacao, "ok");
  assert.ok((c.detalhe).includes("ainda está ligado no Supabase"));
});

test("aviso parado há mais de 1 hora e rotina com falha ficam vermelhos", () => {
  const f = base();
  f.banco!.avisos_parados = 3;
  f.banco!.cron = { total: 100, falhas: 2, rotinas_com_falha: ["executar-kurier-agendado-5min"] };
  assert.equal(situacao(f, "avisos").situacao, "falhou");
  assert.ok((situacao(f, "rotinas").detalhe).includes("executar-kurier-agendado-5min"));
});

test("banco ilegível fica cinza, nunca verde", () => {
  const f = base();
  f.banco = null;
  assert.equal(situacao(f, "cadastro").situacao, "nao_conferido");
  assert.equal(situacao(f, "rotinas").situacao, "nao_conferido");
});

test("busca: falha, travada, parada há dias e sem execução", () => {
  assert.equal(avaliarBusca("k", "Kurier", { status: "falhou", quando: "2026-12-31T14:05:00Z", finalizada: true, erro: "recusado" }, AGORA).situacao, "falhou");
  assert.equal(avaliarBusca("d", "DJEN", { status: "executando", quando: "2026-12-31T19:00:00Z", finalizada: false, erro: null }, AGORA).situacao, "falhou");
  assert.equal(avaliarBusca("d", "DJEN", { status: "executando", quando: "2026-12-31T23:00:00Z", finalizada: false, erro: null }, AGORA).situacao, "ok");
  assert.equal(avaliarBusca("d", "DJEN", { status: "concluido", quando: "2026-12-24T13:00:00Z", finalizada: true, erro: null }, AGORA).situacao, "falhou");
  assert.equal(avaliarBusca("d", "DJEN", null, AGORA).situacao, "nao_conferido");
});

test("horário mostrado é o de Brasília", () => {
  const c = avaliarBusca("k", "Kurier", { status: "concluido", quando: "2026-12-31T15:35:00Z", finalizada: true, erro: null }, AGORA);
  assert.ok((c.detalhe).includes("31/12/2026 12:35"));
});
