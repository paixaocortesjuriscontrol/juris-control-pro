export type TrechoTexto = { texto: string; url?: string };

/** Divide uma linha em trechos de texto e links (http/https/www), sem pontuação final no link. */
export function separarLinks(linha: string): TrechoTexto[] {
  const out: TrechoTexto[] = [];
  const re = /(https?:\/\/|www\.)[^\s<>"]+/gi;
  let ultimo = 0;
  for (const m of linha.matchAll(re)) {
    let url = m[0];
    const sobra = url.match(/[.,;:!?)\]]+$/)?.[0] ?? "";
    if (sobra) url = url.slice(0, -sobra.length);
    const ini = m.index ?? 0;
    if (ini > ultimo) out.push({ texto: linha.slice(ultimo, ini) });
    out.push({ texto: url, url: /^www\./i.test(url) ? `https://${url}` : url });
    ultimo = ini + url.length;
  }
  if (ultimo < linha.length) out.push({ texto: linha.slice(ultimo) });
  return out;
}
