import { test as it } from "node:test";
import assert from "node:assert/strict";
const describe = (_n: string, f: () => void) => f();
const expect = (v: unknown) => ({ toBe: (e: unknown) => assert.equal(v, e) });
import { normalizarHorario } from "./planilhaPautas";

describe("normalizarHorario", () => {
  it("fração de dia do Excel vira HH:MM", () => expect(normalizarHorario(0.5833333)).toBe("14:00"));
  it("texto de 1899 com fuso histórico vira a hora certa", () =>
    expect(normalizarHorario("Sat Dec 30 1899 06:13:32 GMT-0306 (Horário Padrão de Brasília)")).toBe("09:20"));
  it("Date de 1899 lida pelo Excel usa a hora UTC", () => expect(normalizarHorario(new Date(Date.UTC(1899, 11, 30, 13, 30)))).toBe("13:30"));
  it("horário já digitado fica igual", () => expect(normalizarHorario("14:00")).toBe("14:00"));
});
