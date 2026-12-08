import { describe, it, expect } from "vitest";
import { normalizarOrdemDjen, OPCOES_ORDEM_DJEN } from "./ordemPublicacoesDjen";

describe("ordem das publicações DJEN", () => {
  it("padrão é capturadas mais recentes", () => {
    expect(normalizarOrdemDjen(undefined)).toBe("captura_desc");
    expect(normalizarOrdemDjen("qualquer")).toBe("captura_desc");
  });
  it("aceita as opções pedidas, incluindo número do processo", () => {
    expect(normalizarOrdemDjen("processo")).toBe("processo");
    expect(OPCOES_ORDEM_DJEN.map((o) => o.value)).toEqual(
      ["captura_desc", "captura_asc", "disp_desc", "disp_asc", "pub_desc", "pub_asc", "processo"]);
  });
});
