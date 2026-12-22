// Quadro de atividades da ficha do processo: aba "Todas" lista tudo (o que
// está em aberto primeiro, sem mudar a ordem original); "Pendências" só o aberto.
export type AbaAtividadesProcesso = "todas" | "pendencias";

export function itensDaAba<T>(
  itens: T[],
  aba: AbaAtividadesProcesso,
  emAberto: (item: T) => boolean,
): T[] {
  const abertos = itens.filter(emAberto);
  if (aba === "pendencias") return abertos;
  return [...abertos, ...itens.filter((i) => !emAberto(i))];
}
