/** Reserva condicional: somente a execução que recebeu a linha pode enviar. */
export async function reservarLembrete(sb: any, id: string, instante: Date): Promise<boolean> {
  const { data, error } = await sb.from("lembretes_audiencia")
    .update({ enviado: true, enviado_em: instante.toISOString(), motivo_sem_envio: null })
    .eq("id", id).eq("enviado", false).select("id");
  if (error) throw error;
  return Boolean(data?.length);
}

export async function enviarTelefones(telefones: string[], enviar: (telefone: string) => Promise<boolean>) {
  let enviados = 0;
  for (const telefone of telefones) {
    try {
      if (await enviar(telefone)) enviados++;
    } catch {
      // Um telefone com falha não impede os demais; zero entregas nunca equivale a sucesso.
    }
  }
  return enviados;
}