import { SituacaoBadge } from "@/components/situacao/SituacaoBadge";
import { useSessionState } from "@/hooks/useSessionState";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ItemAgendaUnificado } from "@/hooks/useAgendaUnificada";
import { isItemRiscado, isItemTratado, isItemConcluidoComSucesso } from "@/components/shared/TratadoCheck";
import { AtividadeBadge } from "@/components/comum/AtividadeBadge";
import { WorkflowBadge } from "@/components/comum/WorkflowBadge";
import { WorkflowEtapasDoItem } from "@/components/workflows/WorkflowEtapasDoItem";
import { ComentarioBadge } from "@/components/comum/ComentarioBadge";
import { AnexoBadge } from "@/components/comum/AnexoBadge";
import { AcompanhamentoEspecialBadge } from "@/components/comum/AcompanhamentoEspecialBadge";
import { itemEmAcompanhamentoEspecial } from "@/lib/acompanhamentoEspecialItem";
import { useItensDeWorkflow } from "@/hooks/useItensDeWorkflow";
import { useItensComAtividades, getItemRawId } from "@/hooks/useItensComAtividades";
import { useItensComComentarios, temComentarioItem, autoriaComentarioItem } from "@/hooks/useItensComComentarios";
import { CobrancaBadge } from "@/components/comum/CobrancaBadge";
import { PublicacaoBadge } from "@/components/comum/PublicacaoBadge";
import { formatDataPublicacao } from "@/hooks/useItensDePublicacao";
import {
  useCobrancasItens,
  infoCobrancaItem,
  tituloCobranca,
  getEscopoCobrancaPreferido,
} from "@/hooks/useCobrancasItens";

import { Users, Search, CheckCircle2, Clock, XCircle, ListTodo, ChevronLeft, ChevronRight } from "lucide-react";
import { format, differenceInCalendarDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { corKeyItem } from "@/lib/tipoItemAgenda";
import {
  classificarStatus,
  isItemResolvido,
  getRefDate,
  isItemCancelado,
  itemCorrespondeFiltro,
  STATUS_PARA_FILTRO,
  type StatusFiltro,
} from "@/lib/statusItemEquipe";

interface EquipeItensAgendaProps {
  itens: ItemAgendaUnificado[];
  onItemClick: (item: ItemAgendaUnificado) => void;
  /** Estado dos filtros controlado pelo pai, para não perder a seleção ao abrir/salvar um item */
  selectedMembro?: string | null;
  onSelectedMembroChange?: (id: string | null) => void;
  search?: string;
  onSearchChange?: (v: string) => void;
  pagina?: number;
  onPaginaChange?: (p: number) => void;
  /** Filtro por situação (todos|pendentes|atrasadas|cumpridas|cancelados), controlado pelo pai */
  statusFilter?: StatusFiltro;
  onStatusFilterChange?: (v: StatusFiltro) => void;
  /** IDs de processo em Acompanhamento Especial: mostra a bolinha vermelha "A". */
  processosAcompanhados?: ReadonlySet<string>;
}

export type { StatusFiltro } from "@/lib/statusItemEquipe";

const FILTROS_STATUS: { valor: StatusFiltro; rotulo: string; singular: string; classe: string }[] = [
  { valor: "todos", rotulo: "Todos", singular: "", classe: "" },
  { valor: "pendentes", rotulo: "Pendentes", singular: "pendente", classe: "text-amber-600" },
  { valor: "atrasadas", rotulo: "Atrasadas", singular: "atrasado", classe: "text-destructive" },
  { valor: "cumpridas", rotulo: "Cumpridas", singular: "cumprido", classe: "text-emerald-600" },
  { valor: "cancelados", rotulo: "Cancelados", singular: "cancelado", classe: "text-muted-foreground" },
];

const CAMPO_POR_FILTRO: Record<Exclude<StatusFiltro, "todos">, keyof MembroStats> = {
  pendentes: "pendentes",
  atrasadas: "atrasadas",
  cumpridas: "cumpridas",
  cancelados: "canceladas",
};

interface MembroStats {
  id: string;
  nome: string;
  total: number;
  pendentes: number;
  atrasadas: number;
  cumpridas: number;
  canceladas: number;
  itens: ItemAgendaUnificado[];
}

interface PessoaItem {
  id: string;
  nome: string;
}

interface PessoasPorPapel {
  responsaveis: PessoaItem[];
  envolvidos: PessoaItem[];
}

const TIPO_BAR_CLASSES: Record<string, string> = {
  evento: "bg-green-500",
  tarefa: "bg-blue-500",
  tarefa_delegada: "bg-blue-600",
  prazo: "bg-red-500",
  audiencia: "bg-yellow-500",
  prazo_parcela: "bg-red-400",
  parcelamento: "bg-emerald-500",
  ata: "bg-violet-500",
};

function getBaseId(id: string) {
  return id.split("::")[0];
}

function getPessoaLookupKey(item: ItemAgendaUnificado) {
  if (item.id.startsWith("audiencia-det-")) return `audiencia:${item.id.replace("audiencia-det-", "")}`;
  if (item.origem === "tarefa") return `tarefa:${getBaseId(item.id)}`;
  if (item.grupo_parcelas) return `evento:${item.grupo_parcelas}`;
  if (item.origem === "evento" && !item.id.startsWith("parcela-") && !item.id.startsWith("prazo-tst-")) {
    return `evento:${getBaseId(item.id)}`;
  }
  return null;
}

const LOTE_IDS = 100;
const LOTES_SIMULTANEOS = 4;

/** Lê por lista de IDs em lotes: uma lista longa estoura o limite do endereço e a leitura inteira falha. */
async function buscarEmLotes(tabela: string, colunas: string, coluna: string, ids: string[]) {
  const data: any[] = [];
  const lotes: string[][] = [];
  for (let i = 0; i < ids.length; i += LOTE_IDS) lotes.push(ids.slice(i, i + LOTE_IDS));
  for (let i = 0; i < lotes.length; i += LOTES_SIMULTANEOS) {
    const respostas = await Promise.all(
      lotes.slice(i, i + LOTES_SIMULTANEOS).map((lote) => (supabase as any).from(tabela).select(colunas).in(coluna, lote).limit(10000))
    );
    for (const r of respostas) {
      if (r.error) return { data: [] as any[], error: r.error };
      data.push(...(r.data || []));
    }
  }
  return { data, error: null as any };
}

function addPessoa(map: Map<string, string>, pessoa?: PessoaItem | null) {
  if (!pessoa?.id) return;
  const nome = pessoa.nome && pessoa.nome !== "Sem nome" ? pessoa.nome : "";
  if (nome || !map.get(pessoa.id)) map.set(pessoa.id, nome);
}

function getPessoasPorPapel(item: ItemAgendaUnificado, extra?: PessoasPorPapel, nomes?: Map<string, string>): PessoasPorPapel {
  const responsaveis = new Map<string, string>();
  const envolvidos = new Map<string, string>();

  addPessoa(responsaveis, item.responsavel);
  (extra?.responsaveis || []).forEach((p) => addPessoa(responsaveis, p));
  (item.participantes || []).forEach((p) => addPessoa(envolvidos, { id: p.usuario_id, nome: p.usuario?.nome || "Sem nome" }));
  (extra?.envolvidos || []).forEach((p) => addPessoa(envolvidos, p));

  const nomeDe = (id: string, nome: string) => nome || nomes?.get(id) || "Sem nome";
  return {
    responsaveis: Array.from(responsaveis, ([id, nome]) => ({ id, nome: nomeDe(id, nome) })),
    envolvidos: Array.from(envolvidos, ([id, nome]) => ({ id, nome: nomeDe(id, nome) })).filter((p) => !responsaveis.has(p.id)),
  };
}

function getPessoas(item: ItemAgendaUnificado, extra?: PessoasPorPapel, nomes?: Map<string, string>): PessoaItem[] {
  const pessoas = getPessoasPorPapel(item, extra, nomes);
  return [...pessoas.responsaveis, ...pessoas.envolvidos];
}

const getInitials = (name: string) =>
  name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

const ITENS_POR_PAGINA = 50;

/** Contagem clicável no cartão do membro: escolhe a pessoa e filtra por aquela situação. */
function ContagemMembro({
  sufixo,
  titulo,
  total,
  cor,
  ativa,
  onClick,
}: {
  sufixo: string;
  titulo: string;
  total: number;
  cor: string;
  ativa: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={`${titulo}: clique para ver somente estes itens`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "rounded px-1 py-0.5 font-semibold tabular-nums transition-colors hover:bg-muted",
        cor,
        ativa && "bg-muted ring-1 ring-current"
      )}
    >
      {total}
      {sufixo}
    </button>
  );
}

export function EquipeItensAgenda({
  itens,
  onItemClick,
  selectedMembro: selectedMembroProp,
  onSelectedMembroChange,
  search: searchProp,
  onSearchChange,
  pagina: paginaProp,
  onPaginaChange,
  statusFilter: statusFilterProp,
  onStatusFilterChange,
  processosAcompanhados,
}: EquipeItensAgendaProps) {
  const [selectedMembroLocal, setSelectedMembroLocal] = useSessionState<string | null>("equipe-membro", null);
  const [searchLocal, setSearchLocal] = useSessionState("equipe-busca", "");
  const [statusFilterLocal, setStatusFilterLocal] = useSessionState<StatusFiltro>("equipe-status", "todos");
  const [paginaLocal, setPaginaLocal] = useState(1);

  const selectedMembro = selectedMembroProp !== undefined ? selectedMembroProp : selectedMembroLocal;
  const setSelectedMembro = onSelectedMembroChange ?? setSelectedMembroLocal;
  const search = searchProp !== undefined ? searchProp : searchLocal;
  const setSearch = onSearchChange ?? setSearchLocal;
  const statusFilter = statusFilterProp !== undefined ? statusFilterProp : statusFilterLocal;
  const setStatusFilter = onStatusFilterChange ?? setStatusFilterLocal;
  const pagina = paginaProp !== undefined ? paginaProp : paginaLocal;
  const setPagina = onPaginaChange ?? setPaginaLocal;

  const pessoaLookupIds = useMemo(() => {
    const tarefas = new Set<string>();
    const eventos = new Set<string>();
    const audiencias = new Set<string>();

    itens.forEach((item) => {
      const key = getPessoaLookupKey(item);
      if (!key) return;
      const [tipo, id] = key.split(":");
      if (!id) return;
      if (tipo === "tarefa") tarefas.add(id);
      if (tipo === "evento") eventos.add(id);
      if (tipo === "audiencia") audiencias.add(id);
    });

    const semNome = new Set<string>();
    itens.forEach((item) => {
      if (item.responsavel?.id && !item.responsavel.nome) semNome.add(item.responsavel.id);
      (item.participantes || []).forEach((p) => {
        if (p.usuario_id && !p.usuario?.nome) semNome.add(p.usuario_id);
      });
    });

    return {
      tarefas: Array.from(tarefas).sort(),
      eventos: Array.from(eventos).sort(),
      audiencias: Array.from(audiencias).sort(),
      pessoasSemNome: Array.from(semNome).sort(),
    };
  }, [itens]);

  const { data: pessoasExtras = {} as Record<string, PessoasPorPapel> } = useQuery<Record<string, PessoasPorPapel>>({
    queryKey: ["equipe-pessoas-extras", pessoaLookupIds],
    enabled:
      pessoaLookupIds.tarefas.length + pessoaLookupIds.eventos.length + pessoaLookupIds.audiencias.length +
        pessoaLookupIds.pessoasSemNome.length > 0,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const result: Record<string, PessoasPorPapel> = {};
      const userIds = new Set<string>();
      const ensure = (key: string) => {
        if (!result[key]) result[key] = { responsaveis: [], envolvidos: [] };
        return result[key];
      };

      const [tarefaResp, tarefaEnv, eventoResp, eventoEnv, audienciaResp, audienciaEnv] = await Promise.all([
        buscarEmLotes("tarefa_responsaveis", "tarefa_id, usuario_id", "tarefa_id", pessoaLookupIds.tarefas),
        buscarEmLotes("tarefa_envolvidos", "tarefa_id, usuario_id", "tarefa_id", pessoaLookupIds.tarefas),
        buscarEmLotes("evento_responsaveis", "evento_id, usuario_id", "evento_id", pessoaLookupIds.eventos),
        buscarEmLotes("evento_envolvidos", "evento_id, usuario_id", "evento_id", pessoaLookupIds.eventos),
        buscarEmLotes("audiencias_advogados", "audiencia_id, advogado_id", "audiencia_id", pessoaLookupIds.audiencias),
        buscarEmLotes("audiencia_envolvidos", "audiencia_id, usuario_id", "audiencia_id", pessoaLookupIds.audiencias),
      ]);

      const responses = [tarefaResp, tarefaEnv, eventoResp, eventoEnv, audienciaResp, audienciaEnv];
      const firstError = responses.find((res) => res.error)?.error;
      if (firstError) throw firstError;

      (tarefaResp.data || []).forEach((row: any) => {
        if (!row.tarefa_id || !row.usuario_id) return;
        ensure(`tarefa:${row.tarefa_id}`).responsaveis.push({ id: row.usuario_id, nome: "" });
        userIds.add(row.usuario_id);
      });
      (tarefaEnv.data || []).forEach((row: any) => {
        if (!row.tarefa_id || !row.usuario_id) return;
        ensure(`tarefa:${row.tarefa_id}`).envolvidos.push({ id: row.usuario_id, nome: "" });
        userIds.add(row.usuario_id);
      });
      (eventoResp.data || []).forEach((row: any) => {
        if (!row.evento_id || !row.usuario_id) return;
        ensure(`evento:${row.evento_id}`).responsaveis.push({ id: row.usuario_id, nome: "" });
        userIds.add(row.usuario_id);
      });
      (eventoEnv.data || []).forEach((row: any) => {
        if (!row.evento_id || !row.usuario_id) return;
        ensure(`evento:${row.evento_id}`).envolvidos.push({ id: row.usuario_id, nome: "" });
        userIds.add(row.usuario_id);
      });
      (audienciaResp.data || []).forEach((row: any) => {
        if (!row.audiencia_id || !row.advogado_id) return;
        ensure(`audiencia:${row.audiencia_id}`).responsaveis.push({ id: row.advogado_id, nome: "" });
        userIds.add(row.advogado_id);
      });
      (audienciaEnv.data || []).forEach((row: any) => {
        if (!row.audiencia_id || !row.usuario_id) return;
        ensure(`audiencia:${row.audiencia_id}`).envolvidos.push({ id: row.usuario_id, nome: "" });
        userIds.add(row.usuario_id);
      });

      pessoaLookupIds.pessoasSemNome.forEach((id) => userIds.add(id));

      if (userIds.size > 0) {
        const { data: profiles, error } = await buscarEmLotes("profiles_basic", "id, nome", "id", Array.from(userIds));
        if (error) throw error;
        result.__nomes = { responsaveis: (profiles || []).map((p: any) => ({ id: p.id, nome: p.nome || "" })), envolvidos: [] };

        const names = new Map((profiles || []).map((p: any) => [p.id, p.nome || ""]));
        Object.values(result).forEach((grupo) => {
          grupo.responsaveis = grupo.responsaveis.map((p) => ({ ...p, nome: names.get(p.id) || "" }));
          grupo.envolvidos = grupo.envolvidos.map((p) => ({ ...p, nome: names.get(p.id) || "" }));
        });
      }

      return result;
    },
  });

  // Nomes de todas as pessoas em uma leitura curta e própria: os cartões não
  // dependem da leitura longa de responsáveis/envolvidos (lenta ou com falha em
  // períodos com milhares de atividades) para mostrar o nome.
  const { data: nomesCadastro } = useQuery<[string, string][]>({
    queryKey: ["equipe-nomes-pessoas"],
    staleTime: 10 * 60 * 1000,
    retry: 3,
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("profiles_basic").select("id, nome").limit(5000);
      if (error) throw error;
      return (data || []).filter((p: any) => p.id && p.nome).map((p: any) => [p.id, p.nome] as [string, string]);
    },
  });

  const nomesPessoas = useMemo(() => {
    const mapa = new Map<string, string>(nomesCadastro || []);
    (pessoasExtras.__nomes?.responsaveis || []).forEach((p) => { if (p.nome) mapa.set(p.id, p.nome); });
    return mapa;
  }, [pessoasExtras, nomesCadastro]);

  const membros = useMemo<MembroStats[]>(() => {
    const map = new Map<string, MembroStats>();
    itens.forEach((item) => {
      const key = getPessoaLookupKey(item);
      const pessoas = getPessoas(item, key ? pessoasExtras[key] : undefined, nomesPessoas);
      const alvo = pessoas.length ? pessoas : [{ id: "__sem__", nome: "Não atribuído" }];
      alvo.forEach(({ id, nome }) => {
        if (!map.has(id)) {
          map.set(id, { id, nome, total: 0, pendentes: 0, atrasadas: 0, cumpridas: 0, canceladas: 0, itens: [] });
        }
        const m = map.get(id);
        if (!m) return;
        m.total += 1;
        m.itens.push(item);
        const status = classificarStatus(item);
        if (status === "pendente") m.pendentes += 1;
        else if (status === "atrasada") m.atrasadas += 1;
        else if (status === "cumprida") m.cumpridas += 1;
        else m.canceladas += 1;
      });
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [itens, pessoasExtras, nomesPessoas]);

  const membroAtual = membros.find((m) => m.id === selectedMembro) || null;

  /** Itens do membro escolhido (ou de toda a equipe, quando ninguém foi escolhido). */
  const itensDoEscopo = useMemo(
    () => (membroAtual ? membroAtual.itens : itens),
    [membroAtual, itens]
  );

  /** Quantos itens há em cada situação dentro do escopo atual (membro ou equipe). */
  const contagens = useMemo(() => {
    const c: Record<StatusFiltro, number> = { todos: itensDoEscopo.length, pendentes: 0, atrasadas: 0, cumpridas: 0, cancelados: 0 };
    itensDoEscopo.forEach((item) => {
      c[STATUS_PARA_FILTRO[classificarStatus(item)]] += 1;
    });
    return c;
  }, [itensDoEscopo]);

  const listaItens = useMemo(() => {
    const base = itensDoEscopo;
    const q = search.trim().toLowerCase();
    const filtrada = base.filter(
      (i) =>
        itemCorrespondeFiltro(i, statusFilter) &&
        (!q ||
          i.titulo?.toLowerCase().includes(q) ||
          i.descricao?.toLowerCase().includes(q) ||
          i.processo?.numero?.toLowerCase().includes(q))
    );
    // Ordena por data crescente: atrasados e de hoje no topo, futuros depois
    const ts = (i: any) => {
      const t = new Date(i?.data_inicio).getTime();
      return Number.isFinite(t) ? t : Number.POSITIVE_INFINITY;
    };
    const pubTs = (i: any) => {
      const p = (i as any)?.data_publicacao_origem;
      return p ? new Date(p).getTime() : -Infinity;
    };
    return [...filtrada].sort((a, b) => pubTs(b) - pubTs(a) || ts(a) - ts(b));
  }, [itensDoEscopo, statusFilter, search]);

  const totalPaginas = Math.max(1, Math.ceil(listaItens.length / ITENS_POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const itensPagina = useMemo(
    () => listaItens.slice((paginaAtual - 1) * ITENS_POR_PAGINA, paginaAtual * ITENS_POR_PAGINA),
    [listaItens, paginaAtual]
  );
  const { data: itensComAtividades = new Set<string>() } = useItensComAtividades(itensPagina);
  const { data: itensDeWorkflow = new Set<string>() } = useItensDeWorkflow(itensPagina);
  const { data: itensComComentarios = new Set<string>() } = useItensComComentarios(itensPagina);
  const { data: mapaCobrancas } = useCobrancasItens(itensPagina, getEscopoCobrancaPreferido());


  // Volta para a primeira página apenas quando o membro/busca/situação realmente mudam
  // (não em remontagens nem ao salvar um item, para preservar os filtros).
  const filtroAnteriorRef = useRef<string | null>(null);
  useEffect(() => {
    const chave = `${selectedMembro ?? ""}|${search}|${statusFilter}`;
    if (filtroAnteriorRef.current === null) {
      filtroAnteriorRef.current = chave;
      return;
    }
    if (filtroAnteriorRef.current !== chave) {
      filtroAnteriorRef.current = chave;
      setPagina(1);
    }
  }, [selectedMembro, search, statusFilter, setPagina]);

  const processoIds = useMemo(
    () => Array.from(new Set(itensPagina.map((i) => i.processo_id).filter(Boolean))) as string[],
    [itensPagina]
  );

  const { data: processoInfo = {} } = useQuery({
    queryKey: ["equipe-processos-info", processoIds.join(",")],
    enabled: processoIds.length > 0,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const map: Record<string, { polo_ativo?: string | null; polo_passivo?: string | null }> = {};
      const { data, error } = await supabase
        .from("processos")
        .select("id, polo_ativo, polo_passivo")
        .in("id", processoIds);
      if (error) throw error;
      (data || []).forEach((p: any) => {
        map[p.id] = { polo_ativo: p.polo_ativo, polo_passivo: p.polo_passivo };
      });
      return map;
    },
  });

  const getReclamante = (item: ItemAgendaUnificado) =>
    (item.processo_id ? processoInfo[item.processo_id]?.polo_ativo : null) || item.partes_ativas || "-";

  const getReclamada = (item: ItemAgendaUnificado) =>
    (item.processo_id ? processoInfo[item.processo_id]?.polo_passivo : null) || item.partes_passivas || "-";

  const statusBadge = (item: ItemAgendaUnificado) => {
    const coord = (item as any).coordenacao_id ?? (item as any).processo?.coordenacao_id ?? null;
    const st = String((item as any).status ?? "");
    const d = getRefDate(item);
    const emAberto = !isItemCancelado(item) && !isItemResolvido(item);
    if (emAberto && d && differenceInCalendarDays(d, new Date()) < 0) {
      return <SituacaoBadge status="atrasado" coordenacaoId={coord} rotulo="Atrasado" />;
    }
    return <SituacaoBadge status={st || (isItemTratado(item) ? "cumprido" : "pendente")} coordenacaoId={coord} />;
  };

  const diasRestantes = (item: ItemAgendaUnificado) => {
    if (isItemResolvido(item) || isItemCancelado(item)) return null;
    const d = getRefDate(item);
    if (!d) return <span className="text-muted-foreground">-</span>;
    const dias = differenceInCalendarDays(d, new Date());
    if (dias < 0) return <span className="text-destructive font-medium">{Math.abs(dias)}d atraso</span>;
    if (dias === 0) return <span className="text-amber-600 font-medium">Hoje</span>;
    if (dias <= 3) return <span className="text-amber-600">{dias}d</span>;
    return <span className="text-muted-foreground">{dias}d</span>;
  };

  return (
    <div className="space-y-4">
      {/* Cards por membro */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2">
        {membros.map((m) => {
          const taxa = m.total > 0 ? Math.round((m.cumpridas / m.total) * 100) : 0;
          const semNoFiltro = statusFilter !== "todos" && m[CAMPO_POR_FILTRO[statusFilter]] === 0;
          return (
            <Card
              key={m.id}
              onClick={() => {
                setSearch("");
                setStatusFilter("todos");
                setSelectedMembro(selectedMembro === m.id ? null : m.id);
              }}
              title="Clique para ver os itens desta pessoa. Clique em p, a, c ou x para filtrar por aquela situação."
              className={cn(
                "bg-card border-border/50 hover:shadow-md transition-shadow cursor-pointer",
                m.atrasadas > 0 && "border-l-4 border-l-destructive",
                selectedMembro === m.id && "ring-2 ring-primary",
                semNoFiltro && "opacity-45"
              )}
            >
              <CardContent className="p-2.5">
                <div className="flex items-center gap-2 mb-1.5">
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className="bg-primary/10 text-primary text-[10px]">
                      {getInitials(m.nome)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-xs truncate leading-tight">{m.nome}</h4>
                    <p className="text-[10px] text-muted-foreground leading-tight">{m.total} item(ns)</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <Progress value={taxa} className="h-1" />
                  <div className="flex items-center justify-between gap-1 text-[10px] font-semibold">
                    <ContagemMembro
                      sufixo="p"
                      titulo="Pendentes"
                      total={m.pendentes}
                      cor="text-amber-600"
                      ativa={statusFilter === "pendentes"}
                      onClick={() => { setSelectedMembro(m.id); setSearch(""); setStatusFilter("pendentes"); }}
                    />
                    <ContagemMembro
                      sufixo="a"
                      titulo="Atrasadas"
                      total={m.atrasadas}
                      cor="text-destructive"
                      ativa={statusFilter === "atrasadas"}
                      onClick={() => { setSelectedMembro(m.id); setSearch(""); setStatusFilter("atrasadas"); }}
                    />
                    <ContagemMembro
                      sufixo="c"
                      titulo="Cumpridas"
                      total={m.cumpridas}
                      cor="text-emerald-600"
                      ativa={statusFilter === "cumpridas"}
                      onClick={() => { setSelectedMembro(m.id); setSearch(""); setStatusFilter("cumpridas"); }}
                    />
                    {m.canceladas > 0 && (
                      <ContagemMembro
                        sufixo="x"
                        titulo="Canceladas"
                        total={m.canceladas}
                        cor="text-muted-foreground"
                        ativa={statusFilter === "cancelados"}
                        onClick={() => { setSelectedMembro(m.id); setSearch(""); setStatusFilter("cancelados"); }}
                      />
                    )}
                    <span className="text-muted-foreground font-medium">{taxa}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {membros.length === 0 && (
          <div className="col-span-full text-center py-10 text-muted-foreground">
            <Users className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p>Nenhum membro encontrado com os filtros atuais</p>
          </div>
        )}
      </div>

      {/* Filtro por situação + busca */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {FILTROS_STATUS.map((f) => {
            const total = contagens[f.valor];
            const ativo = statusFilter === f.valor;
            return (
              <Button
                key={f.valor}
                type="button"
                size="sm"
                variant={ativo ? "default" : "outline"}
                className="h-8 px-2.5 text-xs"
                title={`Mostrar somente ${f.rotulo.toLowerCase()}`}
                onClick={() => { setSearch(""); setStatusFilter(ativo ? "todos" : f.valor); }}
              >
                {f.rotulo}
                <span className={cn("ml-1 tabular-nums", ativo ? "opacity-80" : f.classe)}>{total}</span>
              </Button>
            );
          })}
        </div>
        <div className="relative ml-auto w-full max-w-sm sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={membroAtual ? `Buscar em ${membroAtual.nome}...` : "Buscar item..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-8 text-xs"
          />
        </div>
      </div>

      <Card className="border-border/50">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>Responsáveis e envolvidos</TableHead>
              <TableHead>Processo</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Prazo</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {itensPagina.map((item) => {
              const d = getRefDate(item);
              const key = getPessoaLookupKey(item);
              const pessoasPorPapel = getPessoasPorPapel(item, key ? pessoasExtras[key] : undefined, nomesPessoas);
              const pessoas = [...pessoasPorPapel.responsaveis, ...pessoasPorPapel.envolvidos];
              return (
                <TableRow
                  key={`${item.origem}-${item.id}`}
                  className="hover:bg-muted/50 cursor-pointer"
                  onClick={() => onItemClick(item)}
                >
                  <TableCell className="relative pl-4">
                    <span
                      aria-hidden="true"
                      className={cn("absolute left-0 top-0 h-full w-1", TIPO_BAR_CLASSES[corKeyItem(item)] || "bg-muted")}
                    />
                    <div className="max-w-[260px]">
                      <div className="flex items-center gap-1.5">
                        <p
                          className={cn(
                            "font-medium truncate text-sm",
                            (isItemTratado(item) || isItemRiscado(item)) && "line-through",
                            isItemConcluidoComSucesso(item) && "!text-emerald-800 dark:!text-emerald-300",
                          )}
                          title={item.titulo || undefined}
                        >
                          {item.titulo || "(sem título)"}
                        </p>
                        {itensComAtividades.has(getItemRawId(item.id)) && <AtividadeBadge className="w-3.5 h-3.5 text-[8px]" />}
                        {itensDeWorkflow.has(getItemRawId(item.id)) && <WorkflowBadge className="w-3.5 h-3.5 text-[8px]" />}
                        {(item as any).data_publicacao_origem && <PublicacaoBadge className="w-3.5 h-3.5 text-[8px]" />}
                        {temComentarioItem(itensComComentarios, item) && <ComentarioBadge className="w-3.5 h-3.5 text-[8px]" autoria={autoriaComentarioItem(itensComComentarios, item)} />}
                        {(item.anexos_count ?? 0) > 0 && <AnexoBadge className="w-3.5 h-3.5" />}
                        {itemEmAcompanhamentoEspecial(item, processosAcompanhados) && <AcompanhamentoEspecialBadge className="w-3.5 h-3.5 text-[8px]" />}
                        {(() => {
                          const info = infoCobrancaItem(mapaCobrancas, item);
                          return info ? (
                            <CobrancaBadge simbolo={info.simbolo} hoje={info.hoje} title={tituloCobranca(info)} />
                          ) : null;
                        })()}
                      </div>

                      {itensDeWorkflow.has(getItemRawId(item.id)) && <WorkflowEtapasDoItem itemId={item.id} compact />}
                      {item.descricao && (
                        <p className="text-xs text-muted-foreground truncate">{item.descricao}</p>
                      )}
                      {item.processo_id && (
                        <p className="text-xs text-muted-foreground truncate" title={getReclamante(item)}>
                          Reclamante: {getReclamante(item)}
                        </p>
                      )}
                      {item.processo_id && (
                        <p className="text-xs text-muted-foreground truncate" title={getReclamada(item)}>
                          Reclamada: {getReclamada(item)}
                        </p>
                      )}
                      {formatDataPublicacao((item as any).data_publicacao_origem) && (
                        <p className="text-xs text-muted-foreground">
                          <span className="shrink-0">Publicação:</span>{" "}
                          {formatDataPublicacao((item as any).data_publicacao_origem)}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {pessoas.length ? (
                      <div className="max-w-[280px] space-y-1 text-xs" title={pessoas.map((p) => p.nome).join(", ")}>
                        {pessoasPorPapel.responsaveis.length > 0 && (
                          <p className="line-clamp-2">
                            <span className="font-semibold">Responsáveis:</span>{" "}
                            {pessoasPorPapel.responsaveis.map((p) => p.nome).join(", ")}
                          </p>
                        )}
                        {pessoasPorPapel.envolvidos.length > 0 && (
                          <p className="line-clamp-2 text-muted-foreground">
                            <span className="font-semibold text-foreground">Envolvidos:</span>{" "}
                            {pessoasPorPapel.envolvidos.map((p) => p.nome).join(", ")}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">Não atribuído</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs text-muted-foreground">
                      {item.processo?.numero || "-"}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">
                    {d ? format(d, "dd/MM/yyyy", { locale: ptBR }) : "-"}
                  </TableCell>
                  <TableCell className="text-sm">{diasRestantes(item)}</TableCell>
                  <TableCell>{statusBadge(item)}</TableCell>
                </TableRow>
              );
            })}
            {listaItens.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                  <ListTodo className="w-9 h-9 mx-auto mb-2 opacity-50" />
                  {statusFilter === "todos"
                    ? "Nenhum item encontrado"
                    : `Nenhum item ${FILTROS_STATUS.find((f) => f.valor === statusFilter)?.singular ?? ""} encontrado`}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {listaItens.length > 0 && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-xs text-muted-foreground">
            Mostrando {(paginaAtual - 1) * ITENS_POR_PAGINA + 1}–
            {Math.min(paginaAtual * ITENS_POR_PAGINA, listaItens.length)} de {listaItens.length} item(ns)
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={paginaAtual <= 1}
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-4 h-4" /> Anterior
            </Button>
            <span className="text-xs text-muted-foreground">
              Página {paginaAtual} de {totalPaginas}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={paginaAtual >= totalPaginas}
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
            >
              Próxima <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
