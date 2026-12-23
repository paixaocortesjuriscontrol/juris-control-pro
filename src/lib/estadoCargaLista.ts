/**
 * Decide o que a Lista mostra enquanto as leituras chegam.
 * - `bloqueante`: o resultado ainda não é confiável (filtro de comentários sem o resumo).
 * - `carregando`: a leitura principal ainda não respondeu.
 * - `complemento`: leituras que só acrescentam itens (vencidos anteriores, resto do mês).
 * Linhas que já chegaram nunca ficam escondidas por uma leitura complementar.
 */
export function estadoCargaLista(e: {
  bloqueante: boolean;
  carregando: boolean;
  complemento: boolean;
  temItens: boolean;
}): { esqueleto: boolean; completando: boolean } {
  if (e.bloqueante) return { esqueleto: true, completando: false };
  const pendente = e.carregando || e.complemento;
  if (pendente && !e.temItens) return { esqueleto: true, completando: false };
  return { esqueleto: false, completando: pendente };
}

/**
 * Com o mês ainda carregando, a Lista do dia lê o dia direto (sem intervalo a
 * reaproveitar); com o mês pronto, só lê os dias fora dele.
 */
export function intervaloReaproveitadoDoMes(
  reaproveitar: boolean,
  mesPronto: boolean,
  intervalo: { inicio: string; fim: string },
): { inicio: string; fim: string } | null {
  return reaproveitar && mesPronto ? intervalo : null;
}
