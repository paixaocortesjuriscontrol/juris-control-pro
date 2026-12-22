/** Regras puras do "Concluir em lote": o que entra, o que fica de fora e como tratar recusa por permissão. */

export type ItemConclusaoLote = {
  id: string;
  tipo?: string | null;
  origem?: string | null;
  status?: string | null;
  titulo?: string | null;
  [campo: string]: any;
};

const SITUACOES_ENCERRADAS = new Set([
  "cumprido", "cumprida", "concluido", "concluida", "cancelado", "cancelada", "cancelado_oculto",
  "tratado", "verificado", "concluido_sem_sucesso",
]);

const normalizar = (v?: string | null) =>
  (v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

/**
 * Já concluído ou cancelado: o lote não pode trocar essa situação.
 * Protocolado e baixado NÃO entram aqui: concluir os protocolados/baixados da equipe é o uso do atalho Protocolados/Baixados.
 */
export function itemJaEncerrado(item: { status?: string | null }): boolean {
  return SITUACOES_ENCERRADAS.has(normalizar(item?.status));
}

/** Separa o que pode ser concluído (em aberto, protocolado ou baixado) do que já foi concluído ou cancelado. */
export function separarItensParaConclusao<T extends { status?: string | null }>(
  itens: T[],
): { abertos: T[]; ignorados: T[] } {
  const abertos: T[] = [];
  const ignorados: T[] = [];
  for (const item of itens) (itemJaEncerrado(item) ? ignorados : abertos).push(item);
  return { abertos, ignorados };
}

/** Recusa do banco por falta de permissão para mudar a situação de item de outra pessoa. */
export function ehBloqueioSituacao(err: any): boolean {
  const msg = String(err?.message ?? "");
  return msg.includes("Somente o responsável") || msg.includes("Somente acompanhamento");
}

/**
 * Grava todos de uma vez; se o banco recusar por permissão, refaz um a um para
 * concluir os permitidos e devolver só os recusados. Outros erros interrompem.
 */
export async function gravarComRecuo(
  ids: string[],
  gravarLote: (ids: string[]) => Promise<{ error: any }>,
  gravarUm: (id: string) => Promise<{ error: any }>,
  simultaneos = 5,
): Promise<{ ok: string[]; semPermissao: string[] }> {
  if (ids.length === 0) return { ok: [], semPermissao: [] };
  const lote = await gravarLote(ids);
  if (!lote.error) return { ok: [...ids], semPermissao: [] };
  if (!ehBloqueioSituacao(lote.error)) throw lote.error;

  const ok: string[] = [];
  const semPermissao: string[] = [];
  for (let i = 0; i < ids.length; i += simultaneos) {
    const grupo = ids.slice(i, i + simultaneos);
    const respostas = await Promise.all(grupo.map((id) => gravarUm(id)));
    respostas.forEach((r, idx) => {
      if (!r.error) ok.push(grupo[idx]);
      else if (ehBloqueioSituacao(r.error)) semPermissao.push(grupo[idx]);
      else throw r.error;
    });
  }
  return { ok, semPermissao };
}

/** Texto do aviso final do lote. */
export function resumoConclusaoLote(r: { concluidos: number; ignorados: number; semPermissao: number }): string {
  const partes = [`${r.concluidos} atividade(s) concluída(s).`];
  if (r.ignorados > 0) partes.push(`${r.ignorados} já estava(m) concluída(s) ou cancelada(s) e ficou(aram) como estava(m).`);
  if (r.semPermissao > 0) partes.push(`${r.semPermissao} não foi(ram) concluída(s) porque você não tem permissão nela(s).`);
  return partes.join(" ");
}
