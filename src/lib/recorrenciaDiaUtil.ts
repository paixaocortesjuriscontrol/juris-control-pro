import { ehFeriado, anteciparParaDiaUtil } from "@/lib/feriados";

/** Ajuste de série mensal para cair só em dia útil, guardado em recorrencia_rrule como BYUTIL=ANTES|DEPOIS. */
export type AjusteDiaUtil = "nenhum" | "antes" | "depois";

export function lerAjusteDiaUtil(rrule: string | null | undefined): AjusteDiaUtil {
  const m = /BYUTIL=(ANTES|DEPOIS)/i.exec(String(rrule ?? ""));
  if (!m) return "nenhum";
  return m[1].toUpperCase() === "ANTES" ? "antes" : "depois";
}

export function montarRrule(tipo: string, intervalo: number, fim: string, ajuste: AjusteDiaUtil): string | null {
  if (!tipo || tipo === "nenhuma") return null;
  let r = `FREQ=${tipo.toUpperCase()};INTERVAL=${intervalo}`;
  if (fim) r += `;UNTIL=${fim.replace(/-/g, "")}T235959Z`;
  if (tipo === "monthly" && ajuste !== "nenhum") r += `;BYUTIL=${ajuste === "antes" ? "ANTES" : "DEPOIS"}`;
  return r;
}

/** Move a ocorrência para o dia útil anterior/seguinte (fins de semana e feriados da coordenação). */
export function ajustarParaDiaUtil(data: Date, ajuste: AjusteDiaUtil, coordenacaoId?: string | null): Date {
  if (ajuste === "antes") return anteciparParaDiaUtil(data, coordenacaoId);
  if (ajuste === "depois") {
    const d = new Date(data);
    for (let i = 0; i < 30; i++) {
      const dow = d.getDay();
      if (dow !== 0 && dow !== 6 && !ehFeriado(d, coordenacaoId)) break;
      d.setDate(d.getDate() + 1);
    }
    return d;
  }
  return data;
}

/** Item já salvo: grava a escolha na hora (a barra "Toda a série" só muda a situação). */
export async function salvarAjusteDiaUtilItem(
  tarefaId: string,
  tipo: string,
  intervalo: number,
  fim: string,
  ajuste: AjusteDiaUtil,
): Promise<void> {
  const { supabase } = await import("@/integrations/supabase/client");
  const { error } = await supabase
    .from("tarefas")
    .update({ recorrencia_rrule: montarRrule(tipo, intervalo, fim, ajuste) } as any)
    .eq("id", tarefaId);
  if (error) throw error;
}
