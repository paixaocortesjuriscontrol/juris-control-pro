import { supabase } from "@/integrations/supabase/client";

/** Só dígitos do número do processo. */
export const digitosProcesso = (n: string | null | undefined) => (n || "").replace(/\D/g, "");

const mascararCnj = (d: string) =>
  d.length === 20 ? `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16)}` : d;

/** Agrupa linhas {processo, dossie} por dígitos do processo, sem repetir dossiês. */
export function agruparDossies(linhas: { processo: string | null; dossie: string | null }[], destino = new Map<string, string[]>()) {
  for (const l of linhas) {
    const d = digitosProcesso(l.processo);
    const dos = (l.dossie || "").trim();
    if (!d || !dos) continue;
    const lista = destino.get(d) || [];
    if (!lista.includes(dos)) lista.push(dos);
    destino.set(d, lista);
  }
  return destino;
}

/** Busca dossiês (Distribuição TST e, para os faltantes, Pautas TST). Somente leitura. */
export async function buscarDossiesPorProcesso(numeros: (string | null | undefined)[]): Promise<Map<string, string[]>> {
  const digitos = [...new Set(numeros.map(digitosProcesso).filter((d) => d.length >= 15))];
  const mapa = new Map<string, string[]>();
  const LOTE = 150;
  try {
    for (let i = 0; i < digitos.length; i += LOTE) {
      const lote = digitos.slice(i, i + LOTE);
      const variantes = [...new Set(lote.flatMap((d) => [d, mascararCnj(d)]))];
      const { data } = await supabase.from("dados_benner").select("processo, dossie").in("processo", variantes).not("dossie", "is", null);
      agruparDossies((data as any[]) || [], mapa);
    }
    const faltam = digitos.filter((d) => !mapa.has(d));
    for (let i = 0; i < faltam.length; i += LOTE) {
      const { data } = await supabase.from("pautas_tst").select("processo_digits, dossie").in("processo_digits", faltam.slice(i, i + LOTE)).not("dossie", "is", null);
      agruparDossies(((data as any[]) || []).map((r) => ({ processo: r.processo_digits, dossie: r.dossie })), mapa);
    }
  } catch (e) {
    console.warn("Falha ao buscar dossiês:", e);
  }
  return mapa;
}
