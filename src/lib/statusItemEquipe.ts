import { differenceInCalendarDays, isValid, parseISO } from "date-fns";
import { isItemRiscado, isItemTratado } from "@/components/shared/TratadoCheck";

/** Situações que a tela da Equipe permite filtrar. */
export type StatusFiltro = "todos" | "pendentes" | "atrasadas" | "cumpridas" | "cancelados";

/** Situação real de um item, igual ao selo exibido na lista. */
export type StatusItem = "pendente" | "atrasada" | "cumprida" | "cancelado";

export const STATUS_PARA_FILTRO: Record<StatusItem, StatusFiltro> = {
  pendente: "pendentes",
  atrasada: "atrasadas",
  cumprida: "cumpridas",
  cancelado: "cancelados",
};

interface ItemComDatas {
  data_fatal?: string | null;
  data_vencimento?: string | null;
  data_inicio?: string | null;
  status?: string | null;
  situacao?: string | null;
  status_tst?: string | null;
  origem?: string | null;
  data_cumprimento?: string | null;
  concluido_em?: string | null;
  tratado_em?: string | null;
  prazo_fatal_conferido?: boolean | null;
  titulo?: string | null;
}

export function getRefDate(item: ItemComDatas): Date | null {
  const raw = item.data_fatal ?? item.data_vencimento ?? item.data_inicio;
  if (!raw) return null;
  const d = parseISO(raw);
  return isValid(d) ? d : null;
}

export function isItemCancelado(item: ItemComDatas): boolean {
  const normalize = (v?: string | null) =>
    (v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  return [item.status, item.situacao, item.status_tst].some((v) =>
    ["cancelado", "cancelada"].includes(normalize(v)),
  );
}

/** Já tratado por quem cuida: concluído, protocolado, baixado ou enviado para revisão — nunca conta como atrasado. */
export function isItemResolvido(item: ItemComDatas): boolean {
  const n = (v?: string | null) => (v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  if ([item.status, item.situacao, item.status_tst].some((v) => ["revisao", "minutado_revisao", "em_revisao"].includes(n(v)))) return true;
  return isItemRiscado(item);
}

/** Classifica o item: cancelado > cumprido > atrasado > pendente (mesma ordem do selo). */
export function classificarStatus(item: ItemComDatas): StatusItem {
  if (isItemCancelado(item)) return "cancelado";
  if (isItemResolvido(item)) return "cumprida";
  const d = getRefDate(item);
  if (d && differenceInCalendarDays(d, new Date()) < 0) return "atrasada";
  return "pendente";
}

/** O item pertence ao filtro escolhido? */
export function itemCorrespondeFiltro(item: ItemComDatas, filtro: StatusFiltro): boolean {
  return filtro === "todos" || STATUS_PARA_FILTRO[classificarStatus(item)] === filtro;
}
