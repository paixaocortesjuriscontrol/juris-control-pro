import { normalizarHorario } from "@/lib/planilhaPautas";
// Lê a planilha da equipe da Dra. Priscila (abas PRAZOS 2026, Memoriais, Dados e Controle)
// e devolve as linhas no formato de pautas_tst, com as cores de cada célula.
import ExcelJS from "exceljs";
import { colunasDaAba, type AbaPlanilha } from "./planilhaPautas";

export interface LinhaPriscila { aba_planilha: AbaPlanilha; campos: Record<string, any>; cores: Record<string, string> }

const ABA_POR_NOME: [RegExp, AbaPlanilha][] = [[/^prazos/i, "prazos"], [/^memoria/i, "memoriais"], [/^dados/i, "dados"], [/^controle/i, "controle"]];

function iso(v: any): string | null {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const t = String(v ?? "").trim();
  const r = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (!r) return null;
  const y = r[3].length === 2 ? 2000 + +r[3] : +r[3];
  return `${y}-${r[2].padStart(2, "0")}-${r[1].padStart(2, "0")}`;
}

function texto(v: any): string | null {
  if (v == null) return null;
  if (typeof v === "object") {
    if ("richText" in v) v = v.richText.map((x: any) => x.text).join("");
    else if ("result" in v) v = v.result;
    else if ("text" in v) v = v.text;
  }
  const t = String(v ?? "").trim();
  return t ? t : null;
}

/** Cor de preenchimento explícita (RGB) da célula; branco/tema padrão não conta. */
function corFundo(cell: ExcelJS.Cell): string | null {
  const f: any = cell.fill;
  const argb: string | undefined = f?.type === "pattern" && f.pattern === "solid" ? f.fgColor?.argb : undefined;
  if (!argb) return null;
  const rgb = argb.slice(-6).toUpperCase();
  return rgb === "FFFFFF" ? null : rgb;
}

export async function lerPlanilhaPriscila(buf: ArrayBuffer): Promise<LinhaPriscila[]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf.slice(0));
  const out: LinhaPriscila[] = [];
  wb.eachSheet((ws) => {
    const aba = ABA_POR_NOME.find(([re]) => re.test(ws.name.trim()))?.[1];
    if (!aba) return;
    const cols = colunasDaAba(aba, "priscila");
    // Memoriais não tem linha de títulos: os dados começam na linha 1.
    const primeira = aba === "memoriais" ? 1 : 2;
    for (let r = primeira; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const campos: Record<string, any> = {};
      const cores: Record<string, string> = {};
      let algum = false;
      cols.forEach((c, i) => {
        const cell = row.getCell(i + 1);
        const v = c.tipo === "data" ? iso(cell.value) : c.campo === "horario" ? normalizarHorario(cell.value instanceof Date ? cell.value : texto(cell.value)) : texto(cell.value);
        campos[c.campo] = v;
        if (v != null) algum = true;
        const cor = corFundo(cell);
        if (cor && v != null) cores[c.campo] = cor;
      });
      if (algum) out.push({ aba_planilha: aba, campos, cores });
    }
  });
  return out;
}
