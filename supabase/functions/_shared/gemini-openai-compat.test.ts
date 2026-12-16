import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { esquemaParaGemini } from "./gemini-openai-compat.ts";

Deno.test("esquema de resposta perde os campos que o Gemini recusa, em todos os níveis", () => {
  const limpo = esquemaParaGemini({
    type: "object", additionalProperties: false, strict: true,
    properties: {
      buscas: { type: "array", minItems: 2, items: { type: "object", additionalProperties: false, properties: { termo: { type: "string" } }, required: ["termo"] } },
    },
    required: ["buscas"],
  });
  assertEquals(limpo, {
    type: "object",
    properties: {
      buscas: { type: "array", minItems: 2, items: { type: "object", properties: { termo: { type: "string" } }, required: ["termo"] } },
    },
    required: ["buscas"],
  });
});

Deno.test("campo da resposta chamado como palavra do esquema é preservado", () => {
  const limpo = esquemaParaGemini({ type: "object", properties: { strict: { type: "boolean" } } });
  assertEquals(limpo, { type: "object", properties: { strict: { type: "boolean" } } });
});
