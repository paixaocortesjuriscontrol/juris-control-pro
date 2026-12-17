// Regra da fila do Acompanhamento Especial: decide, para cada processo marcado,
// se a rodada automática deve consultá-lo agora. Fica separada do index para
// poder ser testada sem chamar a Judit.

export type FalhaAcompanhamento = "sem_dados" | "passageira";

export const MAX_TENTATIVAS_PASSAGEIRAS = 3;
export const ESPERA_ENTRE_TENTATIVAS_MS = 60 * 60 * 1000;

const SLOTS_POR_FREQ: Record<number, number[]> = { 1: [10], 2: [10, 18], 3: [10, 14, 18] };
const BRT_MS = 3 * 60 * 60 * 1000;

const emBrt = (d: Date) => new Date(d.getTime() - BRT_MS);
export const diaBrt = (d: Date) => emBrt(d).toISOString().slice(0, 10);
export const horaBrt = (d: Date) => emBrt(d).getUTCHours();

/** Período do dia a que uma hora (BRT) pertence: manhã (10), tarde (14) ou fim da tarde (18). */
export function periodoDaHora(hora: number): number {
  return hora >= 18 ? 18 : hora >= 14 ? 14 : 10;
}

/** "Sem dados" não adianta repetir no mesmo dia; o resto pode ser instabilidade. */
export function classificarFalha(erro: string | null | undefined): FalhaAcompanhamento {
  const t = String(erro ?? "");
  if (/sem dados na Judit/i.test(t) || /invalid tribunal in cnj/i.test(t) || /invalid.{0,20}cnj/i.test(t)) {
    return "sem_dados";
  }
  return "passageira";
}

export interface EntradaDecisao {
  automatico: boolean;
  freq: number | null | undefined;
  slot: number | null | undefined;
  agora: Date;
  ultimaChecagem: string | null | undefined;
  ultimaTentativa: string | null | undefined;
  tentativasDia: number | null | undefined;
  ultimaFalha: string | null | undefined;
}

export function decidirConsulta(e: EntradaDecisao): { consultar: boolean; motivo?: string } {
  if (!e.automatico) return { consultar: true };

  const hoje = diaBrt(e.agora);
  const chec = e.ultimaChecagem ? new Date(e.ultimaChecagem) : null;
  const tent = e.ultimaTentativa ? new Date(e.ultimaTentativa) : null;
  const checHoje = !!chec && diaBrt(chec) === hoje;
  const tentHoje = !!tent && diaBrt(tent) === hoje;

  // Última tentativa de hoje falhou (e não houve checagem com resposta depois dela)
  const falhaPendente = tentHoje && !!e.ultimaFalha && (!chec || tent!.getTime() > chec.getTime());
  if (falhaPendente) {
    if (e.ultimaFalha === "sem_dados") return { consultar: false, motivo: "sem-dados-hoje" };
    if ((e.tentativasDia ?? 0) >= MAX_TENTATIVAS_PASSAGEIRAS) {
      return { consultar: false, motivo: "limite-tentativas-dia" };
    }
    if (e.agora.getTime() - tent!.getTime() < ESPERA_ENTRE_TENTATIVAS_MS) {
      return { consultar: false, motivo: "aguardando-nova-tentativa" };
    }
    return { consultar: true };
  }

  const freq = Math.max(1, Math.min(3, Number(e.freq) || 1));
  const slot = e.slot ?? periodoDaHora(horaBrt(e.agora));
  const temDireito = SLOTS_POR_FREQ[freq].includes(slot);

  if (temDireito) {
    // Uma consulta por período, não importa a hora em que a fila chegou no processo
    if (checHoje && periodoDaHora(horaBrt(chec!)) === slot) {
      return { consultar: false, motivo: "ja-rodou-neste-slot" };
    }
    return { consultar: true };
  }

  // Período fora da frequência: só entra quem ainda não foi verificado hoje (retomada)
  if (checHoje) return { consultar: false, motivo: "slot-fora-da-freq" };
  return { consultar: true };
}

/** Contador de tentativas do dia depois de uma nova consulta (zera quando o dia BRT muda). */
export function tentativasAposConsulta(
  ultimaTentativa: string | null | undefined,
  tentativasDia: number | null | undefined,
  agora: Date,
): number {
  const mesmoDia = !!ultimaTentativa && diaBrt(new Date(ultimaTentativa)) === diaBrt(agora);
  return mesmoDia ? Math.max(0, tentativasDia ?? 0) + 1 : 1;
}

/** Início (00h BRT) do dia que fica `n` dias úteis antes de `agora`; fins de semana não contam. */
export function limiteDiasUteis(agora: Date, n: number): Date {
  const d = emBrt(agora);
  d.setUTCHours(0, 0, 0, 0);
  let faltam = n;
  while (faltam > 0) {
    d.setUTCDate(d.getUTCDate() - 1);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) faltam--;
  }
  return new Date(d.getTime() + BRT_MS);
}

/** Processo marcado que está sem verificação com resposta desde antes de `limite`. */
export function estaAtrasado(
  p: { acompanhamento_ultima_checagem_em?: string | null; acompanhamento_ativado_em?: string | null },
  limite: Date,
): boolean {
  const ref = p.acompanhamento_ultima_checagem_em ?? p.acompanhamento_ativado_em ?? null;
  if (!ref) return true;
  return new Date(ref).getTime() < limite.getTime();
}
