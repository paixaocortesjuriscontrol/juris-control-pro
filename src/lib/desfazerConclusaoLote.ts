/**
 * "Desfazer último lote": guarda, no navegador de quem concluiu, a situação que cada
 * atividade tinha antes do "Concluir em lote" e devolve exatamente essa situação.
 * Só mexe no que continua como o lote deixou; o que foi alterado depois fica como está.
 */
import { ehBloqueioSituacao } from "@/lib/planoConclusaoLote";

export type AlvoDesfazer = "tarefa" | "evento" | "audiencia" | "ocorrencia";

export type ItemDesfazer = {
  alvo: AlvoDesfazer;
  /** UUID real do registro (ou da série, quando é ocorrência). */
  id: string;
  titulo: string | null;
  /** Rótulo do tipo exibido na conferência (Tarefa, Prazo, Ata...). */
  tipo?: string | null;
  statusAnterior: string;
  /** Data de cumprimento/conclusão que o item tinha antes (normalmente vazia). */
  dataAnterior: string | null;
  /** Só para ocorrências de atividades repetidas. */
  origem?: "tarefa" | "evento";
  dataOcorrencia?: string;
  baixaAnterior?: { status: string; observacao: string | null } | null;
};

export type RegistroLote = {
  userId: string;
  /** Carimbo gravado em data_cumprimento/concluido_em pelo lote. */
  carimbo: string;
  itens: ItemDesfazer[];
};

export const VALIDADE_DESFAZER_MS = 24 * 60 * 60 * 1000;
export const EVENTO_ULTIMO_LOTE = "ultimo-lote-concluido";
export const EVENTO_ABRIR_DESFAZER = "abrir-desfazer-ultimo-lote";

const chave = (userId: string) => `jc:ultimo-lote-concluido:${userId}`;

type Armazenamento = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const armazenamentoPadrao = (): Armazenamento | null => {
  try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; }
};
const avisar = () => {
  try { window.dispatchEvent(new Event(EVENTO_ULTIMO_LOTE)); } catch { /* fora do navegador */ }
};

export function guardarUltimoLote(registro: RegistroLote, arm: Armazenamento | null = armazenamentoPadrao()) {
  if (!arm || !registro.userId || registro.itens.length === 0) return;
  try { arm.setItem(chave(registro.userId), JSON.stringify(registro)); } catch { /* sem espaço: segue sem desfazer */ }
  avisar();
}

export function limparUltimoLote(userId: string, arm: Armazenamento | null = armazenamentoPadrao()) {
  if (!arm || !userId) return;
  try { arm.removeItem(chave(userId)); } catch { /* ignora */ }
  avisar();
}

/** Último lote da própria pessoa, se ainda estiver dentro das 24 horas. */
export function lerUltimoLote(
  userId: string | null | undefined,
  agora: number = Date.now(),
  arm: Armazenamento | null = armazenamentoPadrao(),
): RegistroLote | null {
  if (!arm || !userId) return null;
  try {
    const bruto = arm.getItem(chave(userId));
    if (!bruto) return null;
    const r = JSON.parse(bruto) as RegistroLote;
    const quando = Date.parse(r?.carimbo ?? "");
    if (r?.userId !== userId || !Array.isArray(r.itens) || r.itens.length === 0 || !Number.isFinite(quando)) return null;
    if (agora - quando > VALIDADE_DESFAZER_MS || agora < quando - 60_000) return null;
    return r;
  } catch {
    return null;
  }
}

/** Como a restauração fala com o banco (trocável nos testes). */
export type GravadorDesfazer = {
  /** Devolve a situação anterior só nas linhas que continuam como o lote deixou; retorna os IDs alterados. */
  restaurar: (
    alvo: Exclude<AlvoDesfazer, "ocorrencia">,
    ids: string[],
    anterior: { status: string; data: string | null },
    carimbo: string,
  ) => Promise<{ data: { id: string }[] | null; error: any }>;
  /** Devolve a ocorrência ao que era; true se voltou, false se já tinha sido alterada. */
  restaurarOcorrencia: (item: ItemDesfazer) => Promise<boolean>;
};

export type ResultadoDesfazer = {
  restaurados: ItemDesfazer[];
  /** Alterados depois do lote: ficaram como estão. */
  alteradosDepois: ItemDesfazer[];
  semPermissao: ItemDesfazer[];
};

export async function desfazerLote(registro: RegistroLote, gravador: GravadorDesfazer): Promise<ResultadoDesfazer> {
  const res: ResultadoDesfazer = { restaurados: [], alteradosDepois: [], semPermissao: [] };
  const grupos = new Map<string, ItemDesfazer[]>();
  for (const item of registro.itens) {
    if (item.alvo === "ocorrencia") continue;
    const k = `${item.alvo}|${item.statusAnterior}|${item.dataAnterior ?? ""}`;
    grupos.set(k, [...(grupos.get(k) ?? []), item]);
  }

  for (const itens of grupos.values()) {
    const { alvo, statusAnterior, dataAnterior } = itens[0];
    const anterior = { status: statusAnterior, data: dataAnterior };
    const aplicar = (lista: ItemDesfazer[], data: { id: string }[] | null) => {
      const voltaram = new Set((data ?? []).map((d) => String(d.id)));
      for (const i of lista) (voltaram.has(i.id) ? res.restaurados : res.alteradosDepois).push(i);
    };
    const lote = await gravador.restaurar(alvo as any, itens.map((i) => i.id), anterior, registro.carimbo);
    if (!lote.error) { aplicar(itens, lote.data); continue; }
    if (!ehBloqueioSituacao(lote.error)) throw lote.error;
    for (const item of itens) {
      const um = await gravador.restaurar(alvo as any, [item.id], anterior, registro.carimbo);
      if (!um.error) aplicar([item], um.data);
      else if (ehBloqueioSituacao(um.error)) res.semPermissao.push(item);
      else throw um.error;
    }
  }

  for (const item of registro.itens) {
    if (item.alvo !== "ocorrencia") continue;
    (await gravador.restaurarOcorrencia(item) ? res.restaurados : res.alteradosDepois).push(item);
  }
  return res;
}

export function resumoDesfazerLote(r: { restaurados: number; alteradosDepois: number; semPermissao: number }): string {
  const partes = [`${r.restaurados} atividade(s) voltou(aram) à situação anterior.`];
  if (r.alteradosDepois > 0) partes.push(`${r.alteradosDepois} foi(ram) alterada(s) depois do lote e ficou(aram) como está(ão).`);
  if (r.semPermissao > 0) partes.push(`${r.semPermissao} não voltou(aram) porque você não tem permissão nela(s).`);
  return partes.join(" ");
}
