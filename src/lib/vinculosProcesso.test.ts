import { describe, expect, it } from "bun:test";
import { resultadoBuscaVinculo } from "./vinculosProcesso";

describe("resultadoBuscaVinculo", () => {
  it("não oferece o próprio processo aberto e explica o motivo", () => {
    const r = resultadoBuscaVinculo([{ id: "a" }], "a");
    expect(r.candidatos).toEqual([]);
    expect(r.aviso).toContain("próprio processo");
    expect(r.podeCriar).toBe(false);
  });
  it("oferece os outros processos sem aviso", () => {
    const r = resultadoBuscaVinculo([{ id: "a" }, { id: "b" }], "a");
    expect(r.candidatos).toEqual([{ id: "b" }]);
    expect(r.aviso).toBeNull();
  });
  it("sem resultado, avisa e permite criar o processo vinculado", () => {
    const r = resultadoBuscaVinculo([], "a");
    expect(r.aviso).toContain("Nenhum processo");
    expect(r.podeCriar).toBe(true);
  });
});
