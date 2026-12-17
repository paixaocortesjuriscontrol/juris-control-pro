// Ritmo da verificação automática do Acompanhamento Especial, igual à regra do
// servidor (supabase/functions/judit-acompanhamento-especial/fila.ts): diária
// por 5 dias úteis após a última movimentação ou a marcação; depois, a cada 2.
export const DIAS_UTEIS_DIARIA = 5;
export const INTERVALO_PARADO_DIAS_UTEIS = 2;

const BRT_MS = 3 * 60 * 60 * 1000;
const emBrt = (d: Date) => new Date(d.getTime() - BRT_MS);

function diasUteisEntre(de: Date, ate: Date): number {
  const fim = emBrt(ate).toISOString().slice(0, 10);
  const d = emBrt(de);
  d.setUTCHours(0, 0, 0, 0);
  let n = 0;
  while (d.toISOString().slice(0, 10) < fim) {
    d.setUTCDate(d.getUTCDate() + 1);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) n++;
  }
  return n;
}

const recente = (v: string | null | undefined, agora: Date) => {
  if (!v) return false;
  const d = new Date(v);
  return !Number.isNaN(d.getTime()) && diasUteisEntre(d, agora) <= DIAS_UTEIS_DIARIA;
};

/** true quando o processo está parado e é verificado a cada 2 dias úteis. */
export function acompanhamentoEspacado(
  ultimaMovimentacao: string | null | undefined,
  marcadoEm: string | null | undefined,
  agora: Date = new Date(),
): boolean {
  return !recente(ultimaMovimentacao, agora) && !recente(marcadoEm, agora);
}
