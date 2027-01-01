import { carregarConfigsUsuarios, resolverConfig } from "../_shared/config-notificacoes.ts";

export function normalizarTelefone(telefone: string | null | undefined): string | null {
  let n = (telefone ?? "").replace(/\D/g, "");
  if (n.startsWith("0")) n = n.slice(1);
  if (n.length === 10 || n.length === 11) n = "55" + n;
  return n.length >= 12 && n.length <= 13 ? n : null;
}

export function selecionarTelefones(
  perfis: Array<{ id: string; telefone?: string | null }>,
  configs: Awaited<ReturnType<typeof carregarConfigsUsuarios>>,
  coordenacaoId: string | null,
  agora: Date,
) {
  const hora = Number(new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23",
  }).format(agora));
  const permitidos = new Set<string>();
  const bloqueados = new Set<string>();
  let usuariosAutorizados = 0;
  for (const p of perfis) {
    const c = resolverConfig(configs, p.id, coordenacaoId);
    const inicio = Number(c?.janela_hora_inicio ?? 8);
    const fim = Number(c?.janela_hora_fim ?? 20);
    const dentroDaJanela = inicio <= fim ? hora >= inicio && hora < fim : hora >= inicio || hora < fim;
    const autorizado = c !== null && c?.ativo !== false && c?.canal_whatsapp !== false
      && dentroDaJanela;
    if (autorizado) usuariosAutorizados++;
    const telefone = normalizarTelefone(p.telefone);
    if (telefone) (autorizado ? permitidos : bloqueados).add(telefone);
  }
  const telefones = [...permitidos].filter((t) => !bloqueados.has(t));
  const motivo = telefones.length ? null
    : usuariosAutorizados === 0 || permitidos.size > 0 ? "preferencia" : "sem_telefone";
  return { telefones, motivo };
}

/** Se a leitura falhar, propaga o erro antes de qualquer reserva ou envio. */
export async function carregarTelefonesPermitidos(sb: any, ids: string[], coord: string | null, agora: Date) {
  const configs = await carregarConfigsUsuarios(sb, ids);
  if (!ids.length) return { telefones: [], motivo: "sem_destinatarios" };
  const { data, error } = await sb.from("profiles").select("id,telefone").in("id", ids);
  if (error) throw error;
  if (!data?.length) return { telefones: [], motivo: "sem_destinatarios" };
  return selecionarTelefones(data, configs, coord, agora);
}