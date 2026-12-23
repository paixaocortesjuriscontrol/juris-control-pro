import { mensagemBloqueioSituacao } from "@/hooks/usePodeAlterarItem";
import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { desserializarAgenda, lerCacheAgenda, salvarCacheAgenda, serializarAgenda } from "@/lib/agendaCachePersistido";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { ajustarParaDiaUtil, lerAjusteDiaUtil } from "@/lib/recorrenciaDiaUtil";
import { startOfDay, endOfDay, parseISO, differenceInDays, addDays, addMonths, addYears } from "date-fns";
import { format } from "date-fns";
import { registrarAuditoriaTarefa } from "@/hooks/useAuditoriaTarefas";
import { dataInicioAudiencia } from "@/utils/date";
import { sincronizarWorkflowPorItem } from "@/lib/workflowExecutor";
import { parseOcorrenciaId, salvarBaixaOcorrencia, removerBaixaOcorrencia } from "@/lib/baixaOcorrencia";
import { isItemTratado } from "@/components/shared/TratadoCheck";
import { leiturasAgendaEmParalelo } from "@/lib/agendaConcorrencia";
import { resolverModoBuscaAgenda } from "@/lib/agendaModoBusca";
import { lerFonteAgendaPorTipo } from "@/lib/agendaRpc";


// Interface unificada que representa tanto eventos quanto tarefas
const AGENDA_GERA_PRAZO_FATAL_TST = false as boolean;

export interface ItemAgendaUnificado {
  id: string;
  titulo: string;
  descricao: string | null;
  observacoes?: string | null;
  tipo: string;
  origem: "evento" | "tarefa"; // Para identificar a origem
  /** Origem do cadastro da tarefa (projuris, analise_djen...). */
  origem_registro?: string | null;
  data_inicio: string;
  data_fim: string | null;
  dia_inteiro: boolean;
  local: string | null;
  recorrente: boolean;
  recorrencia_tipo: string | null;
  recorrencia_pai_id?: string | null;
  tarefa_pai_id?: string | null;
  /** true quando a situação exibida veio da baixa individual da ocorrência */
  baixa_individual?: boolean;
  status: string;
  prioridade?: string;
  concluido_em: string | null;
  created_at: string;
  updated_at: string;
  processo_id: string | null;
  coordenacao_id?: string | null;
  processo?: { id: string; numero: string; assunto?: string | null; cliente_id?: string | null; coordenacao_id?: string | null } | null;
  participantes?: { usuario_id: string; usuario?: { id: string; nome: string } }[];
  enviar_whatsapp?: boolean;
  total_parcelas?: number | null;
  grupo_parcelas?: string | null;
  numero_parcela?: number | null;
  valor_parcela?: number | null;
  dias_restantes?: number;
  is_atrasado?: boolean;
  // Para eventos
  criado_por?: string;
  // Para tarefas
  responsavel_id?: string;
  responsaveis_ids?: string[];
  responsavel?: { id: string; nome: string } | null;
  delegado_por_id?: string;
  criador?: { id: string; nome: string } | null;
  tipo_tarefa?: string | null;
  eh_defesa?: boolean;
  data_vencimento?: string | null;
  data_fatal?: string | null;
  /** Data usada para contar o prazo (só tarefas e prazos). */
  data_base?: string | null;
  data_prevista?: string | null;
  data_cumprimento?: string | null;
  origem_importacao?: string | null;
  ranking_data_conclusao?: string | null;
  // Projuris-specific fields
  identificador_projuris?: string | null;
  hora_criacao?: string | null;
  hora_prevista?: string | null;
  hora_fatal?: string | null;
  hora_conclusao?: string | null;
  link_local?: string | null;
  orgao?: string | null;
  orgao_julgador?: string | null;
  instancia?: string | null;
  situacao_processo?: string | null;
  partes_ativas?: string | null;
  partes_passivas?: string | null;
  outras_partes?: string | null;
  envolvimento_clientes?: string | null;
  criado_por_nome?: string | null;
  concluido_por_nome?: string | null;
  grupos_trabalho?: string | null;
  marcadores?: string | null;
  modulo?: string | null;
  quadro_kanban?: string | null;
  /** Quantidade de anexos (documentos) vinculados ao item. */
  anexos_count?: number;
}

export interface AgendaUnificadaFilters {
  /** Restringe a busca a estes processos (busca por número no modo Lista). */
  processoIds?: string[];
  /** Dígitos do CNJ buscado: também casa audiências com número gravado mas sem processo cadastrado. */
  processoNumeroDigits?: string;
  tipos?: string[];
  status?: string;
  dataInicio?: Date;
  dataFim?: Date;
  responsavelIds?: string[];
  coordenacaoId?: string;
  coordenacaoIds?: string[];
  clienteId?: string;
  origens?: ("evento" | "tarefa")[]; // Filtrar por origem
  fetchAll?: boolean; // Se true, busca todas as tarefas sem filtrar por usuário (para admins)
  pessoal?: boolean; // Se true, restringe aos vínculos de responsável, envolvido ou participante
  statusNotIn?: string[]; // Situações excluídas no banco
  statusIn?: string[]; // Situações exatas (filtro aplicado no banco)
  strictCoordenacaoIsolation?: boolean; // Se true, exclui itens sem processo da visão por coordenação
  enabled?: boolean; // Se false, a query não é executada
  persistir?: boolean; // Painel: guarda a última carga no navegador para abrir na hora
}

import { fonteAgendaCheia, proximaPaginaAgenda } from "@/lib/agendaPaginacao";

const PAGE_SIZE = 1000; // Supabase default limit
export const AGENDA_INFINITE_QUERY_KEY = "agenda-unificada-infinite-v2" as const;

const normalizeDedupText = (value: string) => value.replace(/\s+/g, " ").trim().toLowerCase();

const normalizeProcessDigits = (value: string | null | undefined) => String(value ?? "").replace(/\D/g, "");

const normalizeRecorrenciaTipo = (tipo: string | null | undefined) => {
  const normalized = String(tipo ?? "").toLowerCase().trim();
  if (["daily", "diaria", "diário", "diario"].includes(normalized)) return "daily";
  if (["weekdays", "uteis", "úteis", "dias_uteis", "dias-uteis", "business", "businessdays"].includes(normalized)) return "weekdays";
  if (["weekly", "semanal"].includes(normalized)) return "weekly";
  if (["monthly", "mensal"].includes(normalized)) return "monthly";
  if (["yearly", "annual", "anual"].includes(normalized)) return "yearly";
  return normalized;
};

/**
 * Proteção apenas de identidade: garante que o MESMO registro (origem + id) não
 * apareça duas vezes na tela ao juntar páginas. Não escondemos mais itens por
 * título/data/responsável — se o usuário criou duas tarefas iguais, as duas aparecem.
 */
const getAgendaDedupKey = (item: ItemAgendaUnificado) => `${item.origem}:${item.id}`;


/** Próximo dia útil (Seg–Sex), incluindo o próprio dia quando já é útil. */
function snapToWeekday(d: Date): Date {
  const out = new Date(d);
  while (out.getDay() === 0 || out.getDay() === 6) out.setDate(out.getDate() + 1);
  return out;
}

/** Avança N dias ÚTEIS (Seg–Sex) a partir de uma data. */
function addBusinessDays(d: Date, n: number): Date {
  let out = new Date(d);
  for (let i = 0; i < Math.max(1, n); i++) {
    do {
      out = new Date(out.getFullYear(), out.getMonth(), out.getDate() + 1, out.getHours(), out.getMinutes(), out.getSeconds());
    } while (out.getDay() === 0 || out.getDay() === 6);
  }
  return out;
}

export async function inChunks(build: (ids: string[]) => any, ids: string[], size = 150): Promise<any[]> {
  const leituras: (() => Promise<any[]>)[] = [];
  for (let i = 0; i < ids.length; i += size) {
    const lote = ids.slice(i, i + size);
    leituras.push(async () => {
      const { data, error } = await build(lote);
      if (error) throw error;
      return data ?? [];
    });
  }
  return (await leiturasAgendaEmParalelo(leituras, 1)).flat();
}

const ID_VAZIO = "00000000-0000-0000-0000-000000000000";

/** IDs de eventos ligados às pessoas; criar ou importar não é um vínculo pessoal. */
async function buscarIdsEventosPessoais(usuarioIds: string[]): Promise<string[]> {
  const ids = new Set<string>();
  for (const tabela of ["evento_responsaveis", "evento_envolvidos", "participantes_evento"]) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await (supabase as any)
        .from(tabela)
        .select("evento_id")
        .in("usuario_id", usuarioIds)
        .range(from, from + 999);
      if (error) throw error;
      (data ?? []).forEach((r: any) => r.evento_id && ids.add(String(r.evento_id)));
      if (!data || data.length < 1000) break;
    }
  }
  return [...ids];
}

export async function fetchAgendaPage(
  filters: AgendaUnificadaFilters,
  page: number,
  userId: string | undefined,
): Promise<ItemAgendaUnificado[]> {
  const user = userId ? { id: userId } : null;
  if (!user?.id) return [];

  // Modo de busca: as buscas prontas do banco (pessoal / escritório) evitam que
  // o navegador precise mandar listas enormes de identificadores de itens.
  const modoBusca = resolverModoBuscaAgenda(filters, user.id);
  const usandoRpc = modoBusca.modo !== "legado";
  const filtrosRpc = {
    dataInicio: filters.dataInicio ?? new Date(),
    dataFim: filters.dataFim ?? new Date(),
    tipos: filters.tipos,
    status: filters.status,
    statusIn: filters.statusIn,
    statusNotIn: filters.statusNotIn,
  };


      const resultItems: ItemAgendaUnificado[] = [];
      const seenIds = new Set<string>(); // Dedup: track seen IDs
      const today = startOfDay(new Date());
      const tipoFilters = filters.tipos ?? [];
      const eventTypeFilters = ["evento", "prazo", "audiencia", "parcelamento", "prazo_parcela"];
      const taskTypeFilters = ["tarefa", "tarefa_delegada", "evento", "prazo", "audiencia", "parcelamento"];
      const incluirEventos = !filters.origens || filters.origens.includes("evento");
      const incluirTarefas = !filters.origens || filters.origens.includes("tarefa");
      const incluirEventosPorTipo = tipoFilters.length === 0 || tipoFilters.some((t) => eventTypeFilters.includes(t));
      const incluirTarefasPorTipo = tipoFilters.length === 0 || tipoFilters.some((t) => taskTypeFilters.includes(t));
      const coordScopeIds = filters.coordenacaoIds?.length
        ? filters.coordenacaoIds
        : filters.coordenacaoId
          ? [filters.coordenacaoId]
          : [];
      const hasCoordScope = coordScopeIds.length > 0;

      // Calculate pagination ranges for each source separately
      // When fetchAll (admin escritório), use larger page size to reduce round trips
      const halfPage = filters.fetchAll || hasCoordScope ? PAGE_SIZE : Math.floor(PAGE_SIZE / 2);
      const from = page * halfPage;
      const to = from + halfPage - 1;
      // Marca se alguma fonte veio cheia (há mais páginas a buscar).
      let fonteCheia = false;

      // Constants for queries
      const EVENTOS_SELECT_WITH_JOINS = "*,processo:processos!eventos_agenda_processo_id_fkey(id,numero,assunto,coordenacao_id),documentos(count)" as const;
      const EVENTOS_SELECT_BASE = "*" as const;
      const TAREFAS_SELECT_WITH_JOINS =
        "id,titulo,descricao,data_vencimento,data_fatal,data_prevista,data_cumprimento,tipo_tarefa,eh_defesa,status,prioridade,observacoes,origem,created_at,updated_at,processo_id,coordenacao_id,responsavel_id,criado_por,identificador_projuris,hora_fatal,hora_prevista,data_base,prazo_dias,prazo_unidade,link_local,orgao,partes_ativas,partes_passivas,recorrente,recorrencia_tipo,recorrencia_intervalo,recorrencia_fim,recorrencia_rrule,processo:processos!tarefas_processo_id_fkey(id,numero,assunto,cliente_id,coordenacao_id),responsavel:profiles!tarefas_responsavel_id_fkey(id,nome),documentos(count)" as const;
      const TAREFAS_SELECT_BASE =
        "id,titulo,descricao,data_vencimento,data_fatal,data_prevista,data_cumprimento,tipo_tarefa,eh_defesa,status,prioridade,observacoes,origem,created_at,updated_at,processo_id,coordenacao_id,responsavel_id,criado_por,identificador_projuris,hora_fatal,hora_prevista,data_base,prazo_dias,prazo_unidade,link_local,orgao,partes_ativas,partes_passivas,recorrente,recorrencia_tipo,recorrencia_intervalo,recorrencia_fim,recorrencia_rrule" as const;

      const buildEventosQuery = (withJoins: boolean) => {
        if (withJoins) {
          return supabase.from("eventos_agenda").select(EVENTOS_SELECT_WITH_JOINS) as any;
        }
        return supabase.from("eventos_agenda").select(EVENTOS_SELECT_BASE) as any;
      };

      const buildTarefasQuery = (withJoins: boolean) => {
        if (withJoins) {
          return supabase.from("tarefas").select(TAREFAS_SELECT_WITH_JOINS) as any;
        }
        return supabase.from("tarefas").select(TAREFAS_SELECT_BASE) as any;
      };

      await leiturasAgendaEmParalelo([
        async () => {
      // ========= BUSCAR EVENTOS =========
      if (incluirEventos && incluirEventosPorTipo) {
        let eventos: any[] | null = null;
        if (usandoRpc) {
          const leitura = await lerFonteAgendaPorTipo(modoBusca, "eventos", filtrosRpc, from, halfPage);
          eventos = leitura.linhas;
          fonteCheia ||= leitura.temMais;
        } else {
        eventos = await (async () => {
        let queryEventos = buildEventosQuery(true);

        if (filters.processoIds?.length) queryEventos = queryEventos.in("processo_id", filters.processoIds);

        if (!filters.fetchAll && !hasCoordScope) {
          const targetUserIds =
            filters.responsavelIds && filters.responsavelIds.length > 0 ? filters.responsavelIds : [user.id];
          const eventosVinculados = await buscarIdsEventosPessoais(targetUserIds);
          queryEventos = queryEventos.in("id", eventosVinculados.length > 0 ? eventosVinculados : [ID_VAZIO]);
        }

        if (filters.tipos && filters.tipos.length > 0) {
          const tiposEvento = filters.tipos.filter((t) => eventTypeFilters.includes(t));
          if (tiposEvento.length > 0) {
            queryEventos = queryEventos.in("tipo", tiposEvento);
          }
        }

        // Não filtrar a situação do evento-pai aqui: uma ocorrência recorrente
        // pode ter situação própria, aplicada mais abaixo após a expansão da série.

        if (filters.dataInicio) {
          // Eventos recorrentes que começaram antes da janela precisam ser incluídos
          // para que a expansão de ocorrências no cliente cubra o intervalo pedido.
          const diIso = filters.dataInicio.toISOString();
          queryEventos = queryEventos.or(
            `data_inicio.gte.${diIso},data_fim.gte.${diIso},recorrente.eq.true,recorrencia_tipo.not.is.null`
          );
        }

        if (filters.dataFim) {
          queryEventos = queryEventos.lte("data_inicio", filters.dataFim.toISOString());
        }

        // Apply range for pagination
        queryEventos = queryEventos.range(from, to);

        let { data: eventos, error: eventosError } = await queryEventos;

        if (eventosError) {
          console.error("Erro ao buscar eventos:", eventosError);
          // fallback sem joins
          let queryEventosFallback = buildEventosQuery(false);
          if (!filters.fetchAll && !hasCoordScope) {
            const targetUserIds =
              filters.responsavelIds && filters.responsavelIds.length > 0 ? filters.responsavelIds : [user.id];
            const eventosVinculados = await buscarIdsEventosPessoais(targetUserIds);
            queryEventosFallback = queryEventosFallback.in("id", eventosVinculados.length > 0 ? eventosVinculados : [ID_VAZIO]);
          }
          if (filters.tipos && filters.tipos.length > 0) {
            const tiposEvento = filters.tipos.filter((t) => eventTypeFilters.includes(t));
            if (tiposEvento.length > 0) {
              queryEventosFallback = queryEventosFallback.in("tipo", tiposEvento);
            }
          }
          // A situação efetiva de recorrências é aplicada depois da expansão.
          if (filters.dataInicio) {
            const diIso = filters.dataInicio.toISOString();
            queryEventosFallback = queryEventosFallback.or(
              `data_inicio.gte.${diIso},data_fim.gte.${diIso},recorrente.eq.true,recorrencia_tipo.not.is.null`
            );
          }
          if (filters.dataFim) {
            queryEventosFallback = queryEventosFallback.lte("data_inicio", filters.dataFim.toISOString());
          }
          queryEventosFallback = queryEventosFallback.range(from, to);
          const fallbackRes = await queryEventosFallback;
          eventos = fallbackRes.data;
          eventosError = fallbackRes.error;
        }

        if (eventosError) throw eventosError;
        fonteCheia ||= fonteAgendaCheia(eventos, halfPage);
        return eventos;
        })();

        }

        if (eventos && eventos.length > 0) {

          const eventIds = eventos.map((e: any) => e.id);
          const participanteRows: any[] = usandoRpc
            ? (eventos as any[]).flatMap((e: any) =>
                (e.participantes ?? []).map((p: any) => ({ ...p, evento_id: e.id })),
              )
            : await inChunks(
                (c) => supabase.from("participantes_evento").select("evento_id, usuario_id").in("evento_id", c),
                eventIds,
              );
          const envolvidoRows: any[] = usandoRpc
            ? (eventos as any[]).flatMap((e: any) =>
                (e.envolvidos ?? []).map((usuario_id: string) => ({ evento_id: e.id, usuario_id })),
              )
            : await inChunks(
                (c) => (supabase as any).from("evento_envolvidos").select("evento_id, usuario_id").in("evento_id", c),
                eventIds,
              );
          const responsavelRows: any[] = usandoRpc
            ? (eventos as any[]).flatMap((e: any) =>
                (e.responsaveis ?? []).map((usuario_id: string) => ({ evento_id: e.id, usuario_id })),
              )
            : await inChunks(
                (c) => (supabase as any).from("evento_responsaveis").select("evento_id, usuario_id").in("evento_id", c),
                eventIds,
              );
          const responsaveisPorEvento = new Map<string, string[]>();
          responsavelRows.forEach((r) => {
            if (!r.evento_id || !r.usuario_id) return;
            responsaveisPorEvento.set(r.evento_id, [...(responsaveisPorEvento.get(r.evento_id) ?? []), r.usuario_id]);
          });

          const eventProcessCoordIds = new Map<string, string[]>();
          if (!usandoRpc && hasCoordScope) {
            const eventoProcessosRows = await inChunks(
              (c) => (supabase as any).from("evento_processos").select("evento_id, processo:processos(coordenacao_id)").in("evento_id", c),
              eventIds,
            );

            (eventoProcessosRows || []).forEach((row: any) => {
              const coordId = row?.processo?.coordenacao_id;
              if (!row?.evento_id || !coordId) return;
              const current = eventProcessCoordIds.get(row.evento_id) || [];
              current.push(coordId);
              eventProcessCoordIds.set(row.evento_id, current);
            });
          }

          const participantUserIds = Array.from(
            new Set([...(participanteRows || []), ...(envolvidoRows || [])].map((p: any) => p.usuario_id).filter(Boolean))
          );

          const profilesById = new Map<string, { id: string; nome: string }>();
          if (!usandoRpc && participantUserIds.length > 0) {
            const participantesUsuarios = await inChunks(
              (c) => supabase.from("profiles").select("id, nome").in("id", c),
              participantUserIds,
            );
            (participantesUsuarios || []).forEach((u: any) => {
              if (u?.id) profilesById.set(u.id, { id: u.id, nome: u.nome });
            });
          }

          const participantes = [...new Map(
            [...(participanteRows || []), ...(envolvidoRows || [])].map((p: any) => [
              `${p.evento_id}:${p.usuario_id}`,
              { ...p, usuario: p.usuario ?? profilesById.get(p.usuario_id) },
            ]),
          ).values()];

          let eventosFiltered = eventos;
          if (!usandoRpc && !hasCoordScope && filters.responsavelIds && filters.responsavelIds.length > 0) {
            eventosFiltered = eventos.filter((evento: any) => {
              const eventParticipants = participantes?.filter((p) => p.evento_id === evento.id) || [];
              const participantIds = eventParticipants.map((p) => p.usuario_id);
              return (
                (responsaveisPorEvento.get(evento.id) ?? []).some((id) => filters.responsavelIds!.includes(id)) ||
                participantIds.some((id) => filters.responsavelIds!.includes(id))
              );
            });
          }

          if (!usandoRpc && hasCoordScope) {

            eventosFiltered = eventosFiltered.filter((evento: any) => {
              const direct = (evento as any).coordenacao_id;
              if (direct) return coordScopeIds.includes(direct);
              const procCoord = evento.processo && (evento.processo as { coordenacao_id?: string | null }).coordenacao_id;
              if (procCoord) return coordScopeIds.includes(procCoord);
              const linkedCoords = eventProcessCoordIds.get(evento.id) || [];
              if (linkedCoords.some((coordId) => coordScopeIds.includes(coordId))) return true;
              if (filters.strictCoordenacaoIsolation) return false;
              if (filters.responsavelIds && filters.responsavelIds.length > 0) {
                const eventParticipants = participantes?.filter((p) => p.evento_id === evento.id) || [];
                const participantIds = eventParticipants.map((p) => p.usuario_id);
                return (
                  (responsaveisPorEvento.get(evento.id) ?? []).some((id) => filters.responsavelIds!.includes(id)) ||
                  participantIds.some((id) => filters.responsavelIds!.includes(id))
                );
              }
              return false;
            });
          }

          for (const evento of eventosFiltered) {
            // Datas efetivas para o evento: original + expansão de recorrência
            const parcelamentoOuGrupo = !!(evento as any).grupo_parcelas;
            // Tolera casos legados em que a coluna `recorrente` não foi marcada,
            // mas `recorrencia_tipo` está preenchido.
            const isRecorrente = !!evento.recorrencia_tipo && !parcelamentoOuGrupo;
            const dataOriginal = parseISO(evento.data_inicio);
            const dataFimEvento = evento.data_fim ? parseISO(evento.data_fim) : null;
            const duracaoMs = dataFimEvento ? dataFimEvento.getTime() - dataOriginal.getTime() : 0;

            const windowStart = filters.dataInicio ?? new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const windowEnd =
              filters.dataFim ?? new Date(today.getFullYear(), today.getMonth() + 3, 0, 23, 59, 59);
            const recorrenciaFim = evento.recorrencia_fim
              ? String(evento.recorrencia_fim).length <= 10
                ? endOfDay(parseISO(evento.recorrencia_fim))
                : parseISO(evento.recorrencia_fim)
              : null;
            const hardStop = recorrenciaFim && recorrenciaFim < windowEnd ? recorrenciaFim : windowEnd;

            const ocorrencias: Date[] = [];
            if (!isRecorrente) {
              ocorrencias.push(dataOriginal);
            } else {
              const tipo = normalizeRecorrenciaTipo(evento.recorrencia_tipo);
              const intervalo = Math.max(1, Number(evento.recorrencia_intervalo || 1));
              const diasSemana: number[] | null = Array.isArray(evento.recorrencia_dias_semana)
                ? evento.recorrencia_dias_semana
                : null;

              // Dias úteis: a série sempre começa em um dia útil (Seg–Sex).
              let cursor = tipo === "weekdays" ? snapToWeekday(dataOriginal) : new Date(dataOriginal);
              let safety = 0;
              const MAX = 20000;
              while (cursor <= hardStop && safety < MAX) {
                safety++;
                if (cursor >= windowStart) {
                  if (tipo === "weekly" && diasSemana && diasSemana.length > 0) {
                    // expandir os dias marcados dentro da semana do cursor
                    for (const d of diasSemana) {
                      const diff = ((d - cursor.getDay()) + 7) % 7;
                      const occ = addDays(cursor, diff);
                      if (occ >= windowStart && occ <= hardStop) ocorrencias.push(occ);
                    }
                  } else {
                    ocorrencias.push(new Date(cursor));
                  }
                }
                // avança conforme a frequência
                if (tipo === "daily") cursor = addDays(cursor, intervalo);
                else if (tipo === "weekdays") cursor = addBusinessDays(cursor, intervalo);
                else if (tipo === "weekly") cursor = addDays(cursor, 7 * intervalo);
                else if (tipo === "monthly") cursor = addMonths(cursor, intervalo);
                else if (tipo === "yearly") cursor = addYears(cursor, intervalo);
                else break;
              }

              // garantir a data original mesmo se antes da janela ficaria sem exibição
              if (ocorrencias.length === 0 && dataOriginal >= windowStart && dataOriginal <= hardStop) {
                ocorrencias.push(dataOriginal);
              }
            }

            for (const occ of ocorrencias) {
              const occIso = occ.toISOString();
              const occId = isRecorrente ? `${evento.id}::${occIso.slice(0, 10)}` : evento.id;
              if (seenIds.has(occId)) continue;
              seenIds.add(occId);

              const diasRestantes = differenceInDays(startOfDay(occ), today);
              const isAtrasado = diasRestantes < 0 && evento.status !== "concluido";
              // Em eventos recorrentes, data_fim costuma guardar o fim da série
              // (ex.: 12:00 de hoje até 13:00 de daqui a 4 meses). Cada ocorrência
              // deve durar só o horário do dia; senão ela se espalha por vários
              // dias e o mesmo evento aparece repetido no calendário.
              const DIA_MS = 24 * 60 * 60 * 1000;
              const duracaoOccMs = isRecorrente && duracaoMs >= DIA_MS ? duracaoMs % DIA_MS : duracaoMs;
              const dataFimOcc = duracaoOccMs > 0
                ? new Date(occ.getTime() + duracaoOccMs).toISOString()
                : isRecorrente
                ? occIso
                : evento.data_fim;

              resultItems.push({
                id: occId,
                titulo: evento.titulo,
                descricao: evento.descricao,
                tipo: evento.tipo,
                origem: "evento",
                data_inicio: occIso,
                data_fim: dataFimOcc,
                dia_inteiro: evento.dia_inteiro || false,
                local: evento.local,
                recorrente: evento.recorrente || false,
                recorrencia_tipo: evento.recorrencia_tipo,
                recorrencia_pai_id: isRecorrente ? evento.id : null,
                status: evento.status,
                concluido_em: evento.concluido_em,
                created_at: evento.created_at,
                updated_at: evento.updated_at,
                processo_id: evento.processo_id,
                coordenacao_id: (evento as any).coordenacao_id ?? null,
                processo: evento.processo,
                responsaveis_ids: responsaveisPorEvento.get(evento.id) ?? [],
                participantes: participantes?.filter((p) => p.evento_id === evento.id) || [],
                enviar_whatsapp: evento.enviar_whatsapp,
                total_parcelas: evento.total_parcelas,
                grupo_parcelas: (evento as any).grupo_parcelas ?? null,
                numero_parcela: (evento as any).numero_parcela ?? null,
                valor_parcela: (evento as any).valor_parcela ?? null,
                criado_por: evento.criado_por,
                anexos_count: (evento as any).documentos?.[0]?.count ?? 0,
                dias_restantes: diasRestantes,
                is_atrasado: isAtrasado,
              });
            }
          }
        }
      }

        },
        async () => {
      // ========= BUSCAR TAREFAS =========
      if (incluirTarefas && incluirTarefasPorTipo) {
        let tarefaIdsPorResponsavel: string[] = [];
        let tarefas: any[] | null = null;
        if (usandoRpc) {
          const leitura = await lerFonteAgendaPorTipo(modoBusca, "tarefas", filtrosRpc, from, halfPage);
          tarefas = leitura.linhas;
          fonteCheia ||= leitura.temMais;
        } else {
        tarefas = await (async () => {
        let queryTarefas = buildTarefasQuery(true);
        if (filters.processoIds?.length) queryTarefas = queryTarefas.in("processo_id", filters.processoIds);

        // Tarefas onde o(s) usuário(s) alvo aparecem em tarefa_responsaveis
        // (multi-responsáveis): sem isso, prazos com mais de um responsável só
        // apareciam para o responsável "principal" (tarefas.responsavel_id).
        const targetTaskUserIds =
          filters.responsavelIds && filters.responsavelIds.length > 0 ? filters.responsavelIds : [user.id];
        if (page === 0 && !filters.fetchAll && coordScopeIds.length === 0) {

          // IMPORTANTE: restringir ao período exibido. Sem isso a lista de ids
          // podia chegar a milhares e a URL do filtro `or(...)` estourava o
          // limite do servidor, fazendo a consulta falhar e "sumir tudo".
          let vinculosQuery = supabase
            .from("tarefa_responsaveis")
            .select("tarefa_id, tarefas!inner(data_vencimento)")
            .in("usuario_id", targetTaskUserIds);
          if (filters.dataInicio) {
            const di = filters.dataInicio;
            vinculosQuery = vinculosQuery.gte(
              "tarefas.data_vencimento",
              `${di.getFullYear()}-${String(di.getMonth() + 1).padStart(2, "0")}-${String(di.getDate()).padStart(2, "0")}`,
            );
          }
          if (filters.dataFim) {
            const df = filters.dataFim;
            vinculosQuery = vinculosQuery.lte(
              "tarefas.data_vencimento",
              `${df.getFullYear()}-${String(df.getMonth() + 1).padStart(2, "0")}-${String(df.getDate()).padStart(2, "0")}`,
            );
          }
          // Envolvidos (tarefa_envolvidos) no mesmo período: sem isso, quem só
          // estava envolvida no prazo não aparecia ao filtrar pela pessoa.
          let envolvidosQuery = supabase
            .from("tarefa_envolvidos")
            .select("tarefa_id, tarefas!inner(data_vencimento)")
            .in("usuario_id", targetTaskUserIds);
          if (filters.dataInicio) {
            const di = filters.dataInicio;
            envolvidosQuery = envolvidosQuery.gte(
              "tarefas.data_vencimento",
              `${di.getFullYear()}-${String(di.getMonth() + 1).padStart(2, "0")}-${String(di.getDate()).padStart(2, "0")}`,
            );
          }
          if (filters.dataFim) {
            const df = filters.dataFim;
            envolvidosQuery = envolvidosQuery.lte(
              "tarefas.data_vencimento",
              `${df.getFullYear()}-${String(df.getMonth() + 1).padStart(2, "0")}-${String(df.getDate()).padStart(2, "0")}`,
            );
          }
          // Sem limite: lê todos os vínculos em páginas de 1.000 (só na 1ª página da agenda).
          const lerTodos = async (q: any): Promise<any[]> => {
            const out: any[] = [];
            for (let i = 0; ; i++) {
              const { data, error } = await q.range(i * 1000, i * 1000 + 999);
              if (error) throw error;
              out.push(...(data || []));
              if (!data || data.length < 1000) return out;
            }
          };
          const vinculos = await lerTodos(vinculosQuery);
          const vinculosRecorrentes = await lerTodos(
            supabase
              .from("tarefa_responsaveis")
              .select("tarefa_id, tarefas!inner(recorrencia_tipo)")
              .in("usuario_id", targetTaskUserIds)
              .not("tarefas.recorrencia_tipo", "is", null),
          );
          const vinculosEnv = await lerTodos(envolvidosQuery);
          tarefaIdsPorResponsavel = Array.from(
            new Set(
              [...vinculos, ...vinculosRecorrentes, ...vinculosEnv]
                .map((v: any) => v.tarefa_id)
                .filter(Boolean),
            )
          );
        }
        // Os IDs vinculados não entram no `or(...)`: são buscados em lotes na 1ª página,
        // para o endereço da busca nunca passar do tamanho aceito pelo servidor.
        const buildTarefasOr = (ids: string) => `responsavel_id.in.(${ids})`;

        if (coordScopeIds.length > 0) {
          // Coordenação escolhida (inclusive admin no modo Escritório): filtrar no banco.
          // Sem isso, o admin baixava 1.000 itens de todas as coordenações e o fim do
          // mês da coordenação escolhida ficava de fora.
          queryTarefas = queryTarefas.in("coordenacao_id", coordScopeIds);
        } else if (filters.fetchAll) {
          // Admin vendo todas - sem filtro
        } else if (filters.responsavelIds && filters.responsavelIds.length > 0) {
          // Tarefas onde o usuário (ou qualquer membro filtrado) é responsável
          // principal; co-responsáveis e envolvidos entram pelos vínculos em lotes.
          queryTarefas = queryTarefas.or(buildTarefasOr(filters.responsavelIds.join(",")));
        } else {
          // Usuário comum vendo apenas suas próprias tarefas
          queryTarefas = queryTarefas.or(buildTarefasOr(user.id));
        }

        if (filters.status && filters.status !== "todas") {
          if (filters.status === "pendente") {
            queryTarefas = queryTarefas.eq("status", "pendente");
          } else if (filters.status === "concluido") {
            queryTarefas = queryTarefas.eq("status", "cumprido");
          }
        }

        if (filters.statusIn && filters.statusIn.length > 0) {
          queryTarefas = queryTarefas.in("status", filters.statusIn as any);
        } else if (filters.statusNotIn && filters.statusNotIn.length > 0) {
          queryTarefas = queryTarefas.not("status", "in", `(${filters.statusNotIn.join(",")})`);
        }

        if (filters.dataInicio) {
          const di = filters.dataInicio;
          const diStr = `${di.getFullYear()}-${String(di.getMonth() + 1).padStart(2, "0")}-${String(di.getDate()).padStart(2, "0")}`;
          // Recorrentes iniciadas antes da janela vêm numa consulta própria na 1ª página
          // (são poucas). Um OR aqui impedia o uso do índice e varria a tabela inteira a cada página.
          queryTarefas = queryTarefas.gte("data_vencimento", diStr);
        }


        if (filters.dataFim) {
          const df = filters.dataFim;
          const dfStr = `${df.getFullYear()}-${String(df.getMonth() + 1).padStart(2, "0")}-${String(df.getDate()).padStart(2, "0")}`;
          queryTarefas = queryTarefas.lte("data_vencimento", dfStr);
        }

        // Atas vêm numa consulta própria na 1ª página (são poucas); aqui ficam de fora
        // para não chegarem só na última página e deixarem o card de Atas zerado.
        queryTarefas = queryTarefas.or("tipo_tarefa.is.null,tipo_tarefa.neq.ATA");
        // Ordenar por data_vencimento para que os registros mais próximos cheguem primeiro
        queryTarefas = queryTarefas.order("data_vencimento", { ascending: true, nullsFirst: false });

        // Apply range for pagination
        queryTarefas = queryTarefas.range(from, to);

        let { data: tarefas, error: tarefasError } = await queryTarefas;

        if (tarefasError) {
          console.error("Erro ao buscar tarefas:", tarefasError);
          let queryTarefasFallback = buildTarefasQuery(false);
          if (filters.processoIds?.length) queryTarefasFallback = queryTarefasFallback.in("processo_id", filters.processoIds);
          let shouldRunFallbackQuery = true;

          if (filters.fetchAll) {
            // sem filtro
          } else if (coordScopeIds.length > 0) {
            // Fallback sem join: usa a coordenação da própria tarefa
            // (a lista de processos da coordenação estourava o tamanho da URL).
            queryTarefasFallback = queryTarefasFallback.in("coordenacao_id", coordScopeIds);
          } else if (filters.responsavelIds && filters.responsavelIds.length > 0) {
            queryTarefasFallback = queryTarefasFallback.or(buildTarefasOr(filters.responsavelIds.join(",")));
          } else {
            queryTarefasFallback = queryTarefasFallback.or(buildTarefasOr(user.id));
          }

          if (shouldRunFallbackQuery) {
            if (filters.status && filters.status !== "todas") {
              if (filters.status === "pendente") {
                queryTarefasFallback = queryTarefasFallback.eq("status", "pendente");
              } else if (filters.status === "concluido") {
                queryTarefasFallback = queryTarefasFallback.eq("status", "cumprido");
              }
            }
            if (filters.dataInicio) {
              const di = filters.dataInicio;
              const diStr = `${di.getFullYear()}-${String(di.getMonth() + 1).padStart(2, "0")}-${String(di.getDate()).padStart(2, "0")}`;
              queryTarefasFallback = queryTarefasFallback.gte("data_vencimento", diStr);
            }

            if (filters.dataFim) {
              const df = filters.dataFim;
              const dfStr = `${df.getFullYear()}-${String(df.getMonth() + 1).padStart(2, "0")}-${String(df.getDate()).padStart(2, "0")}`;
              queryTarefasFallback = queryTarefasFallback.lte("data_vencimento", dfStr);
            }
            if (filters.statusIn && filters.statusIn.length > 0) {
              queryTarefasFallback = queryTarefasFallback.in("status", filters.statusIn as any);
            } else if (filters.statusNotIn && filters.statusNotIn.length > 0) {
              queryTarefasFallback = queryTarefasFallback.not("status", "in", `(${filters.statusNotIn.join(",")})`);
            }
            queryTarefasFallback = queryTarefasFallback.or("tipo_tarefa.is.null,tipo_tarefa.neq.ATA");
            queryTarefasFallback = queryTarefasFallback
              .order("data_vencimento", { ascending: true, nullsFirst: false })
              .order("id", { ascending: true })
              .range(from, to);
            const fallbackRes = await queryTarefasFallback;
            tarefas = fallbackRes.data;
            tarefasError = fallbackRes.error;
          }
        }

        if (tarefasError) throw tarefasError;
        fonteCheia ||= fonteAgendaCheia(tarefas, halfPage);

        // Atas: todas do período na primeira página, numa consulta pequena e rápida.
        if (page === 0) {
          const dStr = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          const montarAta = (comJoins: boolean) => {
          let qAta = buildTarefasQuery(comJoins).eq("tipo_tarefa", "ATA");
          if (filters.processoIds?.length) qAta = qAta.in("processo_id", filters.processoIds);
          if (coordScopeIds.length > 0) qAta = qAta.in("coordenacao_id", coordScopeIds);
          else if (!filters.fetchAll) {
            qAta = qAta.or(buildTarefasOr(filters.responsavelIds?.length ? filters.responsavelIds.join(",") : user.id));
          }
          if (filters.status === "pendente") qAta = qAta.eq("status", "pendente");
          else if (filters.status === "concluido") qAta = qAta.eq("status", "cumprido");
          if (filters.statusIn?.length) qAta = qAta.in("status", filters.statusIn as any);
          else if (filters.statusNotIn?.length) qAta = qAta.not("status", "in", `(${filters.statusNotIn.join(",")})`);
          if (filters.dataInicio) qAta = qAta.or(`data_vencimento.gte.${dStr(filters.dataInicio)},recorrencia_tipo.not.is.null`);
          if (filters.dataFim) qAta = qAta.lte("data_vencimento", dStr(filters.dataFim));
          return qAta.order("data_vencimento", { ascending: true }).limit(1000);
          };
          let { data: atas, error: atasError } = await montarAta(true);
          if (atasError) ({ data: atas, error: atasError } = await montarAta(false));
          if (atasError) throw atasError;
          if (atas?.length) {
            const ids = new Set((tarefas || []).map((t: any) => t.id));
            tarefas = [...(atas as any[]).filter((t: any) => !ids.has(t.id)), ...(tarefas || [])] as any;
          }

          // Recorrentes (não-Ata) cuja série começou antes da janela: poucas, uma vez só.
          if (filters.dataInicio) {
            const montarRec = (comJoins: boolean) => {
              let q = buildTarefasQuery(comJoins)
                .not("recorrencia_tipo", "is", null)
                .lt("data_vencimento", dStr(filters.dataInicio!))
                .or("tipo_tarefa.is.null,tipo_tarefa.neq.ATA");
              if (filters.processoIds?.length) q = q.in("processo_id", filters.processoIds);
              if (coordScopeIds.length > 0) q = q.in("coordenacao_id", coordScopeIds);
              else if (!filters.fetchAll) {
                q = q.or(buildTarefasOr(filters.responsavelIds?.length ? filters.responsavelIds.join(",") : user.id));
              }
              if (filters.status === "pendente") q = q.eq("status", "pendente");
              else if (filters.status === "concluido") q = q.eq("status", "cumprido");
              if (filters.statusIn?.length) q = q.in("status", filters.statusIn as any);
              else if (filters.statusNotIn?.length) q = q.not("status", "in", `(${filters.statusNotIn.join(",")})`);
              return q.limit(1000);
            };
            let { data: recs, error: recError } = await montarRec(true);
            if (recError) ({ data: recs, error: recError } = await montarRec(false));
            if (recError) throw recError;
            if (recs?.length) {
              const ids = new Set((tarefas || []).map((t: any) => t.id));
              tarefas = [...(recs as any[]).filter((t: any) => !ids.has(t.id)), ...(tarefas || [])] as any;
            }
          }

          // Tarefas em que as pessoas são co-responsáveis/envolvidas: todas, em lotes de IDs.
          if (tarefaIdsPorResponsavel.length > 0) {
            const montarVinc = (comJoins: boolean) => (ids: string[]) => {
              let q = buildTarefasQuery(comJoins).in("id", ids);
              if (filters.processoIds?.length) q = q.in("processo_id", filters.processoIds);
              if (filters.status === "pendente") q = q.eq("status", "pendente");
              else if (filters.status === "concluido") q = q.eq("status", "cumprido");
              if (filters.statusIn?.length) q = q.in("status", filters.statusIn as any);
              else if (filters.statusNotIn?.length) q = q.not("status", "in", `(${filters.statusNotIn.join(",")})`);
              if (filters.dataInicio) q = q.or(`data_vencimento.gte.${dStr(filters.dataInicio)},recorrencia_tipo.not.is.null`);
              if (filters.dataFim) q = q.lte("data_vencimento", dStr(filters.dataFim));
              return q;
            };
            let vinc: any[];
            try {
              vinc = await inChunks(montarVinc(true), tarefaIdsPorResponsavel);
            } catch {
              vinc = await inChunks(montarVinc(false), tarefaIdsPorResponsavel);
            }
            if (vinc.length) {
              const ids = new Set((tarefas || []).map((t: any) => t.id));
              tarefas = [...(tarefas || []), ...vinc.filter((t: any) => !ids.has(t.id))] as any;
            }
          }
        }
        return tarefas;
        })();
        }

        if (tarefas) {

          const incluirTipoTarefa = !filters.tipos || filters.tipos.length === 0 || filters.tipos.some((t) => taskTypeFilters.includes(t));

          if (incluirTipoTarefa) {
            let tarefasFiltradas = tarefas;
            if (filters.tipos && filters.tipos.length > 0) {
              tarefasFiltradas = tarefasFiltradas.filter((t: any) => {
                const tipoUpper = (t.tipo_tarefa ?? "").toUpperCase().trim();
                const isAudiencia = tipoUpper === "AUDIÊNCIA" || tipoUpper === "AUDIENCIA";
                const isPrazo = tipoUpper === "PRAZO";
                const isEventoLegacy = tipoUpper === "EVENTO";
                const isParcelamentoLegacy = tipoUpper === "PARCELAMENTO" || tipoUpper === "PARCELAMENTO_RECORRENTE";
                const isTarefa = !isAudiencia && !isPrazo && !isEventoLegacy && !isParcelamentoLegacy;
                return (
                  (filters.tipos!.includes("audiencia") && isAudiencia) ||
                  (filters.tipos!.includes("prazo") && isPrazo) ||
                  (filters.tipos!.includes("evento") && isEventoLegacy) ||
                  (filters.tipos!.includes("parcelamento") && isParcelamentoLegacy) ||
                  ((filters.tipos!.includes("tarefa") || filters.tipos!.includes("tarefa_delegada")) && isTarefa)
                );
              });
            }
            if (filters.clienteId) {
              tarefasFiltradas = tarefasFiltradas.filter(
                (t: any) => t.processo && (t.processo as { cliente_id?: string }).cliente_id === filters.clienteId
              );
            }
            if (coordScopeIds.length > 0) {
              tarefasFiltradas = tarefasFiltradas.filter((t: any) => {
                const direct = (t as any).coordenacao_id;
                if (direct) return coordScopeIds.includes(direct);
                const procCoord = t.processo && (t.processo as { coordenacao_id?: string | null }).coordenacao_id;
                if (procCoord) return coordScopeIds.includes(procCoord);
                if (filters.strictCoordenacaoIsolation) return false;
                if (filters.responsavelIds && filters.responsavelIds.length > 0) {
                  return filters.responsavelIds.includes(t.responsavel_id);
                }
                return false;
              });
            }

            // Buscar criadores separadamente (sem FK no banco)
            const criadorIds = [...new Set(tarefasFiltradas.map((t: any) => t.criado_por as string).filter(Boolean))] as string[];

            // Buscar todos os responsáveis (multi-responsáveis) das tarefas exibidas
            const respMap: Record<string, string[]> = {};
            const envMap: Record<string, string[]> = {};
            const criadoresMap: Record<string, { id: string; nome: string }> = {};
            const tarefaIdsExibidas = tarefasFiltradas.map((t: any) => t.id as string);
            if (usandoRpc) {
              // As linhas já chegam do banco com responsáveis, envolvidos e criador.
              for (const t of tarefasFiltradas as any[]) {
                respMap[t.id] = Array.isArray(t.responsaveis) ? t.responsaveis : [];
                envMap[t.id] = Array.isArray(t.envolvidos) ? t.envolvidos : [];
                if (t.criador?.id) criadoresMap[t.criador.id] = t.criador;
              }
            }
            if (!usandoRpc && tarefaIdsExibidas.length > 0) {

              // Em lotes: listas grandes de ids estouram o tamanho da URL e a consulta falha.
              const chunks: string[][] = [];
              for (let i = 0; i < tarefaIdsExibidas.length; i += 150) chunks.push(tarefaIdsExibidas.slice(i, i + 150));
              const [results, envResults] = await Promise.all([
                Promise.all(
                  chunks.map((c) => supabase.from("tarefa_responsaveis").select("tarefa_id, usuario_id").in("tarefa_id", c)),
                ),
                Promise.all(
                  chunks.map((c) => supabase.from("tarefa_envolvidos").select("tarefa_id, usuario_id").in("tarefa_id", c)),
                ),
              ]);
              results.flatMap((r) => r.data || []).forEach((r: any) => {
                if (!r?.tarefa_id || !r?.usuario_id) return;
                (respMap[r.tarefa_id] ||= []).push(r.usuario_id);
              });
              envResults.flatMap((r) => r.data || []).forEach((r: any) => {
                if (!r?.tarefa_id || !r?.usuario_id) return;
                (envMap[r.tarefa_id] ||= []).push(r.usuario_id);
              });
            }
            if (!usandoRpc && criadorIds.length > 0) {

              const { data: criadores } = await supabase
                .from("profiles")
                .select("id,nome")
                .in("id", criadorIds);
              if (criadores) {
                Object.assign(criadoresMap, Object.fromEntries(criadores.map((c: any) => [c.id, c])));
              }
            }

            for (const tarefa of tarefasFiltradas) {
              const dataBaseISO: string | null = tarefa.data_vencimento ?? tarefa.data_fatal ?? tarefa.created_at ?? null;
              if (!dataBaseISO) continue;

              const dataBase = parseISO(dataBaseISO);
              const statusUnificado = tarefa.status === "cumprido" ? "concluido" : tarefa.status;
              const tipoTarefaUpper = (tarefa.tipo_tarefa ?? "").toUpperCase().trim();
              // No modo fetchAll (admin/escritório), não classificar como "delegada" — o tipo vem do banco.
              // No modo pessoal, tarefas criadas por outros são "delegadas".
              const tipoTarefa = tipoTarefaUpper === "AUDIÊNCIA" || tipoTarefaUpper === "AUDIENCIA"
                ? "audiencia"
                : tipoTarefaUpper === "EVENTO"
                ? "evento"
                : tipoTarefaUpper === "PRAZO"
                ? "prazo"
                : (!filters.fetchAll && tarefa.criado_por !== user.id && tarefa.responsavel_id === user.id)
                ? "tarefa_delegada"
                : "tarefa";

              // Expansão de recorrência para tarefas/prazos
              const isRecorrenteT = !!(tarefa as any).recorrencia_tipo;
              const windowStartT = filters.dataInicio ?? new Date(today.getFullYear(), today.getMonth() - 1, 1);
              const windowEndT =
                filters.dataFim ?? new Date(today.getFullYear(), today.getMonth() + 3, 0, 23, 59, 59);
              const recorrenciaFimT = (tarefa as any).recorrencia_fim
                ? endOfDay(parseISO(String((tarefa as any).recorrencia_fim)))
                : null;
              const hardStopT = recorrenciaFimT && recorrenciaFimT < windowEndT ? recorrenciaFimT : windowEndT;

              const ocorrenciasT: Date[] = [];
              if (!isRecorrenteT) {
                ocorrenciasT.push(dataBase);
              } else {
                const tipo = normalizeRecorrenciaTipo((tarefa as any).recorrencia_tipo);
                const intervalo = Math.max(1, Number((tarefa as any).recorrencia_intervalo || 1));
                const ajusteT = lerAjusteDiaUtil((tarefa as any).recorrencia_rrule);
                // Dias úteis: a série sempre começa em um dia útil (Seg–Sex).
                let cursor = tipo === "weekdays" ? snapToWeekday(dataBase) : new Date(dataBase);
                let safety = 0;
                const MAX = 20000;
                while (cursor <= hardStopT && safety < MAX) {
                  safety++;
                  if (cursor >= windowStartT) {
                    if (tipo === "monthly" && ajusteT !== "nenhum") {
                      const occ = ajustarParaDiaUtil(cursor, ajusteT, (tarefa as any).coordenacao_id);
                      if (occ >= windowStartT && occ <= hardStopT) ocorrenciasT.push(occ);
                    } else ocorrenciasT.push(new Date(cursor));
                  }
                  if (tipo === "daily") cursor = addDays(cursor, intervalo);
                  else if (tipo === "weekdays") cursor = addBusinessDays(cursor, intervalo); else if (tipo === "weekly") cursor = addDays(cursor, 7 * intervalo);
                  else if (tipo === "monthly") cursor = addMonths(cursor, intervalo);
                  else if (tipo === "yearly") cursor = addYears(cursor, intervalo);
                  else break;
                }
                if (ocorrenciasT.length === 0 && dataBase >= windowStartT && dataBase <= hardStopT) {
                  ocorrenciasT.push(dataBase);
                }
              }

              for (const occ of ocorrenciasT) {
                const occIso = occ.toISOString();
                const occId = isRecorrenteT ? `${tarefa.id}::${occIso.slice(0, 10)}` : tarefa.id;
                if (seenIds.has(occId)) continue;
                seenIds.add(occId);
                const diasRestantes = differenceInDays(startOfDay(occ), today);
                const isAtrasado = diasRestantes < 0 && tarefa.status === "pendente";

                resultItems.push({
                  id: occId,
                  titulo: tarefa.titulo,
                  descricao: tarefa.descricao,
                  observacoes: tarefa.observacoes,
                  tipo: tipoTarefa,
                  origem: "tarefa",
                  origem_registro: (tarefa as any).origem ?? null,
                  data_inicio: `${format(occ, "yyyy-MM-dd")}T00:00:00`,
                  data_fim: null,
                  dia_inteiro: true,
                  local: null,
                  recorrente: !!(tarefa as any).recorrente || isRecorrenteT,
                  recorrencia_tipo: (tarefa as any).recorrencia_tipo ?? null,
                  recorrencia_pai_id: isRecorrenteT ? tarefa.id : null,
                  tarefa_pai_id: isRecorrenteT ? tarefa.id : null,
                  status: statusUnificado,
                  prioridade: tarefa.prioridade,
                  concluido_em: tarefa.status === "cumprido" ? tarefa.updated_at : null,
                  created_at: tarefa.created_at,
                  updated_at: tarefa.updated_at,
                  processo_id: tarefa.processo_id,
                  coordenacao_id: tarefa.coordenacao_id,
                  processo: tarefa.processo
                    ? {
                        id: tarefa.processo.id,
                        numero: tarefa.processo.numero,
                        assunto: tarefa.processo.assunto,
                        cliente_id: (tarefa.processo as { cliente_id?: string }).cliente_id,
                      }
                    : null,
                  responsavel_id: tarefa.responsavel_id,
                  responsaveis_ids: Array.from(
                    new Set([...(respMap[tarefa.id] || []), ...(tarefa.responsavel_id ? [tarefa.responsavel_id] : [])])
                  ),
                  responsavel: tarefa.responsavel,
                  participantes: (envMap[tarefa.id] || []).map((uid) => ({ usuario_id: uid })),
                  criado_por: tarefa.criado_por,
                  criador: tarefa.criado_por ? criadoresMap[tarefa.criado_por] || null : null,
                  dias_restantes: diasRestantes,
                  is_atrasado: isAtrasado,
                  tipo_tarefa: tarefa.tipo_tarefa,
                  eh_defesa: tarefa.eh_defesa === true,
                  data_vencimento: tarefa.data_vencimento,
                  data_fatal: tarefa.data_fatal,
                  data_base: (tarefa as any).data_base ?? null,
                  data_prevista: (tarefa as any).data_prevista ?? null,
                  data_cumprimento: (tarefa as any).data_cumprimento ?? null,
                  origem_importacao: (tarefa as any).origem ?? null,
                  anexos_count: (tarefa as any).documentos?.[0]?.count ?? 0,
                });
              }
            }
          }
        }
      }

        },
        async () => {
      // ========= PRAZOS FATAIS TST (processos com data_fatal) =========
      // Desligado: a agenda não gera itens sozinha a partir de processos.data_fatal.
      if (AGENDA_GERA_PRAZO_FATAL_TST) {
        let prazosTst: any[] | null = null;
        if (usandoRpc) {
          const leitura = await lerFonteAgendaPorTipo(modoBusca, "prazos_tst", filtrosRpc, from, halfPage);
          prazosTst = leitura.linhas;
          fonteCheia ||= leitura.temMais;
        } else {
        prazosTst = await (async () => {
        let queryPrazos = supabase

          .from("processos")
          .select("id, numero, polo_ativo, polo_passivo, data_fatal, coordenacao_id, criado_por_tst, responsavel_tst_id, responsavel_tst, equipe_tst, decisao_tst, status, prazo_fatal_conferido")
          .not("data_fatal", "is", null);
        if (filters.processoIds?.length) queryPrazos = queryPrazos.in("id", filters.processoIds);

        if (!filters.fetchAll) {
          const responsaveisTst = filters.responsavelIds?.length ? filters.responsavelIds : [user.id];
          queryPrazos = queryPrazos.in("responsavel_tst_id", responsaveisTst);
        }

        if (filters.dataInicio) {
          const di = filters.dataInicio;
          const diStr = `${di.getFullYear()}-${String(di.getMonth() + 1).padStart(2, "0")}-${String(di.getDate()).padStart(2, "0")}`;
          queryPrazos = queryPrazos.gte("data_fatal", diStr);
        }

        if (filters.dataFim) {
          const df = filters.dataFim;
          const dfStr = `${df.getFullYear()}-${String(df.getMonth() + 1).padStart(2, "0")}-${String(df.getDate()).padStart(2, "0")}`;
          queryPrazos = queryPrazos.lte("data_fatal", dfStr);
        }

        if (filters.coordenacaoId) {
          queryPrazos = queryPrazos.eq("coordenacao_id", filters.coordenacaoId);
        }

        queryPrazos = queryPrazos.order("data_fatal", { ascending: true }).range(from, to);

        const { data: prazosTst, error: prazosError } = await queryPrazos;
        if (prazosError) throw prazosError;
        if ((prazosTst?.length ?? 0) >= halfPage) fonteCheia = true;
        return prazosTst;
        })();
        }

        if (prazosTst) {

          // Fetch responsável names
          const respIds = [...new Set(prazosTst.map((p: any) => p.responsavel_tst_id).filter(Boolean))] as string[];
          const criadorIds = [...new Set(prazosTst.map((p: any) => p.criado_por_tst).filter(Boolean))] as string[];
          const allUserIds = [...new Set([...respIds, ...criadorIds])];
          const usersMap: Record<string, { id: string; nome: string }> = {};
          if (usandoRpc) {
            // As linhas já trazem responsável e criador com nome.
            for (const p of prazosTst as any[]) {
              if (p.responsavel?.id) usersMap[p.responsavel.id] = p.responsavel;
              if (p.criador?.id) usersMap[p.criador.id] = p.criador;
            }
          } else if (allUserIds.length > 0) {
            const { data: users } = await supabase.from("profiles").select("id,nome").in("id", allUserIds);
            if (users) Object.assign(usersMap, Object.fromEntries(users.map((u: any) => [u.id, u])));
          }


          for (const prazo of prazosTst) {
            const prazoId = `prazo-tst-${prazo.id}`;
            if (seenIds.has(prazoId)) continue;
            seenIds.add(prazoId);

            const dataBase = parseISO(prazo.data_fatal!);
            const diasRestantes = differenceInDays(startOfDay(dataBase), today);
            const isAtrasado = diasRestantes < 0;
            const isConferido = !!(prazo as any).prazo_fatal_conferido;

            resultItems.push({
              id: prazoId,
              titulo: `[PRAZO FATAL] ${prazo.numero}`,
              descricao: prazo.decisao_tst || `Prazo fatal para processo ${prazo.numero}`,
              tipo: "prazo",
              origem: "evento" as const,
              data_inicio: `${prazo.data_fatal}T00:00:00`,
              data_fim: null,
              dia_inteiro: true,
              local: null,
              recorrente: false,
              recorrencia_tipo: null,
              status: isConferido ? "cumprido" : (isAtrasado ? "atrasado" : "pendente"),
              concluido_em: null,
              created_at: prazo.data_fatal! + "T00:00:00",
              updated_at: prazo.data_fatal! + "T00:00:00",
              processo_id: prazo.id,
              processo: { id: prazo.id, numero: prazo.numero },
              responsavel_id: prazo.responsavel_tst_id,
              responsavel: prazo.responsavel_tst_id ? usersMap[prazo.responsavel_tst_id] || null : null,
              criado_por: prazo.criado_por_tst,
              criador: prazo.criado_por_tst ? usersMap[prazo.criado_por_tst] || null : null,
              dias_restantes: diasRestantes,
              is_atrasado: isAtrasado,
            });
          }
        }
      }

        },
        async () => {
      // ========= ORDENAR RESULTADOS =========
      // ========= BUSCAR AUDIÊNCIAS DETECTADAS (manuais e DJEN) =========
      const incluirAudiencias =
        (!filters.tipos || filters.tipos.length === 0 || filters.tipos.includes("audiencia")) &&
        (!filters.origens || filters.origens.includes("evento") || filters.origens.includes("tarefa"));

      if (incluirAudiencias) {
        const AUD_SELECT =
          "id, titulo, tipo_audiencia, processo_id, processo_numero, data_audiencia, hora, hora_fim, status, observacoes, local_audiencia, forum, sala_forum, modalidade, criado_por, coordenacao_id, created_at, updated_at, documentos(count)";
        let audiencias: any[] | null = null;
        if (usandoRpc) {
          const leitura = await lerFonteAgendaPorTipo(modoBusca, "audiencias", filtrosRpc, from, halfPage);
          audiencias = leitura.linhas;
          fonteCheia ||= leitura.temMais;
        } else {
        audiencias = await (async () => {
        let audIdsVinculados: string[] = [];
        let queryAud = supabase

          .from("audiencias_detectadas")
          .select(AUD_SELECT)
          .not("data_audiencia", "is", null);
        if (filters.statusIn && filters.statusIn.length > 0) {
          queryAud = queryAud.in("status", filters.statusIn as any);
        } else if (filters.statusNotIn && filters.statusNotIn.length > 0) {
          queryAud = queryAud.or(`status.is.null,status.not.in.(${filters.statusNotIn.join(",")})`);
        }

        // Se há filtro de coordenação (admin escolheu uma coord específica), usa-o
        // como escopo — inclui audiências importadas via pauta Excel que não têm
        // o admin como criador/advogado.
        const coordScopeIdsAud = filters.coordenacaoIds?.length
          ? filters.coordenacaoIds
          : filters.coordenacaoId
            ? [filters.coordenacaoId]
            : null;

        if (coordScopeIdsAud) {
          queryAud = queryAud.in("coordenacao_id", coordScopeIdsAud);
        } else if (!filters.fetchAll) {
          const targetUserIds =
            filters.responsavelIds && filters.responsavelIds.length > 0 ? filters.responsavelIds : [user.id];

          const { data: audAdvs } = await supabase
            .from("audiencias_advogados")
            .select("audiencia_id")
            .in("advogado_id", targetUserIds);
          const { data: audEnv } = await supabase
            .from("audiencia_envolvidos")
            .select("audiencia_id")
            .in("usuario_id", targetUserIds);

          const audIds = [
            ...new Set([
              ...(audAdvs ?? []).map((a: any) => a.audiencia_id),
              ...(audEnv ?? []).map((a: any) => a.audiencia_id),
            ]),
          ];

          // Os IDs vinculados (advogado/envolvido) entram em lotes na 1ª página,
          // sem colocar listas longas no endereço da consulta. Criador/importador não conta.
          audIdsVinculados = audIds;
          queryAud = queryAud.eq("id", ID_VAZIO);
        }

        if (filters.processoNumeroDigits && filters.processoNumeroDigits.length === 20) {
          const d = filters.processoNumeroDigits;
          const fmt = `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16, 20)}`;
          const partes = [`processo_numero.eq.${fmt}`, `processo_numero.eq.${d}`];
          if (filters.processoIds?.length) partes.push(`processo_id.in.(${filters.processoIds.join(",")})`);
          queryAud = queryAud.or(partes.join(","));
        } else if (filters.processoIds?.length) {
          queryAud = queryAud.in("processo_id", filters.processoIds);
        }

        if (filters.dataInicio) {
          queryAud = queryAud.gte("data_audiencia", filters.dataInicio.toISOString());
        }
        if (filters.dataFim) {
          queryAud = queryAud.lte("data_audiencia", filters.dataFim.toISOString());
        }

        queryAud = queryAud.range(from, to);

        let { data: audiencias, error: audError } = await queryAud;
        if (audError) throw audError;

        // Audiências vinculadas à pessoa: todas, em lotes de IDs, só na 1ª página.
        if (page === 0 && audIdsVinculados.length > 0) {
          const vincAud = await inChunks((ids) => {
            let q = supabase.from("audiencias_detectadas").select(AUD_SELECT).not("data_audiencia", "is", null).in("id", ids);
            if (filters.statusIn?.length) q = q.in("status", filters.statusIn as any);
            else if (filters.statusNotIn?.length) q = q.or(`status.is.null,status.not.in.(${filters.statusNotIn.join(",")})`);
            if (filters.processoIds?.length) q = q.in("processo_id", filters.processoIds);
            if (filters.dataInicio) q = q.gte("data_audiencia", filters.dataInicio.toISOString());
            if (filters.dataFim) q = q.lte("data_audiencia", filters.dataFim.toISOString());
            return q;
          }, audIdsVinculados);
          if (vincAud.length) {
            const ids = new Set((audiencias || []).map((a: any) => a.id));
            audiencias = [...(audiencias || []), ...vincAud.filter((a: any) => !ids.has(a.id))] as any;
          }
        }
        if ((audiencias?.length ?? 0) >= halfPage) fonteCheia = true;
        return audiencias;
        })();
        }

        if (audiencias) {

          for (const aud of audiencias as any[]) {
            const audKey = `audiencia-det-${aud.id}`;
            if (seenIds.has(audKey)) continue;
            seenIds.add(audKey);

            const dataISO: string = aud.data_audiencia;
            const dataInicioAud = dataInicioAudiencia(dataISO, aud) ?? dataISO;
            const dataBase = parseISO(dataISO);
            const diasRestantes = differenceInDays(startOfDay(dataBase), today);
            const statusUnificado =
              aud.status === "cumprido" || aud.status === "concluido"
                ? "concluido"
                : aud.status || "pendente";
            const isAtrasado = diasRestantes < 0 && statusUnificado === "pendente";

            resultItems.push({
              id: audKey,
              titulo: aud.titulo || aud.tipo_audiencia || `Audiência ${aud.processo_numero ?? ""}`.trim(),
              descricao: aud.observacoes ?? null,
              tipo: "audiencia",
              origem: "evento",
              data_inicio: dataInicioAud,
              data_fim: null,
              dia_inteiro: !aud.hora,
              hora_prevista: aud.hora ?? null,
              local: aud.local_audiencia || aud.forum || null,
              recorrente: false,
              recorrencia_tipo: null,
              status: statusUnificado,
              concluido_em: null,
              created_at: aud.created_at,
              updated_at: aud.updated_at,
              processo_id: aud.processo_id ?? null,
              processo: aud.processo_numero
                ? { id: aud.processo_id ?? null, numero: aud.processo_numero }
                : null,
              criado_por: aud.criado_por,
              anexos_count: (aud as any).documentos?.[0]?.count ?? 0,
              coordenacao_id: aud.coordenacao_id ?? null,
              dias_restantes: diasRestantes,
              is_atrasado: isAtrasado,
            });
          }
        }
      }

        },
        async () => {
      // Dedup final (por chave de negócio DJEN) antes de ordenar
      // ========= EXPANDIR PARCELAS (parcelas_evento) =========
      const incluirParcelas =
        !filters.tipos || filters.tipos.length === 0 ||
        filters.tipos.includes("parcelamento") || filters.tipos.includes("prazo_parcela");

      if (incluirParcelas) {
        // Buscar parcelas direto pela data de vencimento (o evento-pai pode
        // estar em outro mês — ex.: parcelamento criado em junho com parcelas
        // que se estendem por julho/agosto).
        let parcelas: any[] | null = null;
        if (usandoRpc) {
          const leitura = await lerFonteAgendaPorTipo(modoBusca, "parcelas", filtrosRpc, from, halfPage);
          parcelas = leitura.linhas;
          fonteCheia ||= leitura.temMais;
        } else {
        parcelas = await (async () => {
        let queryParcelas = supabase

          .from("parcelas_evento")
          .select("id, evento_id, numero, data_vencimento, valor, status, observacoes, created_at, updated_at")
          .order("data_vencimento", { ascending: true });

        if (filters.dataInicio) {
          const di = filters.dataInicio;
          const diStr = `${di.getFullYear()}-${String(di.getMonth() + 1).padStart(2, "0")}-${String(di.getDate()).padStart(2, "0")}`;
          queryParcelas = queryParcelas.gte("data_vencimento", diStr);
        }
        if (filters.dataFim) {
          const df = filters.dataFim;
          const dfStr = `${df.getFullYear()}-${String(df.getMonth() + 1).padStart(2, "0")}-${String(df.getDate()).padStart(2, "0")}`;
          queryParcelas = queryParcelas.lte("data_vencimento", dfStr);
        }

        if (!filters.fetchAll && (coordScopeIds.length === 0 || !!filters.responsavelIds?.length)) {
          const targetUserIds = filters.responsavelIds?.length ? filters.responsavelIds : [user.id];
          const eventosVinculados = await buscarIdsEventosPessoais(targetUserIds);
          queryParcelas = queryParcelas.in("evento_id", eventosVinculados.length > 0 ? eventosVinculados : [ID_VAZIO]);
        }

        const { data: parcelas, error: parcelasError } = await queryParcelas;
        if (parcelasError) throw parcelasError;
        return parcelas;
        })();
        }

        if (parcelas && parcelas.length > 0) {

          // Carrega eventos-pai que ainda não estão em resultItems
          const parentMap = new Map(
            resultItems
              .filter((it) => it.tipo === "parcelamento")
              .map((it) => [it.id, it])
          );
          if (usandoRpc) {
            // O banco já devolve o parcelamento-pai junto com cada parcela.
            for (const p of parcelas as any[]) {
              const pe = p.parent;
              if (!pe || parentMap.has(pe.id)) continue;
              parentMap.set(pe.id, {
                id: pe.id,
                titulo: pe.titulo,
                descricao: pe.descricao,
                tipo: "parcelamento",
                origem: "evento",
                local: pe.local,
                processo_id: pe.processo_id,
                coordenacao_id: pe.coordenacao_id ?? null,
                processo: pe.processo ?? null,
                criado_por: pe.criado_por,
                status: pe.status ?? null,
              } as any);
            }
          }
          const missingParentIds = usandoRpc
            ? []
            : [...new Set((parcelas as any[]).map((p) => p.evento_id))].filter((id) => !parentMap.has(id));

          if (missingParentIds.length > 0) {
            let queryParents = supabase
              .from("eventos_agenda")
              .select("id, titulo, descricao, local, processo_id, criado_por, coordenacao_id, status, processo:processos!eventos_agenda_processo_id_fkey(id,numero,coordenacao_id)")
              .in("id", missingParentIds);
            const { data: parentsRaw } = await queryParents;
            let parents = (parentsRaw ?? []) as any[];
            const parentProcessCoordIds = new Map<string, string[]>();
            const parentParticipantIds = new Map<string, string[]>();
            if (coordScopeIds.length > 0) {
              const [{ data: parentLinks }, { data: parentParticipants }, { data: parentResponsaveis }, { data: parentEnvolvidos }] = await Promise.all([
                (supabase as any)
                .from("evento_processos")
                .select("evento_id, processo:processos(coordenacao_id)")
                  .in("evento_id", missingParentIds),
                supabase
                  .from("participantes_evento")
                  .select("evento_id, usuario_id")
                  .in("evento_id", missingParentIds),
                (supabase as any)
                  .from("evento_responsaveis")
                  .select("evento_id, usuario_id")
                  .in("evento_id", missingParentIds),
                (supabase as any)
                  .from("evento_envolvidos")
                  .select("evento_id, usuario_id")
                  .in("evento_id", missingParentIds),
              ]);
              (parentLinks || []).forEach((row: any) => {
                const coordId = row?.processo?.coordenacao_id;
                if (!row?.evento_id || !coordId) return;
                const current = parentProcessCoordIds.get(row.evento_id) || [];
                current.push(coordId);
                parentProcessCoordIds.set(row.evento_id, current);
              });
              [...(parentParticipants || []), ...(parentResponsaveis || []), ...(parentEnvolvidos || [])].forEach((row: any) => {
                if (!row?.evento_id || !row?.usuario_id) return;
                const current = parentParticipantIds.get(row.evento_id) || [];
                current.push(row.usuario_id);
                parentParticipantIds.set(row.evento_id, current);
              });
            }
            // Filtro de escopo: se houver coordenação selecionada, prioriza pais dessa
            // coordenação (direto ou via processo). Caso contrário, restringe por
            // vínculos de pessoas quando não é fetchAll.
            if (coordScopeIds.length > 0) {
              parents = parents.filter((pe: any) => {
                const linkedCoords = parentProcessCoordIds.get(pe.id) || [];
                return (
                  coordScopeIds.includes(pe.coordenacao_id) ||
                  (pe.processo && coordScopeIds.includes(pe.processo.coordenacao_id)) ||
                  linkedCoords.some((coordId) => coordScopeIds.includes(coordId)) ||
                  (!filters.strictCoordenacaoIsolation &&
                    !!filters.responsavelIds?.length &&
                    (parentParticipantIds.get(pe.id) || []).some((uid) => filters.responsavelIds!.includes(uid)))
                );
              });
            }
            for (const pe of parents) {
              parentMap.set(pe.id, {
                id: pe.id,
                titulo: pe.titulo,
                descricao: pe.descricao,
                tipo: "parcelamento",
                origem: "evento",
                local: pe.local,
                processo_id: pe.processo_id,
                coordenacao_id: pe.coordenacao_id ?? pe.processo?.coordenacao_id ?? null,
                processo: pe.processo ?? null,
                criado_por: pe.criado_por,
                status: pe.status ?? null,
              } as any);
            }
          }

          for (const p of (parcelas ?? []) as any[]) {
            const parent = parentMap.get(p.evento_id);
            if (!parent) continue;
            const pid = `parcela-${p.id}`;
            if (seenIds.has(pid)) continue;
            seenIds.add(pid);

            const dataBase = parseISO(p.data_vencimento);
            const diasRestantes = differenceInDays(startOfDay(dataBase), today);
            const parentStatus = (parent as any).status as string | null | undefined;
            const parentEncerrado =
              parentStatus === "cancelado" ||
              parentStatus === "concluido" ||
              parentStatus === "tratado";
            let statusUnificado = p.status === "pago" ? "concluido" : p.status || "pendente";
            if (parentEncerrado) statusUnificado = parentStatus!;
            const isAtrasado = diasRestantes < 0 && statusUnificado === "pendente";

            resultItems.push({
              id: pid,
              titulo: `Parcela ${p.numero ?? ""} - ${parent.titulo}`.trim(),
              descricao: p.observacoes ?? parent.descricao ?? null,
              tipo: "prazo_parcela",
              origem: "evento",
              data_inicio: `${p.data_vencimento}T00:00:00`,
              data_fim: null,
              dia_inteiro: true,
              local: parent.local ?? null,
              recorrente: false,
              recorrencia_tipo: null,
              status: statusUnificado,
              concluido_em: p.status === "pago" ? p.updated_at : null,
              created_at: p.created_at,
              updated_at: p.updated_at,
              processo_id: parent.processo_id ?? null,
              coordenacao_id: parent.coordenacao_id ?? parent.processo?.coordenacao_id ?? null,
              processo: parent.processo ?? null,
              grupo_parcelas: parent.id,
              numero_parcela: p.numero ?? null,
              valor_parcela: p.valor ?? null,
              criado_por: parent.criado_por,
              dias_restantes: diasRestantes,
              is_atrasado: isAtrasado,
            });
          }
        }
      }


        },
      ], 1);

      // ===== Baixa INDIVIDUAL de ocorrências recorrentes =====
      // Itens recorrentes são um único registro no banco. A situação gravada em
      // `ocorrencias_recorrentes_status` vale só para aquela data, sobrepondo a
      // situação da série (que continua no registro-pai).
      const idsRecorrentes = Array.from(
        new Set(
          resultItems
            .filter((i: any) => !!i.recorrencia_pai_id)
            .map((i: any) => String(i.recorrencia_pai_id)),
        ),
      );
      if (idsRecorrentes.length > 0) {
        const { data: baixas } = await supabase
          .from("ocorrencias_recorrentes_status")
          .select("origem, item_id, data_ocorrencia, status, concluido_em")
          .in("item_id", idsRecorrentes);
        if (baixas && baixas.length > 0) {
          const mapa = new Map<string, any>();
          for (const b of baixas as any[]) {
            mapa.set(`${b.origem}:${b.item_id}:${String(b.data_ocorrencia).slice(0, 10)}`, b);
          }
          for (const item of resultItems as any[]) {
            if (!item.recorrencia_pai_id) continue;
            const dia = String(item.id).split("::")[1]?.slice(0, 10)
              ?? String(item.data_inicio ?? "").slice(0, 10);
            const b = mapa.get(`${item.origem}:${item.recorrencia_pai_id}:${dia}`);
            if (!b) continue;
            item.status = b.status;
            item.concluido_em = b.concluido_em ?? null;
            item.baixa_individual = true;
            // O atraso era calculado antes de aplicarmos a baixa individual.
            // Recalcular aqui evita uma ocorrência concluída aparecer simultaneamente
            // como concluída na ficha e atrasada/pendente na lista e nos totalizadores.
            item.is_atrasado = !isItemTratado({ status: b.status, concluido_em: b.concluido_em })
              && Number(item.dias_restantes) < 0;
          }
        }
      }

      const dedupedItems: ItemAgendaUnificado[] = [];
      const seenKeys = new Set<string>();
      for (const item of resultItems) {
        // "Cancelar e ocultar da agenda": o registro permanece no banco (histórico),
        // mas não aparece mais na agenda/calendário/listas.
        if (String(item.status ?? "").toLowerCase() === "cancelado_oculto") continue;
        const key = getAgendaDedupKey(item);
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        dedupedItems.push(item);
      }


      const now = new Date();
      const futureItems = dedupedItems
        .filter((e) => new Date(e.data_inicio) >= now)
        .sort((a, b) => new Date(a.data_inicio).getTime() - new Date(b.data_inicio).getTime());
      const pastItems = dedupedItems
        .filter((e) => new Date(e.data_inicio) < now)
        .sort((a, b) => new Date(b.data_inicio).getTime() - new Date(a.data_inicio).getTime());

      const resultado = [...futureItems, ...pastItems];
      (resultado as any).__temMais = fonteCheia;
      return resultado;
}

/**
 * useAgendaUnificadaPaginated - usa useInfiniteQuery para carregar páginas de 1000 registros sob demanda.
 */
export function agendaQueryKey(filters: AgendaUnificadaFilters, userId: string | undefined) {
  return [AGENDA_INFINITE_QUERY_KEY, filters, userId] as const;
}

export function agendaInfiniteOptions(filters: AgendaUnificadaFilters, userId: string | undefined) {
  return {
    queryKey: agendaQueryKey(filters, userId),
    initialPageParam: 0,
    getNextPageParam: (lastPage: ItemAgendaUnificado[], allPages: ItemAgendaUnificado[][]) =>
      Array.isArray(lastPage) ? proximaPaginaAgenda(lastPage, allPages.length) : undefined,
    queryFn: async ({ pageParam }: { pageParam: unknown }) => fetchAgendaPage(filters, pageParam as number, userId),
    staleTime: 5 * 60_000,
  };
}

export function useAgendaUnificadaPaginated(filters: AgendaUnificadaFilters = {}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const persistir = !!filters.persistir && !!user?.id;
  const chavePersistida = persistir ? JSON.stringify(agendaQueryKey(filters, user?.id)) : "";
  // Antes de buscar, tenta abrir com a última carga guardada; a busca começa logo
  // depois e substitui tudo de uma vez quando terminar.
  const [hidratada, setHidratada] = useState<string>("");
  useEffect(() => {
    if (!persistir) return;
    let ativo = true;
    const key = agendaQueryKey(filters, user?.id);
    if (queryClient.getQueryData(key)) { setHidratada(chavePersistida); return; }
    lerCacheAgenda(chavePersistida).then((reg) => {
      if (!ativo) return;
      const d = desserializarAgenda(reg);
      if (d && !queryClient.getQueryData(key)) {
        queryClient.setQueryData(key, { pages: d.pages, pageParams: d.pageParams }, { updatedAt: d.salvoEm });
        queryClient.invalidateQueries({ queryKey: key, exact: true, refetchType: "none" });
      }
      setHidratada(chavePersistida);
    });
    return () => { ativo = false; };
  }, [chavePersistida]);

  const query = useInfiniteQuery<ItemAgendaUnificado[], Error>({
    // Important: new key avoids React Query cache shape mismatch (array vs InfiniteData)
    // that can crash hasNextPage/getNextPageParam.
    queryKey: [AGENDA_INFINITE_QUERY_KEY, filters, user?.id],
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    placeholderData: keepPreviousData,
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage || !Array.isArray(lastPage)) {
        return undefined;
      }
      return proximaPaginaAgenda(lastPage, allPages.length);
    },
    queryFn: async ({ pageParam }) => fetchAgendaPage(filters, pageParam as number, user?.id),
    enabled: !!user && filters.enabled !== false && (!persistir || hidratada === chavePersistida),
  });

  // Guarda a carga completa (todas as páginas) para a próxima visita.
  const completa = persistir && query.isSuccess && !query.isPlaceholderData && !query.isFetching && !query.hasNextPage;
  useEffect(() => {
    if (!completa || !query.data) return;
    salvarCacheAgenda(chavePersistida, serializarAgenda(query.data.pages as any, query.data.pageParams));
  }, [completa, query.dataUpdatedAt, chavePersistida]);

  return query;
}

/**
 * useAgendaUnificada - wrapper legado que retorna a primeira página (compatibilidade).
 * Para paginação completa, use useAgendaUnificadaPaginated diretamente.
 */
export function useAgendaUnificada(filters: AgendaUnificadaFilters = {}) {
  const infiniteQuery = useAgendaUnificadaPaginated(filters);

  // Reutiliza a lista entre renderizações; só recalcula quando as páginas mudam.
  // A identidade é origem + id completo, preservando cada ocorrência recorrente.
  const data = useMemo(() => {
    const rawData = infiniteQuery.data?.pages?.flat() ?? [];
    const seen = new Set<string>();
    return rawData.filter((item) => {
      const key = getAgendaDedupKey(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [infiniteQuery.data]);

  return {
    data,
    isLoading: infiniteQuery.isLoading,
    isSuccess: infiniteQuery.isSuccess,
    isFetching: infiniteQuery.isFetching,
    isPlaceholderData: infiniteQuery.isPlaceholderData,
    isError: infiniteQuery.isError,
    error: infiniteQuery.error,
    // Infinite query specific methods
    fetchNextPage: infiniteQuery.fetchNextPage,
    hasNextPage: infiniteQuery.hasNextPage,
    isFetchingNextPage: infiniteQuery.isFetchingNextPage,
    refetch: infiniteQuery.refetch,
  };
}

export function useUpdateItemAgenda() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      origem,
      status,
      concluido_em,
    }: {
      id: string;
      origem: "evento" | "tarefa";
      status?: string;
      concluido_em?: string | null;
    }) => {
      if (origem === "tarefa") {
        const tarefaStatus = (status === "concluido" ? "cumprido" : status) as "atrasado" | "cumprido" | "pendente";
        const tarefaId = String(id).split("::")[0];
        if (status !== undefined) {
          const { data: auth } = await supabase.auth.getUser();
          if (auth?.user) {
            const { data: pode } = await (supabase.rpc as any)("pode_alterar_situacao_item", { _user: auth.user.id, _tarefa: tarefaId, _status: tarefaStatus });
            if (pode === false) throw new Error("Somente o responsável pode alterar a situação deste item.");
          }
        }
        const { error } = await supabase.from("tarefas").update({ status: tarefaStatus, updated_at: new Date().toISOString() }).eq("id", tarefaId);
        if (error) throw error;
        await registrarAuditoriaTarefa({
          acao: "atualizar",
          sucesso: true,
          dadosEntrada: { id: tarefaId, status: tarefaStatus },
          origem: "useAgendaUnificada.useUpdateItemAgenda",
          tarefaId,
          tipoItem: "tarefa",
        });
        // Workflow: concluiu a etapa -> materializa a próxima imediatamente
        const avancou = await sincronizarWorkflowPorItem(tarefaId, tarefaStatus);
        return { avancou };
      } else {
        // Eventos recorrentes chegam com id composto "uuid::AAAA-MM-DD".
        // Nesse caso a baixa é da ocorrência (ocorrencias_recorrentes_status),
        // não do evento-pai — gravar o id composto em eventos_agenda falhava
        // silenciosamente e a tela não atualizava.
        const { rawId, dataOcorrencia } = parseOcorrenciaId(String(id));
        if (dataOcorrencia) {
          const concluindo = status === "concluido" || status === "cumprido";
          if (concluindo) {
            const { data: auth } = await supabase.auth.getUser();
            await salvarBaixaOcorrencia({
              origem: "evento",
              itemId: rawId,
              dataOcorrencia,
              status: status ?? "concluido",
              observacao: null,
              userId: auth?.user?.id ?? null,
            });
          } else {
            await removerBaixaOcorrencia({
              origem: "evento",
              itemId: rawId,
              dataOcorrencia,
            });
          }
        } else {
          const { error } = await supabase.from("eventos_agenda").update({ status, concluido_em, updated_at: new Date().toISOString() }).eq("id", rawId);
          if (error) throw error;
        }
        await registrarAuditoriaTarefa({
          acao: "atualizar",
          sucesso: true,
          dadosEntrada: { id, status, concluido_em },
          origem: "useAgendaUnificada.useUpdateItemAgenda",
          itemId: rawId,
          tipoItem: "evento",
        });
        const avancou = await sincronizarWorkflowPorItem(rawId, status);
        return { avancou };
      }
    },
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["agenda-unificada"] }),
        queryClient.invalidateQueries({ queryKey: [AGENDA_INFINITE_QUERY_KEY] }),
        queryClient.invalidateQueries({ queryKey: ["workflow-execucoes"] }),
        queryClient.invalidateQueries({ queryKey: ["workflow-execucao-etapas"] }),
      ]);
      toast.success("Item atualizado com sucesso!");
      if (result?.avancou) toast.success("Próxima etapa do workflow criada!");
    },
    onError: (error) => {
      console.error("Erro ao atualizar item:", error);
      const msg = String((error as any)?.message || "");
      toast.error(mensagemBloqueioSituacao({ message: msg }) ?? "Erro ao atualizar item", { duration: 10000 });
    },
  });
}

export function useDeleteItemAgenda() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, origem }: { id: string; origem: "evento" | "tarefa" }) => {
      if (origem === "tarefa") {
        const { error } = await supabase.from("tarefas").delete().eq("id", id);
        if (error) throw error;
        await registrarAuditoriaTarefa({
          acao: "deletar",
          sucesso: true,
          dadosEntrada: { id },
          origem: "useAgendaUnificada.useDeleteItemAgenda",
          tarefaId: id,
          tipoItem: "tarefa",
        });
      } else {
        const { error } = await supabase.from("eventos_agenda").delete().eq("id", id);
        if (error) throw error;
        await registrarAuditoriaTarefa({
          acao: "deletar",
          sucesso: true,
          dadosEntrada: { id },
          origem: "useAgendaUnificada.useDeleteItemAgenda",
          itemId: id,
          tipoItem: "evento",
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agenda-unificada"] });
      queryClient.invalidateQueries({ queryKey: [AGENDA_INFINITE_QUERY_KEY] });
      toast.success("Item excluído com sucesso!");
    },
    onError: (error) => {
      console.error("Erro ao excluir item:", error);
      toast.error("Erro ao excluir item");
    },
  });
}
