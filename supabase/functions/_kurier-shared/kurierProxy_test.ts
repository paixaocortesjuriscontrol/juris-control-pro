import { buildKurierProxyUrl } from "./kurierProxy.ts";

function igual(atual: unknown, esperado: unknown) {
  if (atual !== esperado) throw new Error(`Esperado ${esperado}, recebido ${atual}`);
}

Deno.test("proxy Kurier usa a rota /kurier e preserva a consulta codificada", () => {
  const alvo = "https://www.kurierservicos.com.br/wsservicos/api/KJuridico/ConsultarPublicacoesPersonalizado?data=2026-12-31";
  const url = buildKurierProxyUrl("https://djen-hostinger.juriscontrol.adv.br/", alvo);
  igual(url, `https://djen-hostinger.juriscontrol.adv.br/kurier?url=${encodeURIComponent(alvo)}`);
});

Deno.test("proxy Kurier recusa destino fora do domínio oficial", () => {
  let erro = "";
  try { buildKurierProxyUrl("https://djen-hostinger.juriscontrol.adv.br", "https://exemplo.com/teste"); } catch (e) { erro = String(e); }
  igual(erro.includes("Destino Kurier não permitido"), true);
});

Deno.test("proxy Kurier exige base HTTPS", () => {
  let erro = "";
  try { buildKurierProxyUrl("http://localhost:8092", "https://www.kurierservicos.com.br/wsservicos/api/KJuridico/ConsultarPublicacoes"); } catch (e) { erro = String(e); }
  igual(erro.includes("URL do proxy Kurier inválida"), true);
});
