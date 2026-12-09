/**
 * Valores de célula que nunca entram no banco de dados nas importações da
 * Distribuição TST: célula vazia, erro de planilha e o marcador "N/D"
 * (não definido), que a equipe usa quando o processo/dossiê ainda não existe.
 */

const norm = (v: unknown) =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** "N/D", "n.d.", "ND", "N D" — o processo/dossiê não está definido. */
export const ehMarcadorNaoDefinido = (v: unknown): boolean => {
  const s = norm(v);
  if (!s) return false;
  return /^n\s*[./]?\s*d\.?$/.test(s) || s === "não definido" || s === "nao definido";
};

/** Célula que não pode ser gravada: vazia, erro de planilha, "N/D" ou "BANCO NÃO É PARTE". */
export const ehValorNuloPlanilha = (v: unknown): boolean => {
  const s = norm(v);
  if (!s) return true;
  if (s === "0") return true;
  if (/^#?n\/?a$/.test(s)) return true;
  if (/^#(ref|valor|value)!?$/.test(s)) return true;
  if (ehMarcadorNaoDefinido(s)) return true;
  if (s === "banco nao e parte") return true;
  return false;
};

/** Texto aproveitado para gravação, ou null quando a célula não vale nada. */
export const valorAproveitavel = (v: unknown): string | null => {
  if (ehValorNuloPlanilha(v)) return null;
  const s = String(v ?? "").trim().replace(/^'/, "").trim();
  return s || null;
};
