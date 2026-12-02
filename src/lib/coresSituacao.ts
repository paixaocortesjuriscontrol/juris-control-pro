export type CorSituacaoKey = "laranja" | "azul" | "verde" | "verde_azulado" | "cinza" | "roxo" | "vermelho" | "amarelo";

export const PALETA_SITUACAO: Record<CorSituacaoKey, { rotulo: string; classe: string }> = {
  laranja: { rotulo: "Laranja", classe: "bg-orange-500 text-white border-orange-600" },
  azul: { rotulo: "Azul", classe: "bg-blue-600 text-white border-blue-700" },
  verde: { rotulo: "Verde", classe: "bg-emerald-600 text-white border-emerald-700" },
  verde_azulado: { rotulo: "Verde-azulado", classe: "bg-teal-600 text-white border-teal-700" },
  cinza: { rotulo: "Cinza", classe: "bg-slate-500 text-white border-slate-600" },
  roxo: { rotulo: "Roxo", classe: "bg-violet-600 text-white border-violet-700" },
  vermelho: { rotulo: "Vermelho", classe: "bg-red-600 text-white border-red-700" },
  amarelo: { rotulo: "Amarelo", classe: "bg-amber-400 text-slate-900 border-amber-500" },
};

export const SITUACOES_CONFIGURAVEIS: { status: string; rotulo: string }[] = [
  { status: "pendente", rotulo: "Pendente" },
  { status: "atrasado", rotulo: "Atrasado" },
  { status: "a_confirmar", rotulo: "A confirmar" },
  { status: "em_execucao", rotulo: "Em execução" },
  { status: "revisao", rotulo: "Revisão" },
  { status: "minutado_revisao", rotulo: "Minutado - Revisão" },
  { status: "cumprido", rotulo: "Concluído com sucesso" },
  { status: "verificado", rotulo: "Verificado" },
  { status: "tratado", rotulo: "Tratado" },
  { status: "protocolado", rotulo: "Protocolado" },
  { status: "baixado", rotulo: "Baixado" },
  { status: "cancelado", rotulo: "Cancelado" },
  { status: "concluido_sem_sucesso", rotulo: "Concluído sem sucesso" },
  { status: "reagendado", rotulo: "Reagendado" },
];

export const CORES_PADRAO: Record<string, CorSituacaoKey> = {
  pendente: "laranja", atrasado: "laranja", atrasada: "laranja",
  a_confirmar: "azul", em_execucao: "azul", revisao: "azul", minutado_revisao: "azul",
  cumprido: "verde", cumprida: "verde", concluido: "verde", verificado: "verde", tratado: "verde",
  protocolado: "verde_azulado", baixado: "verde_azulado",
  cancelado: "cinza", cancelada: "cinza", cancelado_oculto: "cinza", concluido_sem_sucesso: "cinza",
  reagendado: "roxo",
};

/** Alias de status equivalentes para aplicar a cor configurada. */
const ALIAS: Record<string, string> = { cumprida: "cumprido", concluido: "cumprido", atrasada: "atrasado", cancelada: "cancelado", cancelado_oculto: "cancelado" };

export function corSituacao(status: string | null | undefined, cores?: Record<string, string> | null): CorSituacaoKey {
  const s = String(status ?? "").toLowerCase().trim();
  const base = ALIAS[s] ?? s;
  const custom = cores?.[base] ?? cores?.[s];
  if (custom && custom in PALETA_SITUACAO) return custom as CorSituacaoKey;
  return CORES_PADRAO[s] ?? CORES_PADRAO[base] ?? "cinza";
}

export function rotuloSituacao(status: string | null | undefined): string {
  const s = String(status ?? "");
  const achado = SITUACOES_CONFIGURAVEIS.find((x) => x.status === (ALIAS[s] ?? s));
  if (achado) return achado.rotulo;
  return s ? s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : "—";
}
