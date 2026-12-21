/**
 * Lista do Painel por data-base, data fatal ou dia do cadastro: essas atividades
 * vencem em outros dias (às vezes em outro mês), então a busca primeiro descobre
 * em que dias elas estão na agenda e depois lê só esses dias.
 */

/** Início e fim (ISO) do dia em Brasília, para comparar com colunas com fuso. */
export function janelaBrtDoDia(dia: string): { inicioIso: string; fimIso: string } {
  const inicio = new Date(`${dia}T00:00:00-03:00`);
  return { inicioIso: inicio.toISOString(), fimIso: new Date(inicio.getTime() + 86400000).toISOString() };
}

const diasEntre = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);

/**
 * Junta os dias em poucos períodos contínuos. Dias próximos viram um período só;
 * se ainda sobrarem períodos demais, a tolerância aumenta até caber no limite.
 */
export function agruparDiasEmJanelas(
  dias: string[],
  maxJanelas = 12,
): { inicio: string; fim: string }[] {
  const unicos = [...new Set(dias.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
  if (unicos.length === 0) return [];
  const montar = (tolerancia: number) => {
    const janelas: { inicio: string; fim: string }[] = [];
    for (const d of unicos) {
      const ultima = janelas[janelas.length - 1];
      if (ultima && diasEntre(ultima.fim, d) <= tolerancia) ultima.fim = d;
      else janelas.push({ inicio: d, fim: d });
    }
    return janelas;
  };
  let tolerancia = 2;
  let janelas = montar(tolerancia);
  while (janelas.length > maxJanelas) {
    tolerancia *= 2;
    janelas = montar(tolerancia);
  }
  return janelas;
}
