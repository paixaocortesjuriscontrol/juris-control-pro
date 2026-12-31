import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { filaValida, textoTotalFila } from "./kurierFila";

describe("fila do Kurier", () => {
  it("não mostra zero quando o Kurier não informou", () => {
    assert.equal(textoTotalFila({ total_geral: null, logins_sem_resposta: 11 }), "fila não informada pelo Kurier");
  });
  it("mostra o total e avisa dos logins sem resposta", () => {
    assert.equal(textoTotalFila({ total_geral: 0, logins_sem_resposta: 0 }), "nenhuma publicação na fila");
    assert.equal(textoTotalFila({ total_geral: 1, logins_sem_resposta: 0 }), "1 publicação ainda na fila");
    assert.equal(textoTotalFila({ total_geral: 42, logins_sem_resposta: 2 }), "42 publicações ainda na fila (2 login(s) sem resposta)");
  });
  it("ignora registro antigo sem a fila", () => {
    assert.equal(filaValida(null), null);
    assert.equal(filaValida({ tracks: [] }), null);
  });
});
