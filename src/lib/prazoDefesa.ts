/** Reconhece a palavra inteira, inclusive ao lado de pontuação. */
export function tituloContemDefesa(titulo: string): boolean {
  return /(?:^|[^\p{L}\p{N}_])defesa(?=$|[^\p{L}\p{N}_])/iu.test(titulo);
}

/** Defesa é somente uma marcação: o tipo base continua sendo prazo. */
export function isPrazoDefesa(item: { eh_defesa?: boolean; tipo?: string; tipo_registro?: string; tipo_tarefa?: string | null }): boolean {
  const prazo = item.tipo === "prazo" || item.tipo === "prazo_parcela" ||
    item.tipo_registro?.toLowerCase() === "prazo" || item.tipo_tarefa?.trim().toUpperCase().startsWith("PRAZO");
  return item.eh_defesa === true && !!prazo;
}

export function contarDefesas(itens: Parameters<typeof isPrazoDefesa>[0][]): number {
  return itens.filter(isPrazoDefesa).length;
}

/** Defesas são consultadas como prazos; o recorte é aplicado depois da leitura. */
export function tiposConsultaExportacao(tipos: string[]): string[] {
  return Array.from(new Set(tipos.map(tipo => tipo === "defesa" ? "prazo" : tipo)));
}

export function itemCasaTiposExportacao(
  item: Parameters<typeof isPrazoDefesa>[0], tipo: string, tipos: string[],
): boolean {
  return tipos.length === 0 || tipos.includes(tipo) ||
    (item.tipo === "prazo_parcela" && (tipos.includes("parcelamento") || tipos.includes("prazo"))) ||
    (tipos.includes("defesa") && isPrazoDefesa(item));
}

/** Edição que não mudou a escolha não envia o campo novamente. */
export function camposMarcacaoDefesa(escolha: boolean, original?: boolean): { eh_defesa?: boolean } {
  return original !== undefined && original === escolha ? {} : { eh_defesa: escolha };
}