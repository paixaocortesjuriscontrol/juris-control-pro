import { describe, it, expect } from "vitest";
import { direcaoVinculo, vinculoValido } from "@/lib/vinculosProcesso";

describe("vínculos de processo", () => {
  it("processo de origem é o principal", () => {
    expect(direcaoVinculo("a", "a")).toBe("principal_de");
    expect(direcaoVinculo("b", "a")).toBe("vinculado_a");
  });
  it("tipo Outro exige descrição", () => {
    expect(vinculoValido("Outro", " ")).toBe(false);
    expect(vinculoValido("Outro", "Ação rescisória")).toBe(true);
    expect(vinculoValido("Agravo de Instrumento", "")).toBe(true);
    expect(vinculoValido("", "x")).toBe(false);
  });
});
