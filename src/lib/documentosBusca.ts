/** Quantos documentos a tela mostra por página. */
export const DOCUMENTOS_POR_PAGINA = 50;

/** Limpa o texto digitado para uso em filtros (remove curingas e separadores do filtro). */
export function termoBuscaDocumentos(texto: string): string {
  return (texto || "").replace(/[%_,()"\\*]/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Filtro "nome OU processo OU quem cadastrou" da busca de documentos.
 * Os IDs vêm de buscas curtas e limitadas, para a URL nunca ficar longa.
 */
export function filtroBuscaDocumentos(termo: string, processoIds: string[], usuarioIds: string[]): string {
  const partes = [`nome.ilike.%${termo}%`];
  if (processoIds.length) partes.push(`processo_id.in.(${processoIds.join(",")})`);
  if (usuarioIds.length) partes.push(`uploaded_by.in.(${usuarioIds.join(",")})`);
  return partes.join(",");
}

/** Intervalo (inclusive) pedido ao banco: uma linha a mais para saber se existe próxima página. */
export function intervaloPaginaDocumentos(pagina: number): [number, number] {
  const inicio = Math.max(0, pagina) * DOCUMENTOS_POR_PAGINA;
  return [inicio, inicio + DOCUMENTOS_POR_PAGINA];
}
