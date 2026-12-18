import ExcelJS from "exceljs";
import {
  ROTULO_SITUACAO_ITEM, ROTULO_SITUACAO_SANEAMENTO, dataHoraBrasilia, nomesCamposDivergentes, resultadoDoItem,
  situacaoSaneamento, type ItemSaneamento, type Saneamento,
} from "./saneamentoCarteira";
import { rotuloCategoria } from "./resumoIaAcompanhamento";

/** Planilha do relatório de um saneamento: resumo + uma linha por processo. */
export async function baixarPlanilhaSaneamento(
  s: Saneamento, itens: ItemSaneamento[], coordenacao: string, quemFez: string,
) {
  const wb = new ExcelJS.Workbook();
  const resumo = wb.addWorksheet("Resumo");
  resumo.columns = [{ width: 32 }, { width: 44 }];
  const linhas: [string, string | number][] = [
    ["Saneamento da carteira", ""],
    ["Coordenação", coordenacao],
    ["Feito por", quemFez],
    ["Início", dataHoraBrasilia(s.iniciado_em)],
    ["Fim", dataHoraBrasilia(s.finalizado_em)],
    ["Situação", ROTULO_SITUACAO_SANEAMENTO[situacaoSaneamento(s)]],
    ["Processos escolhidos", s.total_processos],
    ["Consultados", s.consultados],
    ["Com novidade", s.com_novidade],
    ["Movimentações vistas", s.movimentacoes_vistas],
    ["Movimentações novas", s.movimentacoes_novas],
    ["Campos divergentes", s.divergencias],
    ["Partes atualizadas", s.partes_atualizadas],
    ["Andamentos registrados", s.andamentos_registrados],
    ["Campos vazios preenchidos", s.campos_preenchidos],
    ["Sem dados", s.sem_dados],
    ["Falhas", s.falhas],
    ["Já em consulta", s.ja_em_consulta],
    ["Não consultados", s.nao_consultados],
  ];
  linhas.forEach((l, i) => {
    const r = resumo.addRow(l);
    r.getCell(1).font = { bold: true, size: i === 0 ? 13 : 11 };
    r.getCell(2).alignment = { horizontal: "left" };
  });

  const ws = wb.addWorksheet("Processos");
  ws.columns = [
    { header: "Processo", width: 28 }, { header: "Partes", width: 50 }, { header: "Situação", width: 16 },
    { header: "Movimentações vistas", width: 14 }, { header: "Movimentações novas", width: 14 },
    { header: "Partes atualizadas", width: 12 }, { header: "Andamentos registrados", width: 14 },
    { header: "Campos preenchidos", width: 12 }, { header: "Campos divergentes", width: 12 },
    { header: "Quais campos divergem", width: 50 }, { header: "Categorias (IA)", width: 28 },
    { header: "Resultado", width: 60 }, { header: "Consultado em", width: 18 },
  ];
  const cab = ws.getRow(1);
  cab.font = { bold: true, color: { argb: "FFFFFFFF" } };
  cab.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  cab.height = 32;
  cab.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F3A5F" } }; });
  for (const i of itens) {
    const r = ws.addRow([
      i.numero ?? "", i.partes ?? "", ROTULO_SITUACAO_ITEM[i.situacao] ?? i.situacao,
      i.movimentacoes_vistas, i.movimentacoes_novas, i.partes_atualizadas, i.andamentos_registrados,
      i.campos_preenchidos, i.divergencias, nomesCamposDivergentes(i.campos_divergentes).join(", "),
      Object.entries(i.categorias_ia ?? {}).map(([k, v]) => `${rotuloCategoria(k) ?? k}: ${v}`).join(", "),
      resultadoDoItem(i), i.consultado_em ? dataHoraBrasilia(i.consultado_em) : "",
    ]);
    r.alignment = { vertical: "top", wrapText: true };
  }
  ws.views = [{ state: "frozen", ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 13 } };

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const d = dataHoraBrasilia(s.iniciado_em).replace(/\//g, "-").replace(/[: ]/g, "_");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `saneamento_carteira_${d}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
