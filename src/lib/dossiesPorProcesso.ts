import { supabase } from "@/integrations/supabase/client";

import { agruparDossies, anexarEquipes, digitosProcesso } from "./agruparDossies";
export { digitosProcesso, dossieDeProcesso, equipeDeProcesso } from "./agruparDossies";

const mascararCnj = (d: string) =>
  d.length === 20 ? `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16)}` : d;

/**
 * Busca dossiês e equipes (Distribuição TST e, para os faltantes, Pautas TST). Somente leitura.
 * As equipes ficam anexadas ao mapa e são lidas com `equipeDeProcesso`.
 */
export async function buscarDossiesPorProcesso(numeros: (string | null | undefined)[]): Promise<Map<string, string[]>> {
  const digitos = [...new Set(numeros.map(digitosProcesso).filter((d) => d.length >= 15))];
  const mapa = new Map<string, string[]>();
  const comEquipe = new Set<string>();
  const LOTE = 150;
  try {
    for (let i = 0; i < digitos.length; i += LOTE) {
      const lote = digitos.slice(i, i + LOTE);
      const variantes = [...new Set(lote.flatMap((d) => [d, mascararCnj(d)]))];
      const { data } = await supabase.from("dados_benner").select("processo, dossie, equipe").in("processo", variantes);
      const linhas = (data as any[]) || [];
      agruparDossies(linhas, mapa);
      anexarEquipes(mapa, linhas);
      linhas.forEach((r) => { if ((r.equipe || "").trim()) comEquipe.add(digitosProcesso(r.processo)); });
    }
    const faltam = digitos.filter((d) => !mapa.has(d) || !comEquipe.has(d));
    for (let i = 0; i < faltam.length; i += LOTE) {
      const { data } = await supabase.from("pautas_tst").select("processo_digits, dossie, equipe").in("processo_digits", faltam.slice(i, i + LOTE));
      const linhas = ((data as any[]) || []).map((r) => ({ processo: r.processo_digits, dossie: r.dossie, equipe: r.equipe }));
      agruparDossies(linhas.filter((l) => !mapa.has(digitosProcesso(l.processo))), mapa);
      anexarEquipes(mapa, linhas.filter((l) => !comEquipe.has(digitosProcesso(l.processo))));
    }
  } catch (e) {
    console.warn("Falha ao buscar dossiês:", e);
  }
  return mapa;
}
