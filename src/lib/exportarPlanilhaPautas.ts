import * as XLSX from "xlsx-js-style";
import type { PautaTst } from "@/hooks/usePautasTst";
import { abasDaEquipe, COR_SEPARADOR, colunasDaAba, abaDaPauta, montarLinhas, corDaCelula, corDoTexto, normalizarHorario, type AbaPlanilha, type ModeloEquipe } from "./planilhaPautas";

const borda = { style: "thin", color: { rgb: "000000" } };
const BORDAS = { top: borda, bottom: borda, left: borda, right: borda };
const serial = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000;
};

function folha(pautas: PautaTst[], aba: AbaPlanilha, equipe: ModeloEquipe) {
  const info = abasDaEquipe(equipe).find((x) => x.id === aba)!;
  const cols = colunasDaAba(aba, equipe);
  const ws: any = {};
  const rows: any[] = [];
  let r = 0;
  const put = (c: number, cell: any) => { ws[XLSX.utils.encode_cell({ r, c })] = cell; };
  const linhas = montarLinhas(pautas, aba);
  const cabecalho = () => {
    cols.forEach((c, i) => put(i, {
      t: "s", v: c.titulo,
      s: { font: { name: "Calibri", sz: 12, bold: !!c.tituloNegrito, color: { rgb: corDoTexto(info.cabecalho) } }, fill: { patternType: "solid", fgColor: { rgb: info.cabecalho } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: BORDAS },
    }));
    rows[r] = { hpt: info.alturaLinha }; r++;
  };
  if (aba !== "audiencias") cabecalho();
  let primeiroMes = true;
  for (const l of linhas) {
    if (l.tipo === "mes") {
      if (!primeiroMes) r++;
      put(0, { t: "s", v: l.rotulo, s: { font: { name: "Calibri", sz: 12, bold: true, color: { rgb: "FFFFFF" } }, fill: { patternType: "solid", fgColor: { rgb: "FF0000" } }, alignment: { horizontal: "left", vertical: "center" } } });
      r++; cabecalho(); primeiroMes = false; continue;
    }
    if (l.tipo === "separador") {
      cols.forEach((_, i) => put(i, { t: "s", v: "", s: { fill: { patternType: "solid", fgColor: { rgb: COR_SEPARADOR } } } }));
      rows[r] = { hpt: 9 }; r++; continue;
    }
    cols.forEach((c, i) => {
      const v = (l.pauta as any)[c.campo];
      const fundo = corDaCelula(l.pauta, c);
      const s = { font: { name: "Calibri", sz: 12, bold: !!c.negrito, color: { rgb: corDoTexto(fundo) } }, fill: { patternType: "solid", fgColor: { rgb: fundo } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: BORDAS };
      put(i, c.tipo === "data" && v ? { t: "n", v: serial(String(v)), z: "dd/mm/yyyy", s } : { t: "s", v: v == null ? "" : c.campo === "horario" ? (normalizarHorario(v) ?? "") : String(v), s });
    });
    rows[r] = { hpt: info.alturaLinha }; r++;
  }
  ws["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(r - 1, 0), c: cols.length - 1 } });
  ws["!cols"] = cols.map((c) => ({ wch: c.largura }));
  ws["!rows"] = rows;
  return ws;
}

export function exportarPlanilhaPautas(pautas: PautaTst[], nomeArquivo: string, equipe: ModeloEquipe = "tatiana") {
  const wb = XLSX.utils.book_new();
  for (const a of abasDaEquipe(equipe)) XLSX.utils.book_append_sheet(wb, folha(pautas.filter((p) => abaDaPauta(p) === a.id), a.id, equipe), a.titulo);
  XLSX.writeFile(wb, nomeArquivo);
}
