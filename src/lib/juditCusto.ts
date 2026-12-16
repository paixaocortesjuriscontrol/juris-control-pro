/** Acréscimo cobrado pela Judit quando a consulta também procura em STF, STJ e TST. */
export const ACRESCIMO_TRIBUNAIS_SUPERIORES = 0.3;

/** Custo estimado de uma consulta: o valor da tabela, com 30% a mais na busca em tribunais superiores. */
export function custoConsultaJudit(precoBase: number, tribunaisSuperiores: boolean): number {
  const valor = tribunaisSuperiores ? precoBase * (1 + ACRESCIMO_TRIBUNAIS_SUPERIORES) : precoBase;
  return Math.round(valor * 10000) / 10000;
}

export const AVISO_CUSTO_SUPERIORES =
  "Esta busca procura o processo também no STJ, STF e TST e custa 30% a mais que a consulta comum da Judit.";
