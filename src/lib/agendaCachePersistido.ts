import { createStore, get, set, clear } from "idb-keyval";

/**
 * Guarda no navegador a última carga da agenda do Painel, para abrir na hora
 * e atualizar em segundo plano. Separado por usuário e apagado ao sair.
 */
export const VERSAO_CACHE_AGENDA = 1;
export const VALIDADE_CACHE_AGENDA_MS = 24 * 60 * 60 * 1000;

type Pagina = unknown[] & { __temMais?: boolean };
export interface RegistroCacheAgenda {
  v: number;
  salvoEm: number;
  paginas: { itens: unknown[]; temMais: boolean }[];
  pageParams: unknown[];
}

export function serializarAgenda(paginas: Pagina[], pageParams: unknown[], agora = Date.now()): RegistroCacheAgenda {
  return {
    v: VERSAO_CACHE_AGENDA,
    salvoEm: agora,
    paginas: paginas.map((p) => ({ itens: [...p], temMais: p.__temMais === true })),
    pageParams,
  };
}

/** Devolve as páginas (com o indicador de "tem mais") ou null se inválido/expirado. */
export function desserializarAgenda(
  reg: RegistroCacheAgenda | null | undefined,
  agora = Date.now(),
): { pages: Pagina[]; pageParams: unknown[]; salvoEm: number } | null {
  if (!reg || reg.v !== VERSAO_CACHE_AGENDA || !Array.isArray(reg.paginas)) return null;
  if (agora - reg.salvoEm > VALIDADE_CACHE_AGENDA_MS || reg.salvoEm > agora) return null;
  const pages = reg.paginas.map((p) => {
    const arr = [...p.itens] as Pagina;
    arr.__temMais = p.temMais;
    return arr;
  });
  return { pages, pageParams: reg.pageParams, salvoEm: reg.salvoEm };
}

let store: ReturnType<typeof createStore> | null = null;
function loja() {
  if (typeof indexedDB === "undefined") return null;
  store ??= createStore("juris-painel-cache", "agenda");
  return store;
}

export async function lerCacheAgenda(chave: string): Promise<RegistroCacheAgenda | null> {
  const s = loja();
  if (!s) return null;
  try { return (await get<RegistroCacheAgenda>(chave, s)) ?? null; } catch { return null; }
}

export async function salvarCacheAgenda(chave: string, reg: RegistroCacheAgenda): Promise<void> {
  const s = loja();
  if (!s) return;
  try { await set(chave, reg, s); } catch { /* sem espaço: ignora */ }
}

export async function limparCacheAgenda(): Promise<void> {
  const s = loja();
  if (!s) return;
  try { await clear(s); } catch { /* ignora */ }
}
