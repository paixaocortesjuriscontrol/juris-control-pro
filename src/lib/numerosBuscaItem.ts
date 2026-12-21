/** Verdadeiro quando os dígitos buscados aparecem no processo ligado ou no texto do item (título, descrição, observações). */
export function itemCasaNumeroBusca(item: any, digitos: string): boolean {
  if (!digitos) return true;
  const campos = [
    item?.processo?.numero, item?.processo_numero, item?.numero_processo,
    item?.titulo, item?.descricao, item?.observacoes, item?.observacao,
  ];
  return campos.some((v) => v != null && String(v).replace(/\D/g, "").includes(digitos));
}

/**
 * Trechos a procurar no texto das atividades para um número digitado: só os
 * dígitos e, quando for um CNJ completo, também o formato com pontuação.
 */
export function padroesNumeroNoTexto(digitos: string): string[] {
  const d = (digitos ?? "").replace(/\D/g, "");
  if (d.length < 15) return [];
  const padroes = [d];
  if (d.length === 20) {
    padroes.push(`${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16)}`);
  }
  return padroes;
}
