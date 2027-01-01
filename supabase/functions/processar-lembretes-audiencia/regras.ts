// Regra de envio dos lembretes de audiência por WhatsApp.
// O banco já filtra (lembretes_audiencia_devidos); esta conferência repete a regra
// no momento do envio, para nunca sair mensagem atrasada ou de audiência encerrada.

/** Atraso máximo tolerado; acima disso o lembrete é encerrado sem enviar. */
export const ATRASO_MAXIMO_MIN = 30;

export type DecisaoLembrete = "enviar" | "aguardar" | "encerrar";

export function decidirLembrete(
  agoraMs: number,
  dataAudienciaIso: string | null | undefined,
  minutosAntes: number,
  status: string | null | undefined,
): DecisaoLembrete {
  const audiencia = Date.parse(dataAudienciaIso ?? "");
  if (Number.isNaN(audiencia) || !Number.isFinite(minutosAntes) || minutosAntes < 0) return "encerrar";
  if (status !== "pendente" && status !== "confirmado") return "encerrar";
  if (agoraMs >= audiencia) return "encerrar";
  const horaDoEnvio = audiencia - minutosAntes * 60_000;
  if (agoraMs < horaDoEnvio) return "aguardar";
  if (agoraMs - horaDoEnvio > ATRASO_MAXIMO_MIN * 60_000) return "encerrar";
  return "enviar";
}
