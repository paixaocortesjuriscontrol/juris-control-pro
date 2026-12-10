import { test } from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { lerPlanilhaTatiana } from "./importarPlanilhaTatiana";
import { escopoUploadPautas } from "./escopoUploadPautas";

async function buffer(wb: ExcelJS.Workbook) {
  const bytes = await wb.xlsx.writeBuffer();
  return new Uint8Array(bytes).buffer;
}

test("Tatiana importa as três abas e os campos pelo título, mesmo fora de ordem", async () => {
  const wb = new ExcelJS.Workbook();
  const agenda = wb.addWorksheet("Agenda");
  agenda.addRow(["PROCESSO", "PUB", "DOSSIÊ", "FATAL", "EQUIPE", "OBSERVAÇÕES"]);
  agenda.addRow(["0000001-01.2026.5.01.0001", "03/11/2026", "12/34", "14/12/2026", "Sudeste", "Nota"]);
  agenda.getCell("F2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFF00" } };
  agenda.addRow([]); // separador
  agenda.addRow(["PROCESSO", "PUB", "DOSSIÊ", "FATAL", "EQUIPE"]); // cabeçalho repetido
  const aud = wb.addWorksheet("Audiências");
  aud.addRow(["DATA", "HORÁRIO", "DOSSIÊ", "PROCESSO", "RÉU", "AUTOR"]);
  aud.addRow([new Date("2026-12-15T00:00:00Z"), "14:30", "56/78", "0000002-02.2026.5.02.0002", "Banco", "Maria"]);
  const disp = wb.addWorksheet("Dispensas");
  disp.addRow(["PUB.", "PRAZO", "DOSSIÊ", "PROCESSO", "SITUAÇÃO"]);
  disp.addRow([46370, "16/12/2026", "90/12", "0000003-03.2026.5.03.0003", "Dispensado"]);
  wb.addWorksheet("Sem dados").addRow(["Texto isolado"]);
  const linhas = await lerPlanilhaTatiana(await buffer(wb), "2026-12-07");
  assert.equal(linhas.length, 3);
  assert.deepEqual(linhas.map(l => l.aba_planilha), ["agenda", "audiencias", "dispensas"]);
  assert.equal(linhas[0].campos.data_publicacao, "2026-11-03");
  assert.equal(linhas[0].campos.semana_inicio, "2026-12-14");
  assert.equal(linhas[0].cores.observacoes, "FFFF00");
  assert.equal(linhas[1].campos.reclamante, "Maria");
  assert.equal(linhas[1].campos.data_julgamento, "2026-12-15");
  assert.equal(linhas[2].campos.data_publicacao, "2026-12-14");
});

test("Tatiana preserva a semana da aba e usa a selecionada nas linhas sem datas", async () => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("46. 14.12 a 18.12");
  ws.addRow(["PROCESSO", "DOSSIÊ", "PUB"]);
  ws.addRow(["0000001-01.2026.5.01.0001", "12/34", "03/11/2026"]);
  const agenda = wb.addWorksheet("Agenda");
  agenda.addRow(["PROCESSO", "DOSSIÊ"]);
  agenda.addRow(["0000002-02.2026.5.02.0002", "56/78"]);
  const linhas = await lerPlanilhaTatiana(await buffer(wb), "2026-12-07", "Agenda 2026.xlsx");
  assert.equal(linhas[0].campos.semana_inicio, "2026-12-14");
  assert.equal(linhas[1].campos.semana_inicio, "2026-12-07");
  assert.equal(linhas[1].campos.aba_origem, "Agenda");
});

for (const equipe of ["tatiana", "priscila"] as const) {
  test(`Substituição da ${equipe} exige equipe, coordenação e origem planilha`, () => {
    const filtros: [string, string][] = [];
    const query = { eq(campo: string, valor: string) { filtros.push([campo, valor]); return this; } };
    assert.equal(escopoUploadPautas(query, equipe, "coord-a"), query);
    assert.deepEqual(filtros, [["planilha_equipe", equipe], ["coordenacao_id", "coord-a"], ["origem", "planilha"]]);
  });
}

test("Arquivo sem linhas reconhecidas não gera dados para substituir", async () => {
  const wb = new ExcelJS.Workbook();
  wb.addWorksheet("Agenda").addRow(["Um texto", "Sem cabeçalho"]);
  assert.deepEqual(await lerPlanilhaTatiana(await buffer(wb), "2026-12-07"), []);
});
