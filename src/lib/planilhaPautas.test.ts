import { test as it } from "node:test";
import assert from "node:assert/strict";
const describe = (_n: string, f: () => void) => f();
const expect = (v: any) => ({ toEqual: (x: any) => assert.deepEqual(v, x), toBe: (x: any) => assert.equal(v, x), toBeUndefined: () => assert.equal(v, undefined), toBeNull: () => assert.equal(v, null), toContain: (x: any) => assert.ok(v.includes(x)) });
import { montarLinhas, lerData, lerTsv, colunasDaAba, valorParaGravar, abasDaEquipe } from "./planilhaPautas";

const p = (id: string, extra: any) => ({ id, ...extra }) as any;

describe("planilha de pautas", () => {
  it("põe uma linha vazia entre processos de dias diferentes na Agenda", () => {
    const linhas = montarLinhas([
      p("b", { data_fatal: "2026-12-10" }),
      p("a", { data_fatal: "2026-12-09" }),
      p("c", { data_fatal: "2026-12-10" }),
    ], "agenda");
    expect(linhas.map((l) => (l.tipo === "dado" ? l.pauta.id : "-"))).toEqual(["a", "-", "b", "c"]);
  });
  it("não põe linha vazia nas Dispensas", () => {
    const linhas = montarLinhas([p("a", { data_fatal: "2026-12-09" }), p("b", { data_fatal: "2026-12-10" })], "dispensas");
    expect(linhas.every((l) => l.tipo === "dado")).toBe(true);
  });
  it("lê datas no formato brasileiro e recusa datas impossíveis", () => {
    expect(lerData("09/12/2026")).toBe("2026-12-09");
    expect(lerData("9/12/26")).toBe("2026-12-09");
    expect(lerData("31/02/2026")).toBeUndefined();
    expect(lerData("")).toBeNull();
  });
  it("lê um bloco colado do Excel", () => {
    expect(lerTsv('A\tB\n"x\ny"\tC\n')).toEqual([["A", "B"], ["x\ny", "C"]]);
  });
  it("mostra as colunas do modelo antes das atuais, sem repetir", () => {
    const cols = colunasDaAba("agenda").map((c) => c.titulo);
    expect(cols.slice(0, 4)).toEqual(["PUB", "FATAL", "DOSSIÊ", "PROCESSO"]);
    expect(cols.filter((t) => t === "DECISÃO").length).toBe(1);
    expect(cols).toContain("RELATOR");
  });
  it("célula vazia grava vazio", () => {
    expect(valorParaGravar(colunasDaAba("agenda")[4], "  ")).toBeNull();
  });
});

describe("modelo da equipe", () => {
  it("Dra. Priscila usa as colunas da aba PRAZOS 2026", () => {
    const t = colunasDaAba("prazos", "priscila").map((c) => c.titulo);
    expect(t).toEqual(["PUBLIC.", "FATAL", "DOSSIÊ", "PROCESSO", "RECLAMANTE", "EQUIPE", "DECISÃO", "PROVIDÊNCIA", "Observações", "Responsável pelo prazo", "Tema", "Observações3", "Observações4"]);
  });
  it("Dra. Priscila tem as abas da planilha dela", () => {
    expect(abasDaEquipe("priscila").map((a) => a.titulo)).toEqual(["PRAZOS 2026", "Memoriais", "Dados", "Controle"]);
    expect(abasDaEquipe("tatiana").map((a) => a.id)).toEqual(["agenda", "audiencias", "dispensas"]);
  });
});
