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
