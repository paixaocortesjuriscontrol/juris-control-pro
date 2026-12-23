import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { soFatalNoPeriodo, motivoFaltante, limiteDepoisDaFatal, compararExportacao, chaveItemExportado, type FiltrosConferencia, type ItemConferencia } from "./conferenciaExportacao";

const base: FiltrosConferencia = {
  inicio: "2026-11-01", fim: "2026-11-30", tipos: ["prazo"], situacoes: ["pendente"], coordIds: [],
  pessoaIds: ["leandro"], papeis: { responsavel: true, envolvido: false }, referencia: "vencimento",
};
const t = (o: Partial<ItemConferencia>): ItemConferencia => ({
  chave: "t:1", tipo: "prazo", status: "pendente", data_vencimento: "2026-11-10", data_fatal: null,
  responsaveis: ["leandro"], envolvidos: [], ...o,
});

describe("conferência da exportação", () => {
  it("Defesas ignora prazo comum inclusive com fatal dentro do período", () => {
    const f = { ...base, tipos: ["defesa"] };
    const r = compararExportacao([
      t({ chave: "t:defesa", eh_defesa: true }),
      t({ chave: "t:comum", eh_defesa: false, data_vencimento: "2026-12-05", data_fatal: "2026-11-29" }),
    ], ["t:defesa"], f);
    assert.equal(r.totalBanco, 1);
    assert.equal(r.totalExportado, 1);
    assert.deepEqual(r.faltantes, []);
    assert.deepEqual(r.tiposCobertos, ["prazo"]);
  });
  it("detecta prazo que faltou na planilha", () => {
    const r = compararExportacao([t({ chave: "t:a" }), t({ chave: "t:b" })], ["t:a"], base);
    assert.equal(r.totalBanco, 2);
    assert.deepEqual(r.faltantes.map((x) => x.chave), ["t:b"]);
  });
  it("aceita data fatal dentro do período mesmo com limite fora", () => {
    const r = compararExportacao([t({ data_vencimento: "2026-12-05", data_fatal: "2026-11-29" })], [], base);
    assert.equal(r.totalBanco, 1);
  });
  it("só responsável: envolvido não conta", () => {
    const r = compararExportacao([t({ responsaveis: [], envolvidos: ["leandro"] })], [], base);
    assert.equal(r.totalBanco, 0);
  });
  it("ocorrência recorrente na planilha conta para o item original", () => {
    const k = chaveItemExportado({ id: "x:2026-11-10", origem: "tarefa" })!;
    const r = compararExportacao([t({ chave: "t:x" })], [k], base);
    assert.equal(r.faltantes.length, 0);
  });
  it("tarefa não entra quando só prazos foram escolhidos", () => {
    const r = compararExportacao([t({ tipo: "tarefa" })], [], base);
    assert.equal(r.totalBanco, 0);
  });
  it("audiência: advogado é o responsável", () => {
    const f = { ...base, tipos: ["audiencia"] };
    const aud = t({ chave: "a:9", tipo: "audiencia", responsaveis: ["leandro"] });
    assert.equal(compararExportacao([aud], [chaveItemExportado({ id: "audiencia-det-9" })!], f).faltantes.length, 0);
    assert.equal(compararExportacao([aud], [], f).porTipo[0].faltando, 1);
  });
  it("evento recorrente conta uma vez", () => {
    const f = { ...base, tipos: ["evento"] };
    const ev = t({ chave: "e:5", tipo: "evento" });
    const r = compararExportacao([ev, ev], [chaveItemExportado({ id: "5::2026-11-12", origem: "evento" })!], f);
    assert.equal(r.totalBanco, 1);
    assert.equal(r.faltantes.length, 0);
  });
  it("agendadas por mim: só entra o item criado pela própria pessoa", () => {
    const f = { ...base, agendadoPorMim: true, usuarioId: "ana" };
    const porMim = t({ chave: "t:mim", criado_por: "ana" });
    const porOutra = t({ chave: "t:outra", criado_por: "bruno" });
    const semCriador = t({ chave: "t:sem" });
    assert.equal(compararExportacao([porMim, porOutra, semCriador], [], f).totalBanco, 1);
    assert.equal(compararExportacao([porMim, porOutra], ["t:mim"], f).faltantes.length, 0);
  });
});

describe("prazo com data limite fora e fatal dentro do período", () => {
  const f: any = { inicio: "2023-07-01", fim: "2026-11-16", tipos: [], situacoes: [], coordIds: [], pessoaIds: [], papeis: { responsavel: true, envolvido: true }, referencia: "vencimento" };
  const t: any = { chave: "t:1", tipo: "prazo", data_vencimento: "2027-01-28", data_fatal: "2026-11-09", responsaveis: [], envolvidos: [] };
  it("é detectado e explicado", () => {
    assert.equal(soFatalNoPeriodo(t, f), true);
    assert.ok(motivoFaltante(t, f).includes("só a data fatal"));
    assert.equal(limiteDepoisDaFatal(t.data_vencimento, t.data_fatal), true);
  });
  it("limite dentro não conta como só fatal", () => {
    assert.equal(soFatalNoPeriodo({ ...t, data_vencimento: "2026-11-08" }, f), false);
  });
});
