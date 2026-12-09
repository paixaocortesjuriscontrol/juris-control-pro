import { test as it } from "node:test";
import { strict as assert } from "node:assert";
import { expandirOcorrencias } from "@/utils/recorrencia";
import { lerAjusteDiaUtil, montarRrule } from "./recorrenciaDiaUtil";

const ano2027 = (ajuste: "antes" | "depois") =>
  expandirOcorrencias("2027-01-09T12:00:00", { tipo: "monthly", ajusteDiaUtil: ajuste }, new Date(2027, 0, 1), new Date(2027, 11, 31, 23, 59));

  it("antecipa sábado/domingo e mantém uma por mês", () => {
    const d = ano2027("antes");
    assert.equal(d.length, 12);
    assert.equal(d.every((x) => x.getDay() !== 0 && x.getDay() !== 6), true);
    assert.equal(d[0].getDate(), 8); // 09/01/2027 sábado -> sexta 08
    assert.equal(d[1].getDate(), 9); // 09/02/2027 terça
    assert.equal(d[9].getDate(), 8); // 09/10/2027 sábado -> 08
  });
  it("adia para o próximo dia útil", () => {
    const d = ano2027("depois");
    assert.equal(d[0].getDate(), 11);
    assert.equal(new Set(d.map((x) => x.getMonth())).size, 12);
  });
  it("grava e lê a opção na regra", () => {
    const r = montarRrule("monthly", 1, "2027-12-09", "antes");
    assert.equal(r, "FREQ=MONTHLY;INTERVAL=1;UNTIL=20271209T235959Z;BYUTIL=ANTES");
    assert.equal(lerAjusteDiaUtil(r), "antes");
    assert.equal(lerAjusteDiaUtil("FREQ=MONTHLY;INTERVAL=1"), "nenhum");
  });

