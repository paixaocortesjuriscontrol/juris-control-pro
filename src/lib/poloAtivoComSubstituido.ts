/** Mantém o polo original e acrescenta a pessoa representada, sem repetir nomes. */
export function poloAtivoComSubstituido(polo?: string | null, substituido?: string | null): string {
  const ativo = (polo ?? "").trim();
  const pessoa = (substituido ?? "").trim();
  const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").toUpperCase();
  if (!pessoa) return ativo;
  const nomeEscapado = normalizar(pessoa).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`(^|[^A-Z0-9])${nomeEscapado}($|[^A-Z0-9])`).test(normalizar(ativo))) return ativo;
  if (!ativo) return pessoa;
  return `${ativo} (substituído: ${pessoa})`;
}
