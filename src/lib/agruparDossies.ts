/** Só dígitos do número do processo. */
export const digitosProcesso = (n: string | null | undefined) => (n || "").replace(/\D/g, "");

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

/** Texto com os dossiês de um processo (ou null quando não há dossiê conhecido). */
export function dossieDeProcesso(
  mapa: Map<string, string[]> | null | undefined,
  numero: string | null | undefined,
): string | null {
  if (!mapa) return null;
  const lista = mapa.get(digitosProcesso(numero));
  return lista && lista.length > 0 ? lista.join(" / ") : null;
}
