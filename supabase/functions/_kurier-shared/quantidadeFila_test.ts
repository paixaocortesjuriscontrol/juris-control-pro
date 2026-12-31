import { consultarFilaKurier, etapasSemConfirmar, filaEsvaziou, lerTotalFila } from "./quantidadeFila.ts";

function igual(atual: unknown, esperado: unknown) {
  if (atual !== esperado) throw new Error(`Esperado ${esperado}, recebido ${atual}`);
}

const cred = (login: string) => ({ id: `id-${login}`, login, senha_encrypted: "x" });

Deno.test("fila: número simples, texto entre aspas e JSON com campo conhecido", () => {
  igual(lerTotalFila("12"), 12);
  igual(lerTotalFila(" 0 \n"), 0);
  igual(lerTotalFila('"7"'), 7);
  igual(lerTotalFila('{"Quantidade": 31}'), 31);
  igual(lerTotalFila('{"total":"4"}'), 4);
});

Deno.test("fila: resposta não reconhecida nunca vira zero", () => {
  igual(lerTotalFila(""), null);
  igual(lerTotalFila("<html>erro</html>"), null);
  igual(lerTotalFila('{"mensagem":"ok"}'), null);
  igual(lerTotalFila("[]"), null);
  igual(lerTotalFila("-3"), null);
});

Deno.test("fila: falha de um login não zera os demais nem entra no total", async () => {
  const r = await consultarFilaKurier(
    [cred("a"), cred("b"), cred("c"), cred("d")],
    async (c) => {
      if (c.login === "b") throw new Error("Proxy da Hostinger não repassou a chamada ao Kurier (HTTP 502)");
      if (c.login === "c") return { status: 401, texto: "" };
      if (c.login === "d") return { status: 200, texto: "indisponível" };
      return { status: 200, texto: "9" };
    },
  );
  igual(r.total_geral, 9);
  igual(r.logins_sem_resposta, 3);
  igual(r.por_login[0].total, 9);
  igual(r.por_login[1].total, null);
  igual(String(r.por_login[1].erro).includes("Hostinger"), true);
  igual(r.por_login[2].erro, "HTTP 401 — login ou senha recusados pela Kurier");
  igual(String(r.por_login[3].erro).startsWith("Resposta não reconhecida"), true);
});

Deno.test("fila: sem nenhuma resposta o total fica não informado", async () => {
  const r = await consultarFilaKurier([cred("a")], async () => ({ status: 500, texto: "" }));
  igual(r.total_geral, null);
  igual(r.logins_sem_resposta, 1);
});

Deno.test("busca só encerra o login quando tudo o que o Kurier devolveu foi processado", () => {
  igual(filaEsvaziou(30, 5, 50), false); // devolveu 30, processou 5: ainda há 25
  igual(filaEsvaziou(50, 5, 50), false);
  igual(filaEsvaziou(5, 5, 50), true);
  igual(filaEsvaziou(3, 5, 50), true);
  igual(filaEsvaziou(0, 5, 50), true);
});

Deno.test("etapas sem confirmação são contadas em sequência e zeram ao confirmar", () => {
  igual(etapasSemConfirmar(0, 5, 0), 1);
  igual(etapasSemConfirmar(1, 5, 0), 2);
  igual(etapasSemConfirmar(1, 5, 3), 0);
  igual(etapasSemConfirmar(1, 0, 0), 0);
});
