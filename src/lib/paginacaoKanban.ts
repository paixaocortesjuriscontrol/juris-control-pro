export const TAMANHO_PAGINA_KANBAN = 50;

/** Recorta sem alterar a lista completa, que continua sendo a fonte do total. */
export function paginaKanban<T>(itens: readonly T[], solicitada: number) {
  const total = itens.length;
  const ultimaPagina = Math.max(0, Math.ceil(total / TAMANHO_PAGINA_KANBAN) - 1);
  const pagina = Math.min(ultimaPagina, Math.max(0, Number.isFinite(solicitada) ? Math.floor(solicitada) : 0));
  const offset = pagina * TAMANHO_PAGINA_KANBAN;
  return {
    pagina,
    total,
    inicio: total === 0 ? 0 : offset + 1,
    fim: Math.min(total, offset + TAMANHO_PAGINA_KANBAN),
    temAnterior: pagina > 0,
    temProxima: pagina < ultimaPagina,
    itens: itens.slice(offset, offset + TAMANHO_PAGINA_KANBAN),
  };
}