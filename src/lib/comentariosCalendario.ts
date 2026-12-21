export const MAX_ITENS_VISIVEIS_DIA = 5;

type ItemCalendario = {
  id: string;
  origem: string;
};

/**
 * Seleciona os mesmos primeiros itens desenhados em cada dia do calendário.
 * Um evento que ocupa vários dias entra uma única vez na consulta de comentários.
 */
export function selecionarItensVisiveisCalendario<T extends ItemCalendario>(
  itensPorDia: ReadonlyMap<string, readonly T[]>,
  limitePorDia = MAX_ITENS_VISIVEIS_DIA,
): T[] {
  const unicos = new Map<string, T>();

  itensPorDia.forEach((itens) => {
    itens.slice(0, limitePorDia).forEach((item) => {
      const chave = `${item.origem}:${item.id}`;
      if (!unicos.has(chave)) unicos.set(chave, item);
    });
  });

  return Array.from(unicos.values());
}
