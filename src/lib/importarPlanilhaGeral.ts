import { normalizarHorario } from "@/lib/planilhaPautas";
// Lê a planilha "Pautas de julgamento 2026" (uma aba por semana, 31 colunas fixas)
// para a planilha geral do menu Pautas de Julgamento TST.
import ExcelJS from "exceljs";
import { MODELO_GERAL } from "./planilhaPautas";
import type { LinhaPriscila } from "./importarPlanilhaPriscila";

function valor(v: any): any {
  if (v && typeof v === "object" && !(v instanceof Date)) {
    if ("result" in v) return valor(v.result);
    if ("richText" in v) return v.richText.map((x: any) => x.text).join("");
    if ("text" in v) return v.text;
    return null;
  }
  return v;
}
function data(v: any): string | null {
  v = valor(v);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const t = String(v ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10);
  const m = t.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4}|\d{2})$/);
  return m ? `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
}
function texto(v: any): string | null {
  v = valor(v);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const t = String(v ?? "").trim();
  return t ? t : null;
}
const segunda = (iso: string) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

/** "12. 27.04 a 01.05 Ok" → segunda-feira da semana, no ano informado. */
export function semanaDoNomeAba(nome: string, ano: number): string | null {
  const m = nome.match(/(\d{1,2})\.(\d{1,2})\s*a\s*\d{1,2}\.\d{1,2}/);
  if (!m) return null;
  return segunda(`${ano}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`);
}

function corFundo(cell: ExcelJS.Cell): string | null {
  const f: any = cell.fill;
  const argb: string | undefined = f?.type === "pattern" && f.pattern === "solid" ? f.fgColor?.argb : undefined;
  if (!argb) return null;
  const rgb = argb.slice(-6).toUpperCase();
  return rgb === "FFFFFF" ? null : rgb;
}

/** Ano do arquivo ("Pautas_de_julgamento_2027.xlsx"); sem ano no nome, vale o da data de julgamento. */
export function anoDoArquivo(nome: string): number | null { const m = nome.match(/(20\d{2})/); return m ? +m[1] : null; }

export async function lerPlanilhaGeral(buf: ArrayBuffer, nomeArquivo = ""): Promise<LinhaPriscila[]> {
  const anoArquivo = anoDoArquivo(nomeArquivo);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf.slice(0));
  const out: LinhaPriscila[] = [];
  for (const ws of wb.worksheets) {
    const cab = String(valor(ws.getRow(1).getCell(4).value) ?? "").toUpperCase();
    if (!cab.includes("PROCESSO")) continue;
    for (let r = 2; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const campos: Record<string, any> = {};
      const cores: Record<string, string> = {};
      MODELO_GERAL.forEach((c, i) => {
        const cell = row.getCell(i + 1);
        const v = c.tipo === "data" ? data(cell.value) : c.campo === "horario" ? normalizarHorario(cell.value instanceof Date ? cell.value : texto(cell.value)) : texto(cell.value);
        campos[c.campo] = v;
        const cor = corFundo(cell);
        if (cor && v != null) cores[c.campo] = cor;
      });
      if (!campos.processo_numero) continue;
      const ano = anoArquivo ?? (campos.data_julgamento ? +campos.data_julgamento.slice(0, 4) : new Date().getFullYear());
      campos.semana_inicio = semanaDoNomeAba(ws.name, ano) || (campos.data_julgamento ? segunda(campos.data_julgamento) : null);
      campos.aba_origem = ws.name.trim();
      out.push({ aba_planilha: "pauta", campos, cores });
    }
  }
  return out;
}
