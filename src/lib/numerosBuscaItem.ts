/** Verdadeiro quando os dígitos buscados aparecem no processo ligado ou no texto do item (título, descrição, observações). */
export function itemCasaNumeroBusca(item: any, digitos: string): boolean {
  if (!digitos) return true;
  const campos = [
    item?.processo?.numero, item?.processo_numero, item?.numero_processo,
    item?.titulo, item?.descricao, item?.observacoes, item?.observacao,
  ];
  return campos.some((v) => v != null && String(v).replace(/\D/g, "").includes(digitos));
}
