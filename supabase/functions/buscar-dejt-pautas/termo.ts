const _reCache = new Map<string, RegExp>();
/** Termo casa só como palavra/expressão inteira no texto normalizado. */
export function contemTermoInteiro(textoNorm: string, termoNorm: string): boolean {
  if (!termoNorm) return false;
  let re = _reCache.get(termoNorm);
  if (!re) {
    const esc = termoNorm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    re = new RegExp(`(^|[^a-z0-9])${esc}(?=[^a-z0-9]|$)`);
    _reCache.set(termoNorm, re);
  }
  return re.test(textoNorm);
}

