// Contas novas nascem inativas e sem perfil (trigger handle_new_user). Só rotinas do
// servidor, depois de conferirem quem chama, ativam a conta e definem o perfil por aqui.

export const JANELA_CONTA_RECEM_CRIADA_MS = 15 * 60 * 1000;

/**
 * Compatibilidade com a tela antiga de Administração (cria a conta pelo cadastro comum e
 * em seguida chama `atualizar-usuario`): só libera conta sem perfil criada há poucos minutos,
 * para que editar uma conta antiga sem perfil nunca a ative por engano.
 */
export function deveLiberarContaRecemCriada(criadaEm: string | null | undefined, temPerfil: boolean, agora = Date.now()): boolean {
  if (temPerfil || !criadaEm) return false;
  const t = Date.parse(criadaEm);
  if (Number.isNaN(t)) return false;
  const idade = agora - t;
  return idade >= 0 && idade <= JANELA_CONTA_RECEM_CRIADA_MS;
}

// deno-lint-ignore no-explicit-any
export async function liberarContaCriada(admin: any, userId: string, role: string): Promise<string | null> {
  const { error: e1 } = await admin.from("profiles").update({ ativo: true }).eq("id", userId);
  if (e1) return e1.message;
  const { data: atuais, error: e2 } = await admin.from("user_roles").select("id, role").eq("user_id", userId);
  if (e2) return e2.message;
  if (!atuais?.length) {
    const { error } = await admin.from("user_roles").insert({ user_id: userId, role });
    return error?.message ?? null;
  }
  if (atuais.some((r: { role: string }) => r.role === role)) return null;
  const { error } = await admin.from("user_roles").update({ role }).eq("id", atuais[0].id);
  return error?.message ?? null;
}
