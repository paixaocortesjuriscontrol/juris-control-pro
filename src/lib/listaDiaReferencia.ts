/**
 * Lista do Painel por data-base, data fatal ou dia do cadastro: essas atividades
 * vencem em outros dias (às vezes em outro mês), então a busca primeiro descobre
 * em que dias elas estão na agenda e depois lê só esses dias.
 */
import { resolverModoBuscaAgenda } from "./agendaModoBusca";

/** Início e fim (ISO) do dia em Brasília, para comparar com colunas com fuso. */
export function janelaBrtDoDia(dia: string): { inicioIso: string; fimIso: string } {
  const inicio = new Date(`${dia}T00:00:00-03:00`);
  return { inicioIso: inicio.toISOString(), fimIso: new Date(inicio.getTime() + 86400000).toISOString() };
}

const diasEntre = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);

/**
 * Junta os dias em poucos períodos contínuos: só dias seguidos ficam juntos.
 * Se sobrarem períodos demais, une primeiro os que têm a menor distância entre si,
 * para ler o mínimo de dias que ninguém pediu.
 */
export function agruparDiasEmJanelas(
  dias: string[],
  maxJanelas = 12,
): { inicio: string; fim: string }[] {
  const unicos = [...new Set(dias.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
  const janelas: { inicio: string; fim: string }[] = [];
  for (const d of unicos) {
    const ultima = janelas[janelas.length - 1];
    if (ultima && diasEntre(ultima.fim, d) <= 1) ultima.fim = d;
    else janelas.push({ inicio: d, fim: d });
  }
  while (janelas.length > Math.max(1, maxJanelas)) {
    let menor = 1;
    for (let i = 2; i < janelas.length; i++) {
      if (diasEntre(janelas[i - 1].fim, janelas[i].inicio) < diasEntre(janelas[menor - 1].fim, janelas[menor].inicio)) menor = i;
    }
    janelas[menor - 1].fim = janelas[menor].fim;
    janelas.splice(menor, 1);
  }
  return janelas;
}

/** Dias que ainda precisam ser lidos: os de dentro do intervalo já carregado ficam de fora. */
export function diasForaDoIntervalo(dias: string[], carregado?: { inicio: string; fim: string } | null): string[] {
  if (!carregado) return dias;
  return dias.filter((d) => d < carregado.inicio || d > carregado.fim);
}

/**
 * Coordenações que a descoberta pode usar como filtro. Só no modo escritório a
 * agenda escolhe tarefas e audiências pela coordenação do próprio registro; nos
 * demais modos o recorte ficaria mais estreito que a agenda, então não se aplica.
 */
export function coordenacoesDaDescoberta(filtros: Record<string, any>, userId?: string): string[] | undefined {
  const modo = resolverModoBuscaAgenda({ ...filtros, dataInicio: new Date(), dataFim: new Date() }, userId);
  return modo.modo === "escritorio" ? modo.coordenacoes : undefined;
}
