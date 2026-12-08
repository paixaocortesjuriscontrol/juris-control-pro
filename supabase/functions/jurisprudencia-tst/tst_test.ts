import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { baseUrlDaConfig, BASE_URL_RESERVA, montarCorpoPesquisa, limparHtml, numeracaoUnica } from "./tst.ts";

Deno.test("endereço vem da configuração do TST", () => {
  assertEquals(baseUrlDaConfig({ base_url: "https://jurisprudencia-backend.tst.jus.br" }), "https://jurisprudencia-backend.tst.jus.br");
  assertEquals(baseUrlDaConfig({ base_url: "https://novo.tst.jus.br/" }), "https://novo.tst.jus.br");
});
Deno.test("endereço estranho ou ausente usa a reserva", () => {
  assertEquals(baseUrlDaConfig({ base_url: "https://evil.com" }), BASE_URL_RESERVA);
  assertEquals(baseUrlDaConfig(null), BASE_URL_RESERVA);
});
Deno.test("corpo da pesquisa", () => {
  const c = montarCorpoPesquisa({ todas: " horas extras ", sem: "rural" });
  assertEquals(c.e, "horas extras");
  assertEquals(c.naoContem, "rural");
  assertEquals(c.tipos, ["ACORDAO"]);
  assertEquals(c.orgao, "TST");
  assertEquals(c.ordenacao, "data");
});
Deno.test("número CNJ dividido", () => {
  assertEquals(numeracaoUnica("0002211-69.2014.5.02.0088"), { numero: "0002211", digito: "69", ano: "2014", orgao: "5", tribunal: "02", vara: "0088" });
});
Deno.test("limpeza do inteiro teor", () => {
  const h = limparHtml('<html><body><p onclick="x()">Oi</p><script>alert(1)</script><a href="javascript:x">l</a></body></html>');
  assertEquals(h, "<p>Oi</p><a >l</a>");
});
