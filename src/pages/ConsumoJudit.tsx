import { useEffect, useMemo, useState } from "react";
import { custoConsultaJudit } from "@/lib/juditCusto";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { resumirConsultasPorCoordenacao } from "@/lib/consumoJuditCoordenacao";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from "recharts";
import {
  Download,
  Activity,
  DollarSign,
  Hash,
  AlertCircle,
  Scale,
  Paperclip,
} from "lucide-react";

// Tabela de preços Judit (BRL) — mesma referência da fatura mensal enviada
// pela Judit para PAIXAO CORTES E ADVOGADOS ASSOCIADOS.
const PRECOS_BRL: Record<string, number> = {
  com_anexos: 3.75, // Consulta processual com anexos
  on_demand: 0.25,  // Consulta processual on demand
  datalake: 0.25,   // Consulta processual datalake
  cache_local: 0,   // Reaproveitamento do resultado já obtido no mesmo dia
};

const ROTULO_TIPO: Record<string, string> = {
  com_anexos: "Consulta com anexos",
  on_demand: "Consulta on demand",
  datalake: "Consulta datalake",
  cache_local: "Reaproveitado do dia (sem custo)",
};

const PAGE_SIZE = 50;

// Datas no fuso de Brasília (BRT).
function brtISO(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
}
function todayISO() {
  return brtISO(new Date());
}
function daysAgoISO(n: number) {
  return brtISO(new Date(Date.now() - n * 86400000));
}
function dataValida(v: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && Number(v.slice(0, 4)) >= 2000 && !Number.isNaN(Date.parse(v));
}
function fmtBrl(n: number) {
  return `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function fmtInt(n: number) {
  return n.toLocaleString("pt-BR");
}

type Row = {
  id: string;
  created_at: string;
  created_by: string | null;
  processo_numero: string;
  tribunal: string | null;
  request_payload: any;
  status: string;
  error_message: string | null;
  origem: string | null;
  user_email: string | null;
  tipo_cobranca: string | null;
};

function detectarTipo(payload: any, salvo: string | null): keyof typeof PRECOS_BRL {
  if (salvo && (salvo === "com_anexos" || salvo === "on_demand" || salvo === "datalake" || salvo === "cache_local")) {
    return salvo as any;
  }
  const p = payload || {};
  if (p.com_anexos === true || p.with_attachments === true) return "com_anexos";
  if (p.on_demand === true || p.force_refresh === true) return "on_demand";
  return "datalake";
}

export default function ConsumoJudit() {
  const [fromDraft, setFrom] = useState(daysAgoISO(30));
  const [toDraft, setTo] = useState(todayISO());
  const [periodo, setPeriodo] = useState({ from: fromDraft, to: toDraft });
  // Só aplica datas completas e válidas, após uma pausa na digitação.
  useEffect(() => {
    if (!dataValida(fromDraft) || !dataValida(toDraft) || fromDraft > toDraft) return;
    const t = setTimeout(() => setPeriodo({ from: fromDraft, to: toDraft }), 500);
    return () => clearTimeout(t);
  }, [fromDraft, toDraft]);
  const { from, to } = periodo;
  const [tipoFilter, setTipoFilter] = useState<string>("all");
  const [userFilter, setUserFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [somenteCobrado, setSomenteCobrado] = useState<boolean>(true);
  const [page, setPage] = useState(0);

  const rangeFrom = `${from}T00:00:00-03:00`;
  const rangeTo = `${to}T23:59:59.999-03:00`;

  const { data: rows, isLoading, error } = useQuery({
    queryKey: ["judit_logs_consumo", from, to],
    queryFn: async () => {
      // A API devolve no máximo 1.000 linhas por chamada: lê em páginas.
      // A API devolve no máximo 1.000 linhas por chamada: conta o total e lê as páginas em paralelo.
      const SEL = "id, created_at, created_by, processo_numero, tribunal, com_anexos:request_payload->com_anexos, with_attachments:request_payload->with_attachments, on_demand:request_payload->on_demand, force_refresh:request_payload->force_refresh, superiores:request_payload->tribunais_superiores, status, error_message, origem, user_email, tipo_cobranca";
      const pagina = (ini: number, contar = false) =>
        supabase
          .from("judit_logs" as any)
          .select(SEL, contar ? { count: "exact" } : undefined)
          .gte("created_at", rangeFrom)
          .lte("created_at", rangeTo)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(ini, ini + 999);
      const primeira = await pagina(0, true);
      if (primeira.error) throw primeira.error;
      const data: any[] = [...((primeira.data as any[]) || [])];
      const total = Math.min(primeira.count ?? data.length, 100000);
      const inicios: number[] = [];
      for (let ini = 1000; ini < total; ini += 1000) inicios.push(ini);
      for (let i = 0; i < inicios.length; i += 6) {
        const res = await Promise.all(inicios.slice(i, i + 6).map((ini) => pagina(ini)));
        for (const r of res) { if (r.error) throw r.error; data.push(...((r.data as any[]) || [])); }
      }
      return ((data as any[]) || []).map((r) => ({
        ...r,
        request_payload: {
          com_anexos: r.com_anexos,
          with_attachments: r.with_attachments,
          on_demand: r.on_demand,
          force_refresh: r.force_refresh,
          tribunais_superiores: r.superiores,
        },
      })) as Row[];
    },
    placeholderData: keepPreviousData,
  });

  const processoNumeros = useMemo(() => {
    return Array.from(new Set((rows ?? []).map((r) => r.processo_numero).filter(Boolean))).sort();
  }, [rows]);

  // Resolve a coordenação atual sem incluir listas longas de IDs na URL.
  const {
    data: coordenacaoPorProcesso,
    isLoading: isLoadingCoordenacoes,
    error: errorCoordenacoes,
  } = useQuery({
    queryKey: ["judit_coordenacao_por_processo", processoNumeros],
    enabled: processoNumeros.length > 0,
    queryFn: async () => {
      const lotes: string[][] = [];
      for (let i = 0; i < processoNumeros.length; i += 100) {
        lotes.push(processoNumeros.slice(i, i + 100));
      }

      const processos: any[] = [];
      // Até cinco buscas pequenas por vez, para não sobrecarregar o painel.
      for (let i = 0; i < lotes.length; i += 5) {
        const grupo = await Promise.all(lotes.slice(i, i + 5).map(async (lote) => {
          const { data, error } = await supabase
            .from("processos" as any)
            .select("numero, coordenacao:coordenacoes(nome)")
            .in("numero", lote);
          if (error) throw error;
          return (data as any[]) || [];
        }));
        processos.push(...grupo.flat());
      }

      const mapa = new Map<string, string>();
      for (const processo of processos) {
        const coordenacao = Array.isArray(processo.coordenacao) ? processo.coordenacao[0] : processo.coordenacao;
        if (coordenacao?.nome) mapa.set(processo.numero, coordenacao.nome);
      }
      return mapa;
    },
  });

  // Perfis para exibir nome/email quando a coluna user_email ainda não foi preenchida.
  const userIds = useMemo(() => {
    const s = new Set<string>();
    for (const r of rows ?? []) if (r.created_by) s.add(r.created_by);
    return Array.from(s);
  }, [rows]);

  const { data: profiles } = useQuery({
    queryKey: ["profiles_by_ids", userIds.join(",")],
    enabled: userIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles" as any)
        .select("id, nome, email")
        .in("id", userIds);
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const perfilMap = useMemo(() => {
    const m = new Map<string, { nome: string | null; email: string | null }>();
    for (const p of profiles ?? []) m.set(p.id, { nome: p.nome, email: p.email });
    return m;
  }, [profiles]);

  useEffect(() => {
    const falha = error || errorCoordenacoes;
    if (falha) toast.error("Erro ao carregar consumo Judit: " + (falha as Error).message);
  }, [error, errorCoordenacoes]);

  const enriched = useMemo(() => {
    return (rows ?? []).map((r) => {
      const tipo = detectarTipo(r.request_payload, r.tipo_cobranca);
      const perfil = r.created_by ? perfilMap.get(r.created_by) : undefined;
      const email = r.user_email || perfil?.email || null;
      const nome = perfil?.nome || email || "(desconhecido)";
      // Reaproveitamento do resultado do mesmo dia não gera chamada à Judit.
      const cobrado = r.status === "sucesso" && tipo !== "cache_local";
      // Busca em STJ/STF/TST: a Judit cobra 30% a mais.
      const superiores = r.request_payload?.tribunais_superiores === true;
      const custo = cobrado ? custoConsultaJudit(PRECOS_BRL[tipo], superiores) : 0;
      return { ...r, tipo, email, nome, cobrado, custo, superiores };
    });
  }, [rows, perfilMap]);

  const filtered = useMemo(() => {
    return enriched.filter((r) => {
      if (tipoFilter !== "all" && r.tipo !== tipoFilter) return false;
      if (userFilter !== "all" && (r.email || "") !== userFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (somenteCobrado && !r.cobrado) return false;
      return true;
    });
  }, [enriched, tipoFilter, userFilter, statusFilter, somenteCobrado]);

  const { data: franquia, refetch: refetchFranquia } = useQuery({
    queryKey: ["config_judit_franquia"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("config_judit_franquia").select("limite_valor_brl").maybeSingle();
      return Number(data?.limite_valor_brl ?? 3000);
    },
  });
  // Franquia em número de consultas (plano contratado) — só leitura nesta tela.
  const { data: limiteConsultas } = useQuery({
    queryKey: ["config_judit_franquia", "consultas"],
    queryFn: async () => {
      const { data } = await (supabase as any).from("config_judit_franquia").select("limite_consultas").maybeSingle();
      return Number(data?.limite_consultas ?? 14285);
    },
  });
  const [limiteDraft, setLimiteDraft] = useState<string>("");
  useEffect(() => { if (franquia != null) setLimiteDraft(String(franquia)); }, [franquia]);
  const salvarLimite = async () => {
    const n = parseInt(limiteDraft, 10);
    if (!Number.isFinite(n) || n < 0) { toast.error("Informe um número válido"); return; }
    const { data: u } = await supabase.auth.getUser();
    const { data, error: e } = await (supabase as any).from("config_judit_franquia")
      .upsert({ id: true, limite_valor_brl: n, updated_at: new Date().toISOString(), updated_by: u.user?.id })
      .select("limite_valor_brl");
    if (e || !data?.length) { toast.error("Só administradores podem alterar a franquia"); return; }
    await refetchFranquia();
    toast.success("Franquia atualizada");
  };
  // Ciclo da franquia: sempre do dia 1 do mês atual (BRT) até agora, independente dos filtros.
  const inicioCiclo = `${brtISO(new Date()).slice(0, 8)}01`;
  const { data: ciclo } = useQuery({
    queryKey: ["judit_ciclo_franquia", inicioCiclo],
    queryFn: async () => {
      const SEL = "id, status, tipo_cobranca, com_anexos:request_payload->com_anexos, with_attachments:request_payload->with_attachments, on_demand:request_payload->on_demand, force_refresh:request_payload->force_refresh, superiores:request_payload->tribunais_superiores";
      const pagina = (ini: number, contar = false) =>
        supabase.from("judit_logs" as any).select(SEL, contar ? { count: "exact" } : undefined)
          .gte("created_at", `${inicioCiclo}T00:00:00-03:00`).eq("status", "sucesso")
          .order("id", { ascending: true }).range(ini, ini + 999);
      const primeira = await pagina(0, true);
      if (primeira.error) throw primeira.error;
      const data: any[] = [...((primeira.data as any[]) || [])];
      const total = primeira.count ?? data.length;
      const inicios: number[] = [];
      for (let ini = 1000; ini < total; ini += 1000) inicios.push(ini);
      for (let i = 0; i < inicios.length; i += 6) {
        const res = await Promise.all(inicios.slice(i, i + 6).map((ini) => pagina(ini)));
        for (const r of res) { if (r.error) throw r.error; data.push(...((r.data as any[]) || [])); }
      }
      let qtd = 0, valor = 0;
      for (const r of data) {
        const tipo = detectarTipo({ com_anexos: r.com_anexos, with_attachments: r.with_attachments, on_demand: r.on_demand, force_refresh: r.force_refresh }, r.tipo_cobranca);
        if (tipo === "cache_local") continue;
        qtd += 1; valor += custoConsultaJudit(PRECOS_BRL[tipo], r.superiores === true);
      }
      // Tentativas sem resposta no ciclo ("sem dados" e falhas): contadas à parte.
      const semResposta = await supabase.from("judit_logs" as any).select("id", { count: "exact", head: true })
        .gte("created_at", `${inicioCiclo}T00:00:00-03:00`).neq("status", "sucesso");
      return { qtd, valor, semResposta: semResposta.error ? null : (semResposta.count ?? 0) };
    },
    refetchInterval: 5 * 60 * 1000,
  });

  const kpis = useMemo(() => {
    const total = filtered.length;
    const totalCobrado = filtered.filter((r) => r.cobrado).length;
    const custoTotal = filtered.reduce((s, r) => s + r.custo, 0);
    const porTipo: Record<string, { qtd: number; custo: number }> = {};
    for (const r of filtered) {
      const t = r.tipo;
      porTipo[t] = porTipo[t] || { qtd: 0, custo: 0 };
      porTipo[t].qtd += r.cobrado ? 1 : 0;
      porTipo[t].custo += r.custo;
    }
    return { total, totalCobrado, custoTotal, porTipo };
  }, [filtered]);

  const perDay = useMemo(() => {
    const map = new Map<string, { dia: string; com_anexos: number; on_demand: number; datalake: number; cache_local: number; custo: number }>();
    for (const r of filtered) {
      const d = brtISO(new Date(r.created_at));
      const e = map.get(d) ?? { dia: d, com_anexos: 0, on_demand: 0, datalake: 0, cache_local: 0, custo: 0 };
      if (r.cobrado) (e as any)[r.tipo] += 1;
      e.custo += r.custo;
      map.set(d, e);
    }
    return Array.from(map.values()).sort((a, b) => a.dia.localeCompare(b.dia));
  }, [filtered]);

  // Acompanhamento Especial por dia (independe dos outros filtros).
  const acompPorDia = useMemo(() => {
    const map = new Map<string, { dia: string; total: number; cobradas: number; custo: number }>();
    for (const r of enriched) {
      if (r.origem !== "acompanhamento-especial") continue;
      const d = brtISO(new Date(r.created_at));
      const e = map.get(d) ?? { dia: d, total: 0, cobradas: 0, custo: 0 };
      e.total += 1;
      if (r.cobrado) e.cobradas += 1;
      e.custo += r.custo;
      map.set(d, e);
    }
    return Array.from(map.values()).sort((a, b) => b.dia.localeCompare(a.dia));
  }, [enriched]);

  // Total geral do período pela coordenação atual do processo.
  const porCoordenacao = useMemo(() => {
    return resumirConsultasPorCoordenacao(enriched, coordenacaoPorProcesso ?? new Map<string, string>());
  }, [enriched, coordenacaoPorProcesso]);

  const topUsuarios = useMemo(() => {
    const map = new Map<string, { name: string; qtd: number; custo: number }>();
    for (const r of filtered) {
      const key = r.nome;
      const e = map.get(key) ?? { name: key, qtd: 0, custo: 0 };
      if (r.cobrado) e.qtd += 1;
      e.custo += r.custo;
      map.set(key, e);
    }
    return Array.from(map.values()).sort((a, b) => b.custo - a.custo).slice(0, 10);
  }, [filtered]);

  const topTelas = useMemo(() => {
    const map = new Map<string, { name: string; qtd: number; custo: number }>();
    for (const r of filtered) {
      const key = r.origem || "(não informado)";
      const e = map.get(key) ?? { name: key, qtd: 0, custo: 0 };
      if (r.cobrado) e.qtd += 1;
      e.custo += r.custo;
      map.set(key, e);
    }
    return Array.from(map.values()).sort((a, b) => b.custo - a.custo).slice(0, 10);
  }, [filtered]);

  const userOptions = useMemo(() => {
    const s = new Set<string>();
    for (const r of enriched) if (r.email) s.add(r.email);
    return Array.from(s).sort();
  }, [enriched]);

  const pagedRows = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  function exportCsv() {
    const headers = [
      "data",
      "usuario",
      "email",
      "tela",
      "processo",
      "tribunal",
      "tipo",
      "status",
      "custo_brl",
      "erro",
    ];
    const lines = [headers.join(";")];
    for (const r of filtered) {
      lines.push([
        r.created_at,
        r.nome,
        r.email ?? "",
        r.origem ?? "",
        r.processo_numero,
        r.tribunal ?? "",
        ROTULO_TIPO[r.tipo] ?? r.tipo,
        r.status,
        r.custo.toFixed(2).replace(".", ","),
        (r.error_message ?? "").replace(/[\n;]/g, " ").slice(0, 300),
      ].join(";"));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `consumo-judit-${from}_a_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <MainLayout
      title="Consumo Judit"
      subtitle="Faturamento detalhado de consultas Judit — por tipo, usuário, tela e período."
    >
      <div className="p-4 lg:p-6 space-y-6">
        {/* Filtros */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Scale className="w-4 h-4" /> Filtros
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3 items-end">
              <div>
                <Label className="text-xs">De</Label>
                <Input type="date" value={fromDraft} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Até</Label>
                <Input type="date" value={toDraft} onChange={(e) => setTo(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Tipo de consulta</Label>
                <Select value={tipoFilter} onValueChange={setTipoFilter}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="com_anexos">Com anexos (R$ 3,75)</SelectItem>
                    <SelectItem value="on_demand">On demand (R$ 0,25)</SelectItem>
                    <SelectItem value="datalake">Datalake (R$ 0,25)</SelectItem>
                    <SelectItem value="cache_local">Reaproveitado do dia (R$ 0,00)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Usuário</Label>
                <Select value={userFilter} onValueChange={setUserFilter}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {userOptions.map((u) => (
                      <SelectItem key={u} value={u}>{u}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="sucesso">Sucesso</SelectItem>
                    <SelectItem value="erro_api">Erro API</SelectItem>
                    <SelectItem value="erro_funcao">Erro função</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={somenteCobrado ? "default" : "outline"}
                  className="flex-1"
                  onClick={() => setSomenteCobrado((v) => !v)}
                >
                  {somenteCobrado ? "Só cobradas" : "Todas"}
                </Button>
                <Button variant="outline" onClick={exportCsv} disabled={!filtered.length}>
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="geral" className="space-y-4">
          <TabsList className="h-auto flex-wrap justify-start">
            <TabsTrigger value="geral">Visão geral</TabsTrigger>
            <TabsTrigger value="acomp">Acompanhamento Especial</TabsTrigger>
            <TabsTrigger value="coord">Por coordenação</TabsTrigger>
            <TabsTrigger value="usuarios">Usuários e telas</TabsTrigger>
            <TabsTrigger value="detalhe">Consultas detalhadas</TabsTrigger>
          </TabsList>
          <TabsContent value="geral" className="space-y-4">
        <Card>
          <CardContent className="pt-4 flex flex-wrap items-end gap-4">
            <div>
              <Label className="text-xs">Franquia mensal contratada (R$)</Label>
              <div className="flex gap-2">
                <Input type="number" min={0} className="w-32" value={limiteDraft} onChange={(e) => setLimiteDraft(e.target.value)} />
                <Button variant="outline" onClick={salvarLimite} disabled={String(franquia ?? "") === limiteDraft}>Salvar</Button>
              </div>
            </div>
            {franquia != null && ciclo && (() => {
              const usado = ciclo.valor;
              const pct = franquia > 0 ? Math.min(100, (usado / franquia) * 100) : 0;
              const restante = franquia - usado;
              const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
              return (
                <div className="flex-1 min-w-[240px]">
                  <div className="text-sm mb-1">
                    Ciclo desde {inicioCiclo.split("-").reverse().join("/")}: {brl(usado)} de {brl(franquia)} ({fmtInt(ciclo.qtd)} consultas cobradas) ·{" "}
                    <span className={restante <= 0 ? "text-destructive font-semibold" : ""}>
                      {restante <= 0 ? "franquia esgotada" : `${brl(restante)} restantes`}
                    </span>
                  </div>
                  <div className="h-2 rounded bg-muted overflow-hidden">
                    <div className={`h-full ${pct >= 100 ? "bg-destructive" : pct >= 80 ? "bg-amber-500" : "bg-primary"}`} style={{ width: `${pct}%` }} />
                  </div>
                  {limiteConsultas != null && limiteConsultas > 0 && (
                    <div className="text-sm mt-2" data-testid="franquia-consultas">
                      Consultas com resposta: <strong>{fmtInt(ciclo.qtd)}</strong> de {fmtInt(limiteConsultas)} da franquia (
                      {((ciclo.qtd / limiteConsultas) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%)
                      {ciclo.semResposta != null && (
                        <> · Tentativas sem dados ou com falha: <strong>{fmtInt(ciclo.semResposta)}</strong></>
                      )}
                      <div className="text-xs text-muted-foreground">
                        O sistema não sabe quais tentativas sem dados a Judit cobrou; o percentual oficial é o do extrato da Judit.
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KpiCard icon={<Activity className="w-4 h-4" />} label="Chamadas cobradas" value={fmtInt(kpis.totalCobrado)} sub={`${fmtInt(kpis.total)} no total · ${fmtInt(filtered.filter((r) => r.cobrado && r.superiores).length)} em tribunais superiores (+30%)`} />
          <KpiCard icon={<Paperclip className="w-4 h-4" />} label="Com anexos" value={fmtInt(kpis.porTipo["com_anexos"]?.qtd ?? 0)} sub={fmtBrl(kpis.porTipo["com_anexos"]?.custo ?? 0)} />
          <KpiCard icon={<Hash className="w-4 h-4" />} label="Sem anexos (datalake/on demand)" value={fmtInt((kpis.porTipo["datalake"]?.qtd ?? 0) + (kpis.porTipo["on_demand"]?.qtd ?? 0))} sub={`${fmtBrl((kpis.porTipo["datalake"]?.custo ?? 0) + (kpis.porTipo["on_demand"]?.custo ?? 0))} · ${fmtInt(enriched.filter((r) => r.tipo === "cache_local").length)} reaproveitadas do dia`} />
          <KpiCard icon={<DollarSign className="w-4 h-4" />} label="Custo total BRL" value={fmtBrl(kpis.custoTotal)} sub="estimado (tabela Judit)" />
        </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Consultas por dia</CardTitle>
            </CardHeader>
            <CardContent className="h-80">
              {isLoading ? <Skeleton className="h-full" /> : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={perDay}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="dia" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v: number) => fmtInt(v)} />
                    <Legend />
                    <Bar dataKey="com_anexos" name="Com anexos" stackId="a" fill="#f59e0b" />
                    <Bar dataKey="on_demand" name="On demand" stackId="a" fill="#8b5cf6" />
                    <Bar dataKey="datalake" name="Datalake" stackId="a" fill="#60a5fa" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          </div>
          </TabsContent>
          <TabsContent value="acomp">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Acompanhamento Especial por dia</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-32" /> : acompPorDia.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma consulta de Acompanhamento Especial no período.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Dia</TableHead>
                        <TableHead className="text-right">Consultas</TableHead>
                        <TableHead className="text-right">Cobradas</TableHead>
                        <TableHead className="text-right">Custo</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {acompPorDia.map((d) => (
                        <TableRow key={d.dia}>
                          <TableCell>{d.dia.split("-").reverse().join("/")}</TableCell>
                          <TableCell className="text-right">{fmtInt(d.total)}</TableCell>
                          <TableCell className="text-right">{fmtInt(d.cobradas)}</TableCell>
                          <TableCell className="text-right">{fmtBrl(d.custo)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
          </div>
          </TabsContent>
          <TabsContent value="coord">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Consultas por coordenação</CardTitle>
              <p className="text-xs text-muted-foreground">Total do período pela coordenação atual de cada processo.</p>
            </CardHeader>
            <CardContent>
              {isLoading || isLoadingCoordenacoes ? <Skeleton className="h-32" /> : porCoordenacao.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma consulta no período.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Coordenação</TableHead>
                        <TableHead className="text-right">Consultas</TableHead>
                        <TableHead className="text-right">Cobradas</TableHead>
                        <TableHead className="text-right">Custo</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {porCoordenacao.map((item) => (
                        <TableRow key={item.coordenacao}>
                          <TableCell>{item.coordenacao}</TableCell>
                          <TableCell className="text-right">{fmtInt(item.total)}</TableCell>
                          <TableCell className="text-right">{fmtInt(item.cobradas)}</TableCell>
                          <TableCell className="text-right">{fmtBrl(item.custo)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
          </div>
          </TabsContent>
          <TabsContent value="usuarios" className="space-y-4">
            <Tabs defaultValue="top-usuarios" className="space-y-4">
              <TabsList className="h-auto flex-wrap justify-start">
                <TabsTrigger value="top-usuarios">Top usuários</TabsTrigger>
                <TabsTrigger value="top-telas">Top telas</TabsTrigger>
              </TabsList>
              <TabsContent value="top-usuarios">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Top usuários (BRL)</CardTitle>
                  </CardHeader>
                  <CardContent className="h-[460px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topUsuarios} layout="vertical" margin={{ left: 40, right: 24 }}>
                        <XAxis type="number" tick={{ fontSize: 12 }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={220} />
                        <Tooltip formatter={(v: number, _name: string, item: any) => [`${fmtBrl(v)} · ${fmtInt(item?.payload?.qtd ?? 0)} consultas cobradas`, "Custo"]} />
                        <Bar dataKey="custo" fill="#10b981" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="top-telas">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Top telas (BRL)</CardTitle>
                  </CardHeader>
                  <CardContent className="h-[460px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topTelas} layout="vertical" margin={{ left: 40, right: 24 }}>
                        <XAxis type="number" tick={{ fontSize: 12 }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={260} />
                        <Tooltip formatter={(v: number, _name: string, item: any) => [`${fmtBrl(v)} · ${fmtInt(item?.payload?.qtd ?? 0)} consultas cobradas`, "Custo"]} />
                        <Bar dataKey="custo" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </TabsContent>
          <TabsContent value="detalhe">
        {/* Tabela detalhada */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Consultas ({fmtInt(filtered.length)})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-8" />
                <Skeleton className="h-8" />
                <Skeleton className="h-8" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-sm">
                Nenhuma consulta Judit no período com esses filtros.
              </div>
            ) : (
              <>
                <div className="rounded-md border overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data/hora</TableHead>
                        <TableHead>Usuário</TableHead>
                        <TableHead>Tela</TableHead>
                        <TableHead>Processo</TableHead>
                        <TableHead>Tribunal</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead className="text-right">Custo BRL</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pagedRows.map((r) => (
                        <TableRow key={r.id} className={r.status !== "sucesso" ? "bg-destructive/5" : ""}>
                          <TableCell className="text-xs whitespace-nowrap">
                            {format(new Date(r.created_at), "dd/MM/yyyy HH:mm:ss")}
                          </TableCell>
                          <TableCell className="text-xs">{r.nome}</TableCell>
                          <TableCell className="text-xs font-mono">{r.origem || "—"}</TableCell>
                          <TableCell className="text-xs font-mono">{r.processo_numero}</TableCell>
                          <TableCell className="text-xs">{r.tribunal || "—"}</TableCell>
                          <TableCell className="text-xs">
                            <Badge variant="outline" className="text-[10px]">
                              {ROTULO_TIPO[r.tipo] ?? r.tipo}{r.superiores ? " · tribunais superiores (+30%)" : ""}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-right font-mono">{fmtBrl(r.custo)}</TableCell>
                          <TableCell>
                            {r.status === "sucesso" ? (
                              <Badge variant="secondary" className="text-[10px]">ok</Badge>
                            ) : (
                              <Badge variant="destructive" className="text-[10px] gap-1">
                                <AlertCircle className="w-3 h-3" /> {r.status}
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-muted-foreground">
                    Página {page + 1} de {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                      Anterior
                    </Button>
                    <Button size="sm" variant="outline" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
                      Próxima
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

          </TabsContent>
        </Tabs>

        <div className="text-[11px] text-muted-foreground leading-relaxed">
          Cobrança estimada com base na tabela Judit vigente: consulta com anexos R$ 3,75; consulta on demand
          e datalake R$ 0,25 cada. Apenas consultas com status "sucesso" são consideradas cobradas — erros
          de API/função ficam visíveis, porém com custo R$ 0,00. Os totais aqui refletem apenas o que o
          sistema conseguiu registrar; para conferência oficial, cruze com a fatura mensal enviada pela Judit.
        </div>
      </div>
    </MainLayout>
  );
}

function KpiCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          {icon}
          {label}
        </div>
        <div className="text-2xl font-semibold mt-1">{value}</div>
        {sub && <div className="text-[11px] text-muted-foreground mt-1">{sub}</div>}
      </CardContent>
    </Card>
  );
}