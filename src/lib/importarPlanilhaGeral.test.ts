import { test as it } from "node:test";
import assert from "node:assert/strict";
const describe = (_n: string, f: () => void) => f();
const expect = (v: unknown) => ({ toBe: (e: unknown) => assert.equal(v, e) });
import { semanaDoNomeAba } from "./importarPlanilhaGeral";
import { equipeDaRota, abaDaPauta } from "./planilhaPautas";

describe("planilha geral de pautas", () => {
  it("usa a segunda-feira da semana indicada no nome da aba", () => {
    expect(semanaDoNomeAba("1. 02.02 a 06.02 Ok", 2026)).toBe("2026-02-02");
    expect(semanaDoNomeAba("12. 27.04 a 01.05 Ok", 2026)).toBe("2026-04-27");
  });
  it("Pautas de Julgamento TST mostra a geral e Prazos TST as equipes", () => {
    expect(equipeDaRota("/pautas-julgamento", new URLSearchParams())).toBe("geral");
    expect(equipeDaRota("/prazos-tst", new URLSearchParams())).toBe("tatiana");
    expect(equipeDaRota("/prazos-tst", new URLSearchParams("equipe=priscila"))).toBe("priscila");
  });
  it("linhas da geral ficam na aba de pautas", () => {
    expect(abaDaPauta({ aba_planilha: "agenda", planilha_equipe: "geral" } as any)).toBe("pauta");
  });
});
import { anoDoArquivo } from "./importarPlanilhaGeral";
it("o ano vem do nome do arquivo", () => {
  expect(anoDoArquivo("Pautas_de_julgamento_2027.xlsx")).toBe(2027);
  expect(semanaDoNomeAba("1. 01.02 a 05.02", 2027)).toBe("2027-02-01");
});
