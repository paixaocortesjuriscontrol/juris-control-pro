/** Parcelas mantêm IDs próprios e o vínculo com o cadastro principal. */
export function isParcelaAgenda(item: { tipo?: string }): boolean {
  return item.tipo === "prazo_parcela";
}

export function isParcelamentoAgenda(item: { tipo?: string }): boolean {
  return item.tipo === "parcelamento" || isParcelaAgenda(item);
}

/** Oculta só o cadastro principal representado por parcelas carregadas, nunca outros cadastros do mesmo processo. */
export function semPaisDeParcelas<T extends { id: string; tipo?: string; grupo_parcelas?: string | null }>(itens: T[]): T[] {
  const pais = new Set(itens.filter(isParcelaAgenda).map(i => i.grupo_parcelas).filter(Boolean));
  return itens.filter(i => i.tipo !== "parcelamento" || !pais.has(i.id));
}
