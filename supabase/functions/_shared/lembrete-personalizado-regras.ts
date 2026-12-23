export type LembretePersonalizado = {dias: number; uteis: boolean};
export function lembretesDoItem(item: any): LembretePersonalizado[] {
  if (Array.isArray(item.lembretes_personalizados)) return item.lembretes_personalizados;
  return item.lembrete_dias == null ? [] : [{dias: item.lembrete_dias, uteis: item.lembrete_uteis === true}];
}
const DIA = 86400000;
export const dataBRT = (valor: string) => valor.length <= 10 ? valor : new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date(valor));
const date = (s: string) => new Date(`${s.slice(0, 10)}T12:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
export const encerrado = (s: string) => ["cumprido", "concluido", "concluida", "concluido_sem_sucesso", "cancelado", "cancelado_oculto", "tratado", "ignorado"].includes(s);
export const chaveLembrete = (tipo: string, id: string, referencia: string, dias: number, uteis: boolean, canal: string, destinatario: string) => JSON.stringify(["lembrete", tipo, id, referencia, dias, uteis, canal, destinatario]);
export function referenciasLembrete(item: any, tabela: string, hoje: string, feriado: (d: string) => boolean = () => false): {referencia: string; ocorrencia: string}[] {
  const base = tabela === "tarefas" ? item.data_vencimento : tabela === "audiencias_detectadas" ? item.data_audiencia : item.data_inicio;
  if (!base) return [];
  const inicio = dataBRT(base);
  const referencia = tabela === "tarefas" && String(item.tipo_tarefa).toUpperCase().includes("PRAZO") ? item.data_fatal || inicio : inicio;
  if (!item.recorrente || !item.recorrencia_tipo || item.recorrencia_tipo === "nenhuma") return [{ referencia: dataBRT(referencia), ocorrencia: inicio }];
  const limite = date(hoje); limite.setUTCDate(limite.getUTCDate() + Math.max(370, item.lembrete_dias * 8 + 370));
  const fim = item.recorrencia_fim ? date(item.recorrencia_fim) : limite;
  const step = Math.max(1, Number(item.recorrencia_intervalo || 1));
  const offset = (date(dataBRT(referencia)).getTime() - date(inicio).getTime()) / DIA;
  const out: {referencia: string; ocorrencia: string}[] = [];
  let cursor = date(inicio);
  const tipo = String(item.recorrencia_tipo).toLowerCase();
  const mensal = ["monthly", "mensal"].includes(tipo);
  const anual = ["yearly", "annual", "anual"].includes(tipo);
  const adicionarMes = (meses: number) => {
    const dia = cursor.getUTCDate(); cursor.setUTCDate(1); cursor.setUTCMonth(cursor.getUTCMonth() + meses);
    const ultimo = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0)).getUTCDate(); cursor.setUTCDate(Math.min(dia, ultimo));
  };
  const inserir = (d: Date) => {
    if (d > fim || d > limite) return;
    const occ = new Date(d);
    if (mensal && /BYUTIL=(ANTES|DEPOIS)/i.test(item.recorrencia_rrule || "")) {
      const dir = /BYUTIL=ANTES/i.test(item.recorrencia_rrule) ? -1 : 1;
      for (let k = 0; k < 366; k++) {
        if (![0,6].includes(occ.getUTCDay()) && !feriado(iso(occ))) break;
        occ.setUTCDate(occ.getUTCDate() + dir);
      }
    }
    const ref = new Date(occ); ref.setUTCDate(ref.getUTCDate() + offset);
    if (iso(ref) >= hoje) out.push({referencia: iso(ref), ocorrencia: iso(occ)});
  };
  // Iteration covers old series rather than stopping after the first 200 dates.
  for (let n = 0; n < 100000 && cursor <= fim && cursor <= limite; n++) {
    if (["weekly", "semanal"].includes(tipo) && item.recorrencia_dias_semana?.length) {
      for (const dia of item.recorrencia_dias_semana) { const d = new Date(cursor); d.setUTCDate(d.getUTCDate() + (dia - d.getUTCDay() + 7) % 7); inserir(d); }
    } else if (!["weekdays", "uteis", "úteis", "dias_uteis"].includes(tipo) || ![0,6].includes(cursor.getUTCDay())) inserir(cursor);
    if (mensal) adicionarMes(step);
    else if (anual) adicionarMes(12 * step);
    else if (["daily", "diaria", "diario", "diário"].includes(tipo)) cursor.setUTCDate(cursor.getUTCDate() + step);
    else if (["weekly", "semanal"].includes(tipo)) cursor.setUTCDate(cursor.getUTCDate() + step * 7);
    else if (["weekdays", "uteis", "úteis", "dias_uteis"].includes(tipo)) { do { cursor.setUTCDate(cursor.getUTCDate()+1); } while ([0,6].includes(cursor.getUTCDay())); }
    else break;
  }
  return [...new Map(out.map(x => [x.ocorrencia, x])).values()];
}

export function calcularLembrete(data: string, dias: number, uteis: boolean, feriado: (d: string) => boolean = () => false): string {
  if (!Number.isInteger(dias) || dias < 0 || dias > 3660) throw new Error("Antecedência inválida");
  const d = date(data); if (Number.isNaN(d.getTime())) throw new Error("Data inválida");
  for (let restantes = dias; restantes > 0;) {
    d.setUTCDate(d.getUTCDate() - 1);
    if (!uteis || ![0,6].includes(d.getUTCDay()) && !feriado(iso(d))) restantes--;
  }
  return iso(d);
}
