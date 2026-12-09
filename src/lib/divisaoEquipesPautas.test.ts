import { test } from "node:test";
import { strict as assert } from "node:assert";
import { equipeDaPauta } from "./divisaoEquipesPautas";

test("Sudeste TRT 2 vai para a Dra. Tatiana", () => assert.equal(equipeDaPauta("Núcleo Sudeste", "0001234-56.2023.5.02.0001"), "tatiana"));
test("Noroeste Sul TRT 4 vai para a Dra. Priscila", () => assert.equal(equipeDaPauta("Núcleo Noroeste Sul", "0001234-56.2023.5.04.0001"), "priscila"));
test("Corporativas no TRT 2 vai para a Dra. Priscila", () => assert.equal(equipeDaPauta("Ações Corporativas", "0001234-56.2023.5.02.0001"), "priscila"));
test("Terceiros no TRT 4 vai para a Dra. Tatiana", () => assert.equal(equipeDaPauta("Núcleo de Terceiros", "0001234-56.2023.5.04.0001"), "tatiana"));
test("Complementação vai para a Dra. Priscila", () => assert.equal(equipeDaPauta("Complementação de Aposentadoria", "0001234-56.2023.5.15.0001"), "priscila"));
