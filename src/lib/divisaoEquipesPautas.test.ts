import { describe, expect, it } from "bun:test";
import { equipeDaPauta } from "./divisaoEquipesPautas";

describe("equipeDaPauta", () => {
  it("Sudeste TRT 2 vai para a Dra. Tatiana", () => expect(equipeDaPauta("Núcleo Sudeste", "0001234-56.2023.5.02.0001")).toBe("tatiana"));
  it("Noroeste Sul TRT 4 vai para a Dra. Priscila", () => expect(equipeDaPauta("Núcleo Noroeste Sul", "0001234-56.2023.5.04.0001")).toBe("priscila"));
  it("Corporativas no TRT 2 vai para a Dra. Priscila", () => expect(equipeDaPauta("Ações Corporativas", "0001234-56.2023.5.02.0001")).toBe("priscila"));
  it("Terceiros no TRT 4 vai para a Dra. Tatiana", () => expect(equipeDaPauta("Núcleo de Terceiros", "0001234-56.2023.5.04.0001")).toBe("tatiana"));
  it("Complementação vai para a Dra. Priscila", () => expect(equipeDaPauta("Complementação de Aposentadoria", "0001234-56.2023.5.15.0001")).toBe("priscila"));
});
