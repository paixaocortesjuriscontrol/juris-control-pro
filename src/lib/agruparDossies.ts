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

/** Equipes por processo, anexadas ao mapa de dossiês (sem mudar quem já recebe o mapa). */
const equipesDoMapa = new WeakMap<Map<string, string[]>, Map<string, string[]>>();

/** Agrupa linhas {processo, equipe} e anexa ao mapa de dossiês informado. */
export function anexarEquipes(mapaDossies: Map<string, string[]>, linhas: { processo: string | null; equipe: string | null }[]) {
  const eq = equipesDoMapa.get(mapaDossies) || new Map<string, string[]>();
  agruparDossies(linhas.map((l) => ({ processo: l.processo, dossie: l.equipe })), eq);
  equipesDoMapa.set(mapaDossies, eq);
  return mapaDossies;
}

/** Texto com as equipes de um processo (ou null). */
export function equipeDeProcesso(mapa: Map<string, string[]> | null | undefined, numero: string | null | undefined): string | null {
  if (!mapa) return null;
  return dossieDeProcesso(equipesDoMapa.get(mapa), numero);
}
