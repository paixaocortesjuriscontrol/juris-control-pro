import { describe, it, expect, mock } from "bun:test";
mock.module("@/integrations/supabase/client", () => ({ supabase: {} }));
import { agruparDossies } from "./dossiesPorProcesso";

describe("agruparDossies", () => {
  it("agrupa por dígitos, sem repetir e ignorando vazios", () => {
    const m = agruparDossies([
      { processo: "0011536-25.2023.5.18.0018", dossie: "123" },
      { processo: "00115362520235180018", dossie: "123" },
      { processo: "00115362520235180018", dossie: "456" },
      { processo: "1", dossie: "" },
    ]);
    expect(m.get("00115362520235180018")).toEqual(["123", "456"]);
    expect(m.size).toBe(1);
  });
});
