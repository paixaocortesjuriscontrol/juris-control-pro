import { normalizarHorario } from "@/lib/planilhaPautas";
import ExcelJS from "exceljs";
import { colunasDaAba, type AbaPlanilha } from "./planilhaPautas";
import { COLUNAS_PAUTA, segundaDaSemana } from "./pautasSemanaExport";
import type { LinhaPriscila } from "./importarPlanilhaPriscila";

const normalizar = (v: unknown) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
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
  if (typeof v === "number" && v > 0 && v < 100000) return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10);
  const t = String(v ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const m = t.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4}|\d{2})$/);
  return m ? `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
}

/** Agenda 2027 e exportações da tela: identifica as colunas pelo título, não pela posição. */
export async function lerPlanilhaTatiana(buf: ArrayBuffer, semanaAtual: string, nomeArquivo = ""): Promise<LinhaPriscila[]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf.slice(0));
  const linhas: LinhaPriscila[] = [];
  for (const ws of wb.worksheets) {
    const nome = normalizar(ws.name);
    const aba: AbaPlanilha = nome.includes("AUDIEN") ? "audiencias" : nome.includes("DISPEN") ? "dispensas" : "agenda";
    const cols = colunasDaAba(aba, "tatiana");
    const campos = new Map(cols.flatMap(c => [[normalizar(c.titulo), c.campo], [normalizar(c.campo), c.campo]] as [string, string][]));
    COLUNAS_PAUTA.forEach(([titulo, campo]) => campos.set(normalizar(titulo), campo));
    for (const alias of ["NUMERODOPROCESSO", "NUMEROPROCESSO", "PROCESSO"]) campos.set(alias, "processo_numero");
    const datas = new Set<string>(cols.filter(c => c.tipo === "data").map(c => c.campo));
    let inicio = 0;
    let indices: { coluna: number; campo: string }[] = [];
    for (let r = 1; r <= Math.min(ws.rowCount, 15); r++) {
      const encontrados: typeof indices = [];
      ws.getRow(r).eachCell((cell, coluna) => {
        const campo = campos.get(normalizar(valor(cell.value)));
        if (campo) encontrados.push({ coluna, campo });
      });
      if (encontrados.some(c => c.campo === "processo_numero") && encontrados.length >= 2) { inicio = r; indices = encontrados; break; }
    }
    if (!inicio) continue;
    // Abas semanais antigas guardam a semana no nome; as abas do modelo usam a data da linha.
    const periodo = ws.name.match(/\b(\d{1,2})[/.](\d{1,2})\s*a\s*\d{1,2}[/.]\d{1,2}/i);
    const ano = (nomeArquivo.match(/\b(20\d{2})\b/) || [])[1] || semanaAtual.slice(0, 4);
    const semanaAba = periodo ? segundaDaSemana(`${ano}-${periodo[2].padStart(2, "0")}-${periodo[1].padStart(2, "0")}`) : null;
    for (let r = inicio + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const valores: Record<string, any> = {};
      const cores: Record<string, string> = {};
      for (const { coluna, campo } of indices) {
        const cell = row.getCell(coluna);
        const v = valor(cell.value);
        valores[campo] = datas.has(campo) ? data(v) : campo === "horario" ? normalizarHorario(v) : String(v ?? "").trim() || null;
        const fill: any = cell.fill;
        const rgb = fill?.type === "pattern" && fill.pattern === "solid" ? fill.fgColor?.argb?.slice(-6).toUpperCase() : null;
        if (rgb && rgb !== "FFFFFF" && valores[campo] != null) cores[campo] = rgb;
      }
      // Ignora linhas separadoras, títulos repetidos e linhas apenas formatadas.
      if ((!valores.processo_numero && !valores.dossie) || normalizar(valores.processo_numero) === "PROCESSO") continue;
      const referencia = valores.data_julgamento || valores.data_fatal || valores.data_publicacao;
      valores.semana_inicio = semanaAba || (referencia ? segundaDaSemana(referencia) : semanaAtual);
      valores.aba_origem = ws.name;
      linhas.push({ aba_planilha: aba, campos: valores, cores });
      if (r % 300 === 0) await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
  }
  return linhas;
}
