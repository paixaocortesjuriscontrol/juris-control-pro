import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { useIsMobile } from "./use-mobile.tsx";

for (const [largura, esperado] of [[390, true], [1527, false]] as const) {
  test(`identifica ${largura}px antes dos efeitos para decidir o foco inicial`, () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, "window");
    Object.defineProperty(globalThis, "window", { configurable: true, value: {
      matchMedia: () => ({ matches: largura < 768 }),
    } });
    let inicial: boolean | undefined;
    function PrimeiroRender() { inicial = useIsMobile(); return null; }
    try {
      renderToString(createElement(PrimeiroRender));
      assert.equal(inicial, esperado);
    } finally {
      if (original) Object.defineProperty(globalThis, "window", original);
      else Reflect.deleteProperty(globalThis, "window");
    }
  });
}