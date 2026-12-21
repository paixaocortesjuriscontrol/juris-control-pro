/** Agrupa as atividades (tarefas e prazos) que estão de fato na agenda carregada. */
export interface AtividadeAgenda { chave: string; nome: string; cor?: string | null; quantidade: number }

const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

import { getItemRawId } from "@/hooks/useItensComAtividades";
import { diaBrt } from "@/utils/date";
const rawId = (id: unknown) => getItemRawId(String(id ?? ""));

/** Só tarefas e prazos (inclui Ata); audiências, eventos e parcelas ficam de fora. */
export function ehTarefaOuPrazo(item: any): boolean {
  const tipoUpper = String(item?.tipo_tarefa ?? "").toUpperCase().trim();
  const tipo = String(item?.tipo ?? "").toLowerCase();
  if (tipoUpper === "AUDIÊNCIA" || tipoUpper === "AUDIENCIA" || tipo === "audiencia") return false;
  if (tipo === "evento" || tipoUpper === "EVENTO" || tipo === "parcelamento") return false;
  return true;
}

export function chaveAtividade(
  item: any,
  modeloPorTarefa?: Map<string, { nome: string; cor?: string | null }>,
): { chave: string; nome: string; cor?: string | null } | null {
  if (!ehTarefaOuPrazo(item)) return null;
  const modelo = modeloPorTarefa?.get(rawId(item?.id));
  const nome = (modelo?.nome || item?.titulo || "").trim();
  if (!nome) return null;
  return { chave: norm(nome), nome, cor: modelo?.cor ?? null };
}

export function agruparAtividadesDaAgenda(
  itens: any[],
  modeloPorTarefa?: Map<string, { nome: string; cor?: string | null }>,
): AtividadeAgenda[] {
  const mapa = new Map<string, AtividadeAgenda>();
  for (const item of itens) {
    const a = chaveAtividade(item, modeloPorTarefa);
    if (!a) continue;
    const atual = mapa.get(a.chave);
    if (atual) { atual.quantidade++; if (!atual.cor && a.cor) atual.cor = a.cor; }
    else mapa.set(a.chave, { ...a, quantidade: 1 });
  }
  return [...mapa.values()].sort((x, y) => y.quantidade - x.quantidade || x.nome.localeCompare(y.nome, "pt-BR"));
}

export function filtrarPorAtividades(
  itens: any[],
  selecionadas: string[] | undefined,
  modeloPorTarefa?: Map<string, { nome: string; cor?: string | null }>,
): any[] {
  if (!selecionadas || selecionadas.length === 0) return itens;
  const set = new Set(selecionadas);
  return itens.filter((i) => { const a = chaveAtividade(i, modeloPorTarefa); return !!a && set.has(a.chave); });
}

/** Data em que o item aparece na agenda (yyyy-MM-dd). */
export function dataDoItemNaAgenda(item: any, usarFatal = false): string {
  let d: string | undefined;
  if (item?.origem === "tarefa") {
    if (item.recorrencia_pai_id) d = item.data_inicio;
    else if (usarFatal) d = item.data_fatal ?? item.data_vencimento ?? item.data_inicio;
    else d = item.data_vencimento ?? item.data_fatal ?? item.data_inicio;
  } else d = item?.data_inicio;
  return String(d ?? "").slice(0, 10);
}

/** A que data o dia escolhido na Lista se refere. */
export type ReferenciaDiaLista = "limite" | "fatal" | "base" | "cadastro" | "todas";

export const REFERENCIAS_DIA_INDIVIDUAIS = ["limite", "fatal", "base", "cadastro"] as const;

export const ROTULO_REFERENCIA_DIA: Record<ReferenciaDiaLista, string> = {
  limite: "Data limite",
  fatal: "Data fatal",
  base: "Data-base",
  cadastro: "Data do cadastro",
  todas: "Todas",
};

/** Itens repetidos (ocorrências de uma série) valem como um só registro. */
export const idRegistroBase = (item: any): string =>
  String(item?.recorrencia_pai_id ?? String(item?.id ?? "").split("::")[0]);

/** Referências combinadas não multiplicam uma atividade ou seu cadastro recorrente. */
export const chaveItemDiaReferencia = (item: any, referencia: ReferenciaDiaLista): string =>
  `${item.origem}:${referencia === "limite" ? item.id : idRegistroBase(item)}`;

/**
 * Lista por referência: junta o que já está carregado na tela (mês aberto) com o
 * que foi buscado fora dele, sem repetir registro.
 */
export function juntarItensDiaReferencia<T>(
  carregados: readonly T[],
  buscados: readonly T[],
  dia: string,
  referencia: ReferenciaDiaLista,
): T[] {
  const vistos = new Set<string>();
  const saida: T[] = [];
  const incluir = (it: T) => {
    const chave = chaveItemDiaReferencia(it, referencia);
    if (vistos.has(chave)) return;
    vistos.add(chave);
    saida.push(it);
  };
  for (const it of carregados) if (itemCaiNoDia(it, dia, false, referencia)) incluir(it);
  for (const it of buscados) incluir(it);
  return saida;
}

/** Atividade sem processo vinculado (nem número gravado). */
export const itemSemProcesso = (item: any): boolean =>
  !item?.processo_id && !String(item?.processo?.numero ?? "").trim();

/**
 * Indica se o item deve aparecer no dia informado (yyyy-MM-dd).
 * Eventos/audiências de vários dias aparecem em todos os dias entre início e fim.
 * `referencia` troca a data comparada: fatal e data-base só existem em tarefas e
 * prazos; cadastro usa o dia de Brasília em que o registro foi criado.
 */
export function itemCaiNoDia(
  item: any,
  dia: string,
  usarFatal = false,
  referencia: ReferenciaDiaLista = "limite",
): boolean {
  if (referencia === "todas") {
    return REFERENCIAS_DIA_INDIVIDUAIS.some((r) => itemCaiNoDia(item, dia, false, r));
  }
  if (referencia === "base") {
    return item?.origem === "tarefa" && !!item.data_base && String(item.data_base).slice(0, 10) === dia;
  }
  if (referencia === "fatal") {
    return item?.origem === "tarefa" && !!item.data_fatal && String(item.data_fatal).slice(0, 10) === dia;
  }
  if (referencia === "cadastro") {
    // Prazos gerados a partir do processo não têm cadastro próprio.
    if (String(item?.id ?? "").startsWith("prazo-tst-")) return false;
    return !!item?.created_at && diaBrt(item.created_at) === dia;
  }
  const inicio = dataDoItemNaAgenda(item, usarFatal);
  if (inicio === dia) return true;
  if (item?.origem === "tarefa" || !item?.data_fim) return false;
  // Ocorrências de série recorrente duram só o próprio dia.
  if (item.recorrencia_pai_id || String(item.id ?? "").includes("::")) return false;
  // Início e fim pelo dia de Brasília, igual ao calendário.
  const ini = diaBrt(item.data_inicio) || inicio;
  const fim = diaBrt(item.data_fim) || String(item.data_fim).slice(0, 10);
  return !!ini && ini <= dia && fim >= dia;
}
