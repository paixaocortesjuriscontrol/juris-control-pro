import { GrupoPautaBadge } from "@/components/pautas-tst/GrupoPautaBadge";
import { grupoDaPauta } from "@/lib/pautasGrupo";
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { lerPlanilhaPriscila } from "@/lib/importarPlanilhaPriscila";
import { lerPlanilhaTatiana } from "@/lib/importarPlanilhaTatiana";
import { escopoUploadPautas } from "@/lib/escopoUploadPautas";
import { abasDaEquipe, equipeDaRota, MODELOS_EQUIPE, type ModeloEquipe } from "@/lib/planilhaPautas";
import { lerPlanilhaGeral } from "@/lib/importarPlanilhaGeral";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SlidersHorizontal, Upload } from "lucide-react";
import { Plus, Loader2, Trash2, Download, Gavel, Monitor, Users, AlertCircle, ChevronLeft, ChevronRight, Lightbulb, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PautaTst, PautaTstInsert } from "@/hooks/usePautasTst";
import { PautasTstForm } from "@/components/pautas-tst/PautasTstForm";
import { PautasFaltantesDialog } from "@/components/pautas-tst/PautasFaltantesDialog";
import { PautasTstImport } from "@/components/pautas-tst/PautasTstImport";
import { PlanilhaPautas, type AtualizacaoPauta } from "@/components/pautas-tst/PlanilhaPautas";
import { exportarPautasFaltantes, exportarPautas, nomeAbaSemana, segundaDaSemana } from "@/lib/pautasSemanaExport";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { carregarMembrosRenata, importarProcessoDaPauta } from "@/lib/pautasAcoes";
import { RefreshCw, FolderInput, FolderCheck, X, ShieldAlert, UserPlus, UserMinus, AlertTriangle } from "lucide-react";

const COORD_RENATA = "b0f690ad-68da-43d7-af5f-9adafeab3fd5";
const PRIMEIRA_SEMANA = "2026-02-02";
const numSemana = (ini: string) => {
  const base = new Date(PRIMEIRA_SEMANA + "T12:00:00").getTime();
  const n = Math.round((new Date(ini + "T12:00:00").getTime() - base) / (7 * 864e5)) + 1;
  return n > 0 ? n : 1;
};
const hojeIso = () => new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
const br = (iso?: string | null) => (iso ? iso.split("-").reverse().join("/") : "—");
const addDias = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const fmtCnj = (d: string) => `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16)}`;

async function fetchAll<T>(build: (from: number, to: number) => any): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build(from, from + 999);
    if (error) throw error;
    out.push(...((data as T[]) || []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

function corDecisao(d?: string | null) {
  const s = (d || "").toUpperCase();
  if (!s) return "bg-muted text-muted-foreground";
  if (/NAO PROVIDO|NÃO PROVIDO|NEGADO|NAO CONHEC|NÃO CONHEC/.test(s)) return "bg-destructive/15 text-destructive";
  if (/PROVIDO|CONHECIDO|FAVOR/.test(s)) return "bg-primary/15 text-primary";
  if (/ADIAD|RETIRAD|VISTA/.test(s)) return "bg-accent text-accent-foreground";
  return "bg-secondary text-secondary-foreground";
}

const MESES_NOME = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const fimDoMes = (m: string) => { const [y, mm] = m.split("-").map(Number); return new Date(Date.UTC(y, mm, 0)).toISOString().slice(0, 10); };

export default function PautasTstRota() {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  if (pathname.startsWith("/pautas-julgamento") && params.get("modelo") === "priscila") return <Navigate to="/prazos-tst?equipe=priscila" replace />;
  return <PautasTstPage />;
}

function PautasTstPage() {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const equipe = equipeDaRota(pathname, params);
  const nomeEquipe = equipe === "priscila" ? "da equipe da Dra. Priscila" : equipe === "tatiana" ? "da equipe da Dra. Tatiana" : "Pautas de julgamento";
  const tituloTela = equipe === "geral" ? "Pautas de Julgamento TST" : "Prazos TST";
  const [meses, setMeses] = useState<string[]>([]);
  const [mes, setMes] = useState<string>(hojeIso().slice(0, 7));
  const [importandoPlanilha, setImportandoPlanilha] = useState(false);
  const [confirmPlanilha, setConfirmPlanilha] = useState<{ linhas: Awaited<ReturnType<typeof lerPlanilhaPriscila>>; porAba: Record<string, number>; atual: number; equipe: ModeloEquipe; anos?: number[] } | null>(null);
  const arquivoPlanilha = useRef<HTMLInputElement>(null);
  const [semanas, setSemanas] = useState<{ ini: string; aba: string | null }[]>([]);
  const [semana, setSemana] = useState<string>(segundaDaSemana(hojeIso()));
  const [dados, setDados] = useState<PautaTst[]>([]);
  const [distMap, setDistMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState<PautaTst | null>(null);
  const [novo, setNovo] = useState<Partial<PautaTst> | null>(null);
  const [busca, setBusca] = useState("");
  const [fRelator, setFRelator] = useState("__all__");
  const [fOrgao, setFOrgao] = useState("__all__");
  const [fAdv, setFAdv] = useState("__all__");
  const [fDecisao, setFDecisao] = useState("__all__");
  const [sugestoes, setSugestoes] = useState<{ processo: string; data: string | null; benner: any }[]>([]);
  const [exportOpen, setExportOpen] = useState(false);
  const [expIni, setExpIni] = useState("");
  const [expFim, setExpFim] = useState("");
  const [exportando, setExportando] = useState(false);
  const [fModal, setFModal] = useState("__all__");
  const [fCardModal, setFCardModal] = useState("__all__");
  const [fGrupo, setFGrupo] = useState("__all__");
  const [fResp, setFResp] = useState("__all__");
  const [fSit, setFSit] = useState("__all__");
  const [fCad, setFCad] = useState("__all__");
  const [dIni, setDIni] = useState("");
  const [dFim, setDFim] = useState("");
  const [membros, setMembros] = useState<{ id: string; nome: string }[]>([]);
  const [respMap, setRespMap] = useState<Record<string, string[]>>({});
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [buscandoAuto, setBuscandoAuto] = useState(false);
  const [foraIntervalo, setForaIntervalo] = useState<string[]>([]);
  const [reorganizando, setReorganizando] = useState(false);
  const [pautaParaExcluir, setPautaParaExcluir] = useState<PautaTst | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [emLote, setEmLote] = useState(false);
  const [acesso, setAcesso] = useState<boolean | null>(null);
  const [soNovas, setSoNovas] = useState(false);
  const [autoInfo, setAutoInfo] = useState<{ n: number; ult: string | null }>({ n: 0, ult: null });
  const [dispensado, setDispensado] = useState<string | null>(() => localStorage.getItem("pautas_auto_dispensado"));
  const carregarAutoInfo = useCallback(async () => {
    const { count } = await supabase.from("pautas_tst" as any).select("id", { count: "exact", head: true }).eq("planilha_equipe", equipe).eq("origem", "djen_auto").eq("status_avaliacao", "a_avaliar");
    const { data } = await supabase.from("pautas_tst" as any).select("created_at").eq("planilha_equipe", equipe).eq("origem", "djen_auto").eq("status_avaliacao", "a_avaliar").order("created_at", { ascending: false }).limit(1);
    setAutoInfo({ n: count || 0, ult: (data as any[])?.[0]?.created_at || null });
  }, [equipe]);
  useEffect(() => { carregarAutoInfo(); }, [carregarAutoInfo]);
  const { user } = useAuth();
  const { isAdmin, isAssistenteGeral, loading: roleLoading } = useUserRole() as any;

  useEffect(() => {
    if (!user?.id || roleLoading) return;
    if (isAdmin || isAssistenteGeral) { setAcesso(true); return; }
    const sb: any = supabase;
    sb.from("membros_coordenacao").select("id").eq("usuario_id", user.id).eq("coordenacao_id", COORD_RENATA).limit(1)
      .then(({ data }: any) => setAcesso(!!data?.length));
  }, [user?.id, isAdmin, isAssistenteGeral, roleLoading]);
  useEffect(() => { carregarMembrosRenata().then(setMembros); }, []);

  const carregarSemanas = useCallback(async () => {
    const rows = await fetchAll<{ semana_inicio: string | null; aba_origem: string | null }>((a, b) =>
      supabase.from("pautas_tst" as any).select("semana_inicio, aba_origem").eq("planilha_equipe", equipe).not("semana_inicio", "is", null).range(a, b),
    );
    const map = new Map<string, string | null>();
    rows.forEach((r) => r.semana_inicio && !map.has(r.semana_inicio) && map.set(r.semana_inicio, r.aba_origem));
    const atual = segundaDaSemana(hojeIso());
    if (!map.has(atual)) map.set(atual, null);
    setSemanas([...map.entries()].map(([ini, aba]) => ({
      ini,
      aba: nomeAbaSemana(ini, numSemana(ini)),
    })).sort((x, y) => y.ini.localeCompare(x.ini)));
  }, [equipe]);

  const carregarMeses = useCallback(async () => {
    const rows = await fetchAll<{ data_publicacao: string | null }>((a, b) =>
      supabase.from("pautas_tst" as any).select("data_publicacao").eq("planilha_equipe", "priscila").eq("aba_planilha", "prazos").not("data_publicacao", "is", null).range(a, b),
    );
    const lista = [...new Set(rows.map((r) => (r.data_publicacao as string).slice(0, 7)))].sort((x, y) => y.localeCompare(x));
    setMeses(lista);
    if (lista.length) setMes((m) => (lista.includes(m) ? m : lista[0]));
  }, []);

  const carregarSemana = useCallback(async () => {
    setLoading(true);
    if (equipe === "priscila") {
      try {
        const ini = `${mes}-01`, fim = fimDoMes(mes);
        const rows = await fetchAll<PautaTst>((a, b) => soNovas
          ? supabase.from("pautas_tst" as any).select("*").eq("planilha_equipe", "priscila").eq("origem", "djen_auto").eq("status_avaliacao", "a_avaliar")
            .order("data_publicacao", { ascending: true, nullsFirst: false }).range(a, b)
          : supabase.from("pautas_tst" as any).select("*").eq("planilha_equipe", "priscila")
            .or(`aba_planilha.neq.prazos,and(data_publicacao.gte.${ini},data_publicacao.lte.${fim})`)
            .order("data_publicacao", { ascending: true, nullsFirst: false }).order("created_at").order("id").range(a, b),
        );
        setDados(rows); setSel(new Set()); setForaIntervalo([]); setSugestoes([]);
      } catch (e: any) { toast.error("Erro ao carregar a planilha da equipe: " + e.message); }
      setLoading(false);
      return;
    }
    try {
      const fim = addDias(semana, 6);
      const rows = await fetchAll<PautaTst>((a, b) => soNovas
        ? supabase.from("pautas_tst" as any).select("*").eq("planilha_equipe", equipe).eq("origem", "djen_auto").eq("status_avaliacao", "a_avaliar")
          .order("data_julgamento", { ascending: true, nullsFirst: false }).range(a, b)
        : supabase
          .from("pautas_tst" as any)
          .select("*")
          .eq("planilha_equipe", equipe)
          .or(`semana_inicio.eq.${semana},and(semana_inicio.is.null,data_julgamento.gte.${semana},data_julgamento.lte.${fim})`)
          .order("data_julgamento", { ascending: true, nullsFirst: false })
          .order("horario", { ascending: true })
          .range(a, b),
      );
      setDados(rows);
      setSel(new Set());
      setForaIntervalo(rows.filter((r) => r.data_julgamento && (r.data_julgamento < semana || r.data_julgamento > fim)).map((r) => r.id));
      setLoading(false);
      const ids = rows.map((r) => r.id);
      const bids = Array.from(new Set(rows.map((r: any) => r.dados_benner_id).filter(Boolean))) as string[];
      const lotes = <T,>(arr: T[], n: number) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
      const pResp = Promise.all(lotes(ids, 300).map((l) => supabase.from("pautas_tst_responsaveis" as any).select("pauta_id, user_id").in("pauta_id", l)))
        .then((rs) => { const rm: Record<string, string[]> = {}; rs.forEach(({ data }) => ((data as any[]) || []).forEach((x) => { (rm[x.pauta_id] ||= []).push(x.user_id); })); setRespMap(rm); });
      const pDist = Promise.all(lotes(bids, 300).map((l) => supabase.from("dados_benner" as any).select("id, status").in("id", l)))
        .then((rs) => { const bm: Record<string, string> = {}; rs.forEach(({ data }) => ((data as any[]) || []).forEach((x) => { bm[x.id] = x.status || ""; })); setDistMap(bm); });
      const pSug = (async () => {
      // Sugestões: pautas do DEJT publicadas para processos da Distribuição TST e ainda sem pauta cadastrada
      const { data: dejt } = await supabase
        .from("publicacoes_djen" as any)
        .select("processo_numero, data_publicacao")
        .eq("fonte", "dejt-pdf")
        .eq("tipo_publicacao", "pauta")
        .gte("data_publicacao", addDias(semana, -10))
        .lte("data_publicacao", fim)
        .limit(1000);
      const jaTem = new Set(rows.map((r) => r.processo_digits || String(r.processo_numero || "").replace(/\D/g, "")));
      const cand = new Map<string, string | null>();
      ((dejt as any[]) || []).forEach((p) => {
        const d = String(p.processo_numero || "").replace(/\D/g, "");
        if (d.length === 20 && !jaTem.has(d) && !cand.has(d)) cand.set(d, p.data_publicacao);
      });
      const lista = [...cand.keys()];
      const sug: { processo: string; data: string | null; benner: any }[] = [];
      for (let i = 0; i < lista.length; i += 100) {
        const { data: bs } = await supabase
          .from("dados_benner" as any)
          .select("id, processo, dossie, equipe, reclamante, reclamada, relator, turma, coordenacao_id")
          .in("processo", lista.slice(i, i + 100).map(fmtCnj))
          .not("aba_origem", "is", null);
        ((bs as any[]) || []).forEach((b) => {
          const d = String(b.processo).replace(/\D/g, "");
          if (!sug.some((s) => s.processo === d)) sug.push({ processo: d, data: cand.get(d) || null, benner: b });
        });
      }
      setSugestoes(sug);
      })();
      Promise.all([pResp, pDist, pSug]).catch((e: any) => console.warn("Pautas: dados complementares", e));
    } catch (e: any) {
      toast.error("Erro ao carregar pautas: " + e.message);
    }
    setLoading(false);
    carregarAutoInfo();
  }, [semana, soNovas, carregarAutoInfo, equipe, mes]);
  useEffect(() => { setSoNovas(false); if (equipe === "priscila") carregarMeses(); }, [equipe, carregarMeses]);

  const importarPlanilha = async (file: File) => {
    setImportandoPlanilha(true);
    try {
      const buffer = await file.arrayBuffer();
      const linhas = equipe === "priscila" ? await lerPlanilhaPriscila(buffer) : equipe === "geral" ? await lerPlanilhaGeral(buffer, file.name) : await lerPlanilhaTatiana(buffer, semana, file.name);
      if (!linhas.length) { toast.error(equipe === "priscila" ? "Não encontrei as abas PRAZOS, Memoriais, Dados ou Controle nesta planilha" : "Não encontrei linhas com cabeçalho de processo nas abas da planilha"); return; }
      const porAba = linhas.reduce<Record<string, number>>((m, l) => ({ ...m, [l.aba_planilha]: (m[l.aba_planilha] || 0) + 1 }), {});
      const anos = equipe === "geral" ? [...new Set(linhas.map((l) => String(l.campos.semana_inicio || "").slice(0, 4)).filter(Boolean).map(Number))] : [];
      const { count, error } = await escopoUploadPautas((supabase as any).from("pautas_tst").select("id", { count: "exact", head: true }), equipe, COORD_RENATA, anos);
      if (error) throw error;
      setConfirmPlanilha({ linhas, porAba, atual: count || 0, equipe, anos });
    } catch (e: any) {
      toast.error("Erro ao ler a planilha: " + e.message);
    } finally {
      setImportandoPlanilha(false);
      if (arquivoPlanilha.current) arquivoPlanilha.current.value = "";
    }
  };

  const gravarPlanilha = async () => {
    if (!confirmPlanilha) return;
    const { linhas, equipe: equipeImportacao, anos } = confirmPlanilha;
    setImportandoPlanilha(true);
    try {
      const { error: errDel } = await escopoUploadPautas((supabase as any).from("pautas_tst").delete(), equipeImportacao, COORD_RENATA, anos || []);
      if (errDel) throw errDel;
      for (let i = 0; i < linhas.length; i += 500) {
        const lote = linhas.slice(i, i + 500).map((l) => ({
          ...l.campos, aba_planilha: l.aba_planilha, planilha_equipe: equipeImportacao, origem: "planilha",
          coordenacao_id: COORD_RENATA, cores_celulas: l.cores,
        }));
        const { error } = await supabase.from("pautas_tst" as any).insert(lote);
        if (error) throw new Error(`${error.message} (gravadas ${i} de ${linhas.length})`);
      }
      if (equipeImportacao === "priscila") await carregarMeses();
      else await carregarSemanas();
      await carregarSemana();
      setConfirmPlanilha(null);
      toast.success(`${linhas.length} linha(s) da planilha ${nomeEquipe} gravadas`);
    } catch (e: any) {
      toast.error("Erro ao importar: " + e.message);
    } finally {
      setImportandoPlanilha(false);
      if (arquivoPlanilha.current) arquivoPlanilha.current.value = "";
    }
  };

  useEffect(() => { carregarSemanas(); }, [carregarSemanas]);
  useEffect(() => { carregarSemana(); }, [carregarSemana]);

  const opcoes = (k: keyof PautaTst) => [...new Set(dados.map((d) => (d[k] as string) || "").filter(Boolean))].sort();
  const mMod = (s: string | null) => (s || "").toUpperCase();

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return dados.filter((d) =>
      (fRelator === "__all__" || d.relator === fRelator) &&
      (fOrgao === "__all__" || d.orgao === fOrgao) &&
      (fCardModal === "__all__" || (fCardModal === "virtual" ? /VIRTUAL/.test(mMod(d.modalidade)) : /TELE|PRESENC|HIBRID|HÍBRID/.test(mMod(d.modalidade)))) &&
      (fAdv === "__all__" || d.advogado_interno === fAdv) &&
      (fDecisao === "__all__" || (fDecisao === "__sem__" ? !d.decisao : d.decisao === fDecisao)) &&
      (fModal === "__all__" || d.modalidade === fModal) &&
      (fGrupo === "__all__" || (grupoDaPauta(d.equipe, d.processo_numero) ?? "__sem__") === fGrupo) &&
      (fResp === "__all__" || (fResp === "__sem__" ? !(respMap[d.id]?.length) : respMap[d.id]?.includes(fResp))) &&
      (fSit === "__all__" || ((d as any).status_avaliacao || "avaliada") === fSit) &&
      (fCad === "__all__" || (fCad === "sim" ? !!d.processo_id : !d.processo_id)) &&
      (!dIni || (d.data_julgamento || "") >= dIni) &&
      (!dFim || (d.data_julgamento || "9999") <= dFim) &&
      (!q || [d.processo_numero, d.dossie, d.reclamante, d.reclamada, d.relator].some((v) => String(v || "").toLowerCase().includes(q))),
    );
  }, [dados, busca, fRelator, fOrgao, fAdv, fDecisao, fModal, fCardModal, fGrupo, fResp, fSit, fCad, dIni, dFim, respMap]);

  const [painelOpcoes, setPainelOpcoes] = useState(false);
  const filtrosAtivos = [fRelator, fOrgao, fAdv, fDecisao, fGrupo, fModal, fResp, fSit, fCad].filter((v) => v !== "__all__").length + (busca ? 1 : 0) + (dIni || dFim ? 1 : 0);
  const limparFiltros = () => {
    setBusca(""); setFRelator("__all__"); setFOrgao("__all__"); setFAdv("__all__"); setFDecisao("__all__"); setFGrupo("__all__");
    setFModal("__all__"); setFResp("__all__"); setFSit("__all__"); setFCad("__all__"); setDIni(""); setDFim("");
  };

  const salvarCampo = async (id: string, campo: string, valor: any) => {
    const { data, error } = await supabase.from("pautas_tst" as any).update({ [campo]: valor }).eq("id", id).select("id");
    if (error || !data?.length) { toast.error("Erro ao salvar: " + (error?.message || "sem permissão")); return false; }
    setDados((prev) => prev.map((p) => (p.id === id ? ({ ...p, [campo]: valor } as any) : p)));
    return true;
  };

  const salvarLote = async (atualizacoes: AtualizacaoPauta[]) => {
    let falhas = 0;
    const ok: AtualizacaoPauta[] = [];
    for (let i = 0; i < atualizacoes.length; i += 20) {
      const lote = atualizacoes.slice(i, i + 20);
      const res = await Promise.all(lote.map((u) => supabase.from("pautas_tst" as any).update(u.campos).eq("id", u.id).select("id")));
      res.forEach((r, j) => { if (r.error || !r.data?.length) falhas++; else ok.push(lote[j]); });
    }
    if (ok.length) {
      const mapa = new Map(ok.map((u) => [u.id, u.campos]));
      setDados((prev) => prev.map((p) => (mapa.has(p.id) ? ({ ...p, ...mapa.get(p.id) } as PautaTst) : p)));
    }
    if (falhas) toast.error(`${falhas} linha(s) não foram salvas. Confira sua permissão e tente de novo.`);
    return falhas === 0;
  };

  const buscarAgora = async () => {
    setBuscandoAuto(true);
    const { data, error } = await supabase.rpc("buscar_pautas_tst_agora" as any);
    setBuscandoAuto(false);
    if (error) return toast.error(error.message);
    toast.success(`${data || 0} pauta(s) nova(s) separada(s) das publicações`);
    await Promise.all([carregarSemanas(), carregarSemana()]);
  };

  const reorganizarFora = async () => {
    if (!foraIntervalo.length) return;
    setReorganizando(true);
    try {
      const alvos = dados.filter((d) => foraIntervalo.includes(d.id) && d.data_julgamento);
      for (const p of alvos) {
        const { data, error } = await supabase
          .from("pautas_tst" as any)
          .update({ semana_inicio: segundaDaSemana(p.data_julgamento as string) })
          .eq("id", p.id)
          .select("id");
        if (error || !data?.length) throw new Error(error?.message || "sem permissão para reorganizar");
      }
      toast.success(`${alvos.length} pauta(s) movida(s) para a semana correta`);
      setForaIntervalo([]);
      await Promise.all([carregarSemanas(), carregarSemana()]);
    } catch (e: any) {
      toast.error("Erro ao reorganizar: " + e.message);
    }
    setReorganizando(false);
  };

  const atribuirLote = async (uid: string) => {
    const ids = [...sel].filter((id) => !respMap[id]?.includes(uid));
    if (!ids.length) return toast.info("Já atribuído");
    const { error } = await supabase.from("pautas_tst_responsaveis" as any).insert(ids.map((pauta_id) => ({ pauta_id, user_id: uid })));
    if (error) return toast.error(error.message);
    toast.success(`Responsável atribuído a ${ids.length} pauta(s)`);
    await carregarSemana();
  };

  const removerLote = async (uid: string) => {
    const ids = [...sel].filter((id) => respMap[id]?.includes(uid));
    if (!ids.length) return toast.info("Nenhuma das selecionadas tem esse responsável");
    const { data, error } = await supabase
      .from("pautas_tst_responsaveis" as any).delete().in("pauta_id", ids).eq("user_id", uid).select("id");
    if (error || !data?.length) return toast.error("Erro ao retirar: " + (error?.message || "sem permissão"));
    toast.success(`Responsável retirado de ${data.length} pauta(s)`);
    await carregarSemana();
  };

  const alternarResponsavel = async (pautaId: string, uid: string, atribuido: boolean) => {
    const atual = respMap[pautaId] || [];
    const novo = atribuido ? atual.filter((x) => x !== uid) : [...atual, uid];
    setRespMap((p) => ({ ...p, [pautaId]: novo }));
    const q = atribuido
      ? supabase.from("pautas_tst_responsaveis" as any).delete().eq("pauta_id", pautaId).eq("user_id", uid).select("id")
      : supabase.from("pautas_tst_responsaveis" as any).insert({ pauta_id: pautaId, user_id: uid }).select("id");
    const { data, error } = await q;
    if (error || !data?.length) {
      setRespMap((p) => ({ ...p, [pautaId]: atual }));
      toast.error("Erro ao atualizar responsável: " + ((error as any)?.message || "sem permissão"));
    }
  };

  const importarLote = async () => {
    const alvo = dados.filter((d) => sel.has(d.id) && !d.processo_id);
    if (!alvo.length) return toast.info("Todas as selecionadas já estão em Processos e Casos");
    setEmLote(true);
    let novos = 0, ligados = 0, falhas = 0;
    for (const p of alvo) {
      try { const r = await importarProcessoDaPauta(p); r.novo ? novos++ : ligados++; } catch { falhas++; }
    }
    setEmLote(false);
    toast.success(`${novos} cadastrado(s) com Judit, ${ligados} ligado(s) a fichas existentes${falhas ? `, ${falhas} com erro` : ""}`);
    await carregarSemana();
  };

  const stats = useMemo(() => {
    const m = (s: string | null) => (s || "").toUpperCase();
    return {
      total: dados.length,
      virtual: dados.filter((d) => /VIRTUAL/.test(m(d.modalidade))).length,
      presencial: dados.filter((d) => /TELE|PRESENC|HIBRID|HÍBRID/.test(m(d.modalidade))).length,
      semDecisao: dados.filter((d) => !d.decisao).length,
      aAvaliar: dados.filter((d) => (d as any).status_avaliacao === "a_avaliar").length,
    };
  }, [dados]);

  const abaAtual = semanas.find((s) => s.ini === semana)?.aba || nomeAbaSemana(semana, numSemana(semana));
  // Pautas de Julgamento TST: uma planilha por ano, como os arquivos 2026, 2027...
  const anoSel = semana.slice(0, 4);
  const anosDisp = [...new Set([...semanas.map((s) => s.ini.slice(0, 4)), anoSel])].sort((x, y) => y.localeCompare(x));
  const semanasVis = equipe === "geral" ? semanas.filter((s) => s.ini.startsWith(anoSel)) : semanas;
  const trocarAno = (a: string) => { const ws = semanas.filter((s) => s.ini.startsWith(a)); if (ws.length) setSemana(ws[ws.length - 1].ini); };
  const idx = semanasVis.findIndex((s) => s.ini === semana);

  const salvar = async (dado: PautaTstInsert, id?: string) => {
    const payload: any = { ...dado };
    if (!id) {
      payload.semana_inicio = payload.semana_inicio || (payload.data_julgamento ? segundaDaSemana(payload.data_julgamento) : semana);
      payload.aba_origem = payload.aba_origem || abaAtual;
      payload.coordenacao_id = payload.coordenacao_id || COORD_RENATA;
      payload.planilha_equipe = payload.planilha_equipe || equipe;
    }
    const q = id
      ? supabase.from("pautas_tst" as any).update(payload).eq("id", id).select("id")
      : supabase.from("pautas_tst" as any).insert(payload).select("id");
    const { data, error } = await q;
    if (error || !data || (data as any[]).length === 0) {
      toast.error("Erro ao salvar: " + (error?.message || "sem permissão"));
      return false;
    }
    toast.success(id ? "Pauta atualizada" : "Pauta cadastrada");
    await Promise.all([carregarSemana(), carregarSemanas()]);
    return true;
  };

  const confirmarExclusao = async () => {
    const pauta = pautaParaExcluir;
    if (!pauta) return;
    setExcluindo(true);
    const { error } = await supabase.from("pautas_tst" as any).delete().eq("id", pauta.id);
    setExcluindo(false);
    if (error) return toast.error(error.message);
    setPautaParaExcluir(null);
    toast.success("Pauta excluída");
    await carregarSemana();
  };

  const [completando, setCompletando] = useState(false);
  const completarSemana = async () => {
    setCompletando(true);
    const { data, error } = await (supabase as any).rpc("pautas_completar_periodo", { _de: semana, _ate: addDias(semana, 6) });
    setCompletando(false);
    if (error) return toast.error(error.message);
    toast.success(`${data ?? 0} pauta(s) conferida(s) com a Distribuição TST`);
    await carregarSemana();
  };
  const exportarFaltantes = async () => {
    const ids = [...new Set(dados.map((p: any) => p.dados_benner_id).filter(Boolean))] as string[];
    const cent: Record<string, string> = {};
    for (let i = 0; i < ids.length; i += 300) {
      const { data } = await supabase.from("dados_benner" as any).select("id, centralizador").in("id", ids.slice(i, i + 300));
      ((data as any[]) || []).forEach((b) => { if (b.centralizador) cent[b.id] = b.centralizador; });
    }
    const n = await exportarPautasFaltantes(dados.map((p: any) => ({ ...p, centralizador: cent[p.dados_benner_id] ?? null })),
      `PAUTA_DE_JULGAMENTO_dados_faltantes_${abaAtual.replace(/[^\w.-]+/g, "_")}.xlsx`);
    if (!n) toast.success("Nenhuma pauta da semana com dossiê, equipe ou advogado interno faltando");
  };

  const exportarSemana = () => {
    if (!dados.length) return toast.error("Nenhuma pauta nesta semana");
    exportarPautas([{ aba: abaAtual.slice(0, 31), pautas: dados }], `Pautas_de_julgamento_${abaAtual.replace(/[^\w.-]+/g, "_")}.xlsx`);
  };

  const exportarPeriodo = async () => {
    if (!expIni || !expFim) return toast.error("Informe o período");
    setExportando(true);
    try {
      const ini = segundaDaSemana(expIni), fim = segundaDaSemana(expFim);
      const rows = await fetchAll<PautaTst>((a, b) =>
        supabase.from("pautas_tst" as any).select("*").eq("planilha_equipe", equipe).gte("semana_inicio", ini).lte("semana_inicio", fim).order("semana_inicio").range(a, b),
      );
      const grupos = new Map<string, PautaTst[]>();
      rows.forEach((r) => {
        const k = r.semana_inicio as string;
        grupos.set(k, [...(grupos.get(k) || []), r]);
      });
      if (!grupos.size) { toast.error("Nenhuma pauta no período"); return; }
      const usados = new Set<string>();
      exportarPautas(
        [...grupos.entries()].sort().map(([k, p]) => {
          let aba = (p.find((x) => x.aba_origem && /\d+\. \d{2}\.\d{2} a/.test(x.aba_origem))?.aba_origem || nomeAbaSemana(k, 1)).slice(0, 31);
          while (usados.has(aba)) aba = (aba + "_").slice(-31);
          usados.add(aba);
          return { aba, pautas: p };
        }),
        `Pautas_de_julgamento_${br(expIni).replace(/\//g, "-")}_a_${br(expFim).replace(/\//g, "-")}.xlsx`,
      );
      setExportOpen(false);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setExportando(false);
    }
  };

  const confirmarSugestao = (s: { processo: string; data: string | null; benner: any }) => {
    setNovo({
      processo_numero: fmtCnj(s.processo),
      dossie: s.benner.dossie, equipe: s.benner.equipe, reclamante: s.benner.reclamante,
      reclamada: s.benner.reclamada, relator: s.benner.relator, orgao: s.benner.turma,
      dados_benner_id: s.benner.id,
    });
  };

  const formAberto = editando || novo;

  return (
    <MainLayout title={tituloTela}>
      {acesso && formAberto && (
          <PautasTstForm
            dado={(editando || (novo as PautaTst)) ?? null}
            subtitulo={abaAtual}
            onSave={(d) => salvar(d, editando?.id)}
            onSaveField={salvarCampo}
            onCancel={() => { setEditando(null); setNovo(null); carregarSemana(); }}
          />
      )}

      {acesso === false && (
        <div className="py-20 text-center text-muted-foreground space-y-2">
          <ShieldAlert className="w-10 h-10 mx-auto" />
          <div className="font-medium text-foreground">Sem acesso</div>
          <div className="text-sm">Esta tela é exclusiva da Coordenação Dra. Renata Oficial.</div>
        </div>
      )}
      {acesso && !formAberto && (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2"><Gavel className="w-5 h-5 text-primary" /> {tituloTela}</h1>
          {equipe !== "geral" && (
            <Select value={equipe} onValueChange={(v) => setParams((p) => { const n = new URLSearchParams(p); n.set("equipe", v); n.delete("aba"); return n; }, { replace: true })}>
              <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
              <SelectContent>{MODELOS_EQUIPE.map((m) => <SelectItem key={m.id} value={m.id}>{m.titulo}</SelectItem>)}</SelectContent>
            </Select>
          )}
          {equipe === "priscila" ? (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" disabled={meses.indexOf(mes) < 0 || meses.indexOf(mes) >= meses.length - 1} onClick={() => setMes(meses[meses.indexOf(mes) + 1])}><ChevronLeft className="w-4 h-4" /></Button>
            <Select value={mes} onValueChange={setMes}>
              <SelectTrigger className="w-56" title="Mês da publicação (aba PRAZOS 2026)"><SelectValue placeholder="Mês" /></SelectTrigger>
              <SelectContent className="max-h-80">
                {(meses.includes(mes) ? meses : [mes, ...meses]).map((m) => (
                  <SelectItem key={m} value={m}>{`${MESES_NOME[Number(m.slice(5)) - 1]}/${m.slice(0, 4)}`}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" disabled={meses.indexOf(mes) <= 0} onClick={() => setMes(meses[meses.indexOf(mes) - 1])}><ChevronRight className="w-4 h-4" /></Button>
          </div>
          ) : (
          <div className="flex items-center gap-2">
            {equipe === "geral" && (
              <Select value={anoSel} onValueChange={trocarAno}>
                <SelectTrigger className="w-28" title="Ano da planilha"><SelectValue /></SelectTrigger>
                <SelectContent>{anosDisp.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
              </Select>
            )}
            <Button variant="outline" size="icon" disabled={idx < 0 || idx >= semanasVis.length - 1} onClick={() => setSemana(semanasVis[idx + 1].ini)}><ChevronLeft className="w-4 h-4" /></Button>
            <Select value={semana} onValueChange={setSemana}>
              <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-80">
                {semanasVis.map((s) => (
                  <SelectItem key={s.ini} value={s.ini}>{s.aba || `Semana de ${br(s.ini)}`}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" disabled={idx <= 0} onClick={() => setSemana(semanasVis[idx - 1].ini)}><ChevronRight className="w-4 h-4" /></Button>
          </div>
          )}
            <input ref={arquivoPlanilha} type="file" accept=".xlsx,.xlsm" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importarPlanilha(f); }} />
            <Button variant="outline" disabled={importandoPlanilha} onClick={() => arquivoPlanilha.current?.click()}>
              {importandoPlanilha ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />} {equipe === "geral" ? "Atualizar com a planilha" : "Atualizar com a planilha da equipe"}
            </Button>
            <Button variant={soNovas ? "default" : "outline"} onClick={() => setSoNovas((v) => !v)} title="Pautas encontradas pelo sistema (DJEN) aguardando avaliação">
              <Lightbulb className="w-4 h-4 mr-2" /> {soNovas ? (equipe === "priscila" ? "Voltar para o mês" : "Voltar para a semana") : `Pautas encontradas pelo sistema (${autoInfo.n})`}
            </Button>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{filtrados.length} de {dados.length}</span>
            <Button onClick={() => setPainelOpcoes(true)}>
              <SlidersHorizontal className="w-4 h-4 mr-2" /> Filtros e Opções
              {(filtrosAtivos + (autoInfo.n > 0 ? 1 : 0) + (foraIntervalo.length > 0 ? 1 : 0)) > 0 && (
                <Badge variant="secondary" className="ml-2">{filtrosAtivos > 0 ? `${filtrosAtivos} filtro(s)` : "avisos"}</Badge>
              )}
            </Button>
          </div>
        </div>
        <Sheet open={!!confirmPlanilha} onOpenChange={(v) => { if (!v && !importandoPlanilha) setConfirmPlanilha(null); }}>
          <SheetContent side="right" className="w-full sm:max-w-md flex flex-col">
            <SheetHeader><SheetTitle>Atualizar planilha {nomeEquipe}</SheetTitle></SheetHeader>
            {confirmPlanilha && (
              <div className="flex-1 overflow-y-auto space-y-4 py-4 text-sm">
                <p>Linhas encontradas na planilha:</p>
                <div className="rounded-md border divide-y">
                  {abasDaEquipe(confirmPlanilha.equipe).map(({ id, titulo }) => (
                    <div key={id} className="flex justify-between px-3 py-2"><span>{titulo}</span><strong>{confirmPlanilha.porAba[id] || 0}</strong></div>
                  ))}
                  <div className="flex justify-between px-3 py-2 bg-muted/50"><span>Total</span><strong>{confirmPlanilha.linhas.length}</strong></div>
                </div>
                <p className="text-muted-foreground">
                  {confirmPlanilha.atual > 0
                    ? <>Elas vão substituir as <strong>{confirmPlanilha.atual}</strong> linha(s) que a equipe tem hoje no sistema.</>
                    : <>A equipe ainda não tem linhas no sistema; todas serão incluídas.</>}
                </p>
                <p className="text-muted-foreground">Somente as linhas carregadas por planilha desta equipe serão substituídas. As pautas vindas do DJEN e os dados da outra equipe serão preservados.</p>
                {!!confirmPlanilha.anos?.length && <p className="text-muted-foreground">Ano da planilha: <strong>{confirmPlanilha.anos.join(", ")}</strong>. Só as semanas deste ano serão substituídas; os outros anos ficam como estão.</p>}
                {confirmPlanilha.equipe !== "priscila" && <p className="text-muted-foreground">As linhas são organizadas pela semana da aba ou pela data de julgamento, FATAL ou PUB, nesta ordem. Sem essas datas, ficam na semana selecionada.</p>}
              </div>
            )}
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button variant="outline" disabled={importandoPlanilha} onClick={() => setConfirmPlanilha(null)}>Cancelar</Button>
              <Button disabled={importandoPlanilha} onClick={gravarPlanilha}>
                {importandoPlanilha && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Gravar planilha
              </Button>
            </div>
          </SheetContent>
        </Sheet>
        <Sheet open={painelOpcoes} onOpenChange={setPainelOpcoes}>
          <SheetContent side="top" className="max-h-[90vh] overflow-y-auto">
            <SheetHeader className="mb-4"><SheetTitle>Filtros e Opções</SheetTitle></SheetHeader>
            <div className="space-y-5 max-w-[1600px] mx-auto">
        {autoInfo.n > 0 && (soNovas || dispensado !== autoInfo.ult) && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
            <Lightbulb className="w-5 h-5 text-primary shrink-0" />
            <div className="flex-1 text-foreground">
              <strong>{autoInfo.n} {autoInfo.n === 1 ? "pauta encontrada" : "pautas encontradas"} automaticamente pelo DJEN</strong> aguardando avaliação
              {autoInfo.ult && <> (última busca em {new Date(autoInfo.ult).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })})</>}
            </div>
            <Button size="sm" variant={soNovas ? "outline" : "default"} onClick={() => setSoNovas((v) => !v)}>{soNovas ? (equipe === "priscila" ? "Voltar para o mês" : "Voltar para a semana") : "Ver pautas novas"}</Button>
            {!soNovas && <Button size="sm" variant="ghost" onClick={() => { localStorage.setItem("pautas_auto_dispensado", autoInfo.ult || ""); setDispensado(autoInfo.ult); }}>Dispensar</Button>}
          </div>
        )}
        <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2"><Gavel className="w-6 h-6 text-primary" /> {tituloTela}</h1>
            <p className="text-sm text-muted-foreground">Planilha semanal enviada ao Santander — Coordenação Dra. Renata Oficial</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="icon" disabled={idx < 0 || idx >= semanasVis.length - 1} onClick={() => setSemana(semanasVis[idx + 1].ini)}><ChevronLeft className="w-4 h-4" /></Button>
            <Select value={semana} onValueChange={setSemana}>
              <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-80">
                {semanasVis.map((s) => (
                  <SelectItem key={s.ini} value={s.ini}>{s.aba || `Semana de ${br(s.ini)}`}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" disabled={idx <= 0} onClick={() => setSemana(semanasVis[idx - 1].ini)}><ChevronRight className="w-4 h-4" /></Button>
            <Button variant="outline" onClick={exportarSemana}><Download className="w-4 h-4 mr-2" /> Exportar semana</Button>
            <Button variant="outline" onClick={() => setExportOpen(true)}><Download className="w-4 h-4 mr-2" /> Exportar período</Button>
            <Button variant="outline" onClick={completarSemana} disabled={completando}>{completando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null} Completar pela Distribuição TST</Button>
            <PautasFaltantesDialog onImported={() => { carregarSemana(); }} />
            <Button variant="outline" onClick={buscarAgora} disabled={buscandoAuto}>
              {buscandoAuto ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />} Buscar pautas agora
            </Button>
            <PautasTstImport onImported={() => { carregarSemana(); carregarSemanas(); }} />
            <Button onClick={() => setNovo({ data_julgamento: null })}><Plus className="w-4 h-4 mr-2" /> Nova pauta</Button>
          </div>
        </div>

        {foraIntervalo.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-3">
            <div className="flex items-center gap-2 text-sm text-foreground">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
              <span><strong>{foraIntervalo.length}</strong> pauta(s) desta semana têm data de julgamento fora do intervalo da semana.</span>
            </div>
            <Button size="sm" variant="outline" onClick={reorganizarFora} disabled={reorganizando}>
              {reorganizando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
              Reorganizar para a semana correta
            </Button>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {(() => {
            const cards = [
              { l: "Pautas na semana", v: stats.total, i: Gavel, ativo: fCardModal === "__all__" && fDecisao === "__all__" && fSit === "__all__", acao: () => { setFCardModal("__all__"); setFDecisao("__all__"); setFSit("__all__"); } },
              { l: "Virtual", v: stats.virtual, i: Monitor, ativo: fCardModal === "virtual", acao: () => setFCardModal(fCardModal === "virtual" ? "__all__" : "virtual") },
              { l: "Telepresencial / híbrido", v: stats.presencial, i: Users, ativo: fCardModal === "tele", acao: () => setFCardModal(fCardModal === "tele" ? "__all__" : "tele") },
              { l: "Sem decisão", v: stats.semDecisao, i: AlertCircle, ativo: fDecisao === "__sem__", acao: () => setFDecisao(fDecisao === "__sem__" ? "__all__" : "__sem__") },
              { l: "A avaliar", v: stats.aAvaliar, i: Lightbulb, ativo: fSit === "a_avaliar", acao: () => setFSit(fSit === "a_avaliar" ? "__all__" : "a_avaliar") },
            ];
            return cards.map((c) => (
              <Card
                key={c.l}
                role="button"
                title={c.ativo ? "Clique para remover este filtro" : "Clique para filtrar a lista"}
                className={cn("cursor-pointer transition-colors select-none", c.ativo ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:border-primary/60")}
                onClick={c.acao}
              >
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-muted-foreground">{c.l}</div>
                    <div className="text-2xl font-bold text-foreground">{c.v}</div>
                  </div>
                  <c.i className={cn("w-6 h-6", c.ativo ? "text-primary" : "text-primary/70")} />
                </CardContent>
              </Card>
            ));
          })()}
        </div>

        {sugestoes.length > 0 && (
          <Card className="border-primary/40">
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-2 font-medium text-foreground"><Lightbulb className="w-4 h-4 text-primary" /> Sugestões da semana (pautas do DEJT de processos da Distribuição TST)</div>
              <div className="flex flex-wrap gap-2">
                {sugestoes.map((s) => (
                  <Button key={s.processo} variant="secondary" size="sm" onClick={() => confirmarSugestao(s)}>
                    <Plus className="w-3 h-3 mr-1" /> {fmtCnj(s.processo)} <span className="ml-2 text-xs text-muted-foreground">publ. {br(s.data)}</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-muted-foreground" />
            <Input className="pl-8 w-64" placeholder="Processo, dossiê, reclamante…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          {[
            ["Relator", fRelator, setFRelator, opcoes("relator")],
            ["Órgão", fOrgao, setFOrgao, opcoes("orgao")],
            ["Advogado", fAdv, setFAdv, opcoes("advogado_interno")],
          ].map(([l, v, setV, ops]: any) => (
            <Select key={l} value={v} onValueChange={setV}>
              <SelectTrigger className="w-48"><SelectValue placeholder={l} /></SelectTrigger>
              <SelectContent className="max-h-80">
                <SelectItem value="__all__">{l}: todos</SelectItem>
                {ops.map((o: string) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          ))}
          <Select value={fDecisao} onValueChange={setFDecisao}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value="__all__">Decisão: todas</SelectItem>
              <SelectItem value="__sem__">Sem decisão</SelectItem>
              {opcoes("decisao").map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fGrupo} onValueChange={setFGrupo}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Grupo: todos</SelectItem>
              <SelectItem value="tatiana">Grupo Dra. Tatiana</SelectItem>
              <SelectItem value="renata">Grupo Dra. Renata</SelectItem>
              <SelectItem value="__sem__">Sem grupo</SelectItem>
            </SelectContent>
          </Select>
          <Select value={fModal} onValueChange={setFModal}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Modalidade: todas</SelectItem>
              {opcoes("modalidade").map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fResp} onValueChange={setFResp}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value="__all__">Responsável: todos</SelectItem>
              <SelectItem value="__sem__">Sem responsável</SelectItem>
              {membros.map((m) => <SelectItem key={m.id} value={m.id}>{m.nome}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fSit} onValueChange={setFSit}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Situação: todas</SelectItem>
              <SelectItem value="a_avaliar">A avaliar</SelectItem>
              <SelectItem value="avaliada">Avaliada</SelectItem>
            </SelectContent>
          </Select>
          <Select value={fCad} onValueChange={setFCad}>
            <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Processos e Casos: todos</SelectItem>
              <SelectItem value="sim">Já cadastrado</SelectItem>
              <SelectItem value="nao">Não cadastrado</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            Julgamento <Input type="date" className="w-36" value={dIni} onChange={(e) => setDIni(e.target.value)} /> a
            <Input type="date" className="w-36" value={dFim} onChange={(e) => setDFim(e.target.value)} />
          </div>
          <Button variant="ghost" size="sm" onClick={limparFiltros}><X className="w-4 h-4 mr-1" /> Limpar filtros</Button>
          <span className="text-sm text-muted-foreground ml-auto">{filtrados.length} de {dados.length}</span>
        </div>
            </div>
          </SheetContent>
        </Sheet>

        {sel.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/40 bg-primary/5 p-2">
            <span className="text-sm font-medium">{sel.size} selecionada(s)</span>
            <Select value="" onValueChange={atribuirLote}>
              <SelectTrigger className="w-56 h-8"><UserPlus className="w-4 h-4 mr-1" /><SelectValue placeholder="Atribuir responsável" /></SelectTrigger>
              <SelectContent className="max-h-80">
                {membros.map((m) => <SelectItem key={m.id} value={m.id}>{m.nome}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={importarLote} disabled={emLote}>
              {emLote ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <FolderInput className="w-4 h-4 mr-1" />} Importar processos (Judit)
            </Button>
            <Select value="" onValueChange={removerLote}>
              <SelectTrigger className="w-56 h-8"><UserMinus className="w-4 h-4 mr-1" /><SelectValue placeholder="Retirar responsável" /></SelectTrigger>
              <SelectContent className="max-h-80">
                {membros.map((m) => <SelectItem key={m.id} value={m.id}>{m.nome}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" variant="ghost" onClick={() => setSel(new Set())}>Limpar seleção</Button>
          </div>
        )}

        <PlanilhaPautas
          pautas={filtrados}
          loading={loading}
          salvar={salvarLote}
          sel={sel}
          setSel={setSel}
          onAbrir={(p) => setEditando(p)}
          onExcluir={(p) => setPautaParaExcluir(p)}
          onNovaLinha={(d) => setNovo({ data_julgamento: null, ...d })}
          nomeExportacao={`Pautas de Julgamento ${semana}.xlsx`}
        />
      </div>
      )}

      <Dialog open={exportOpen} onOpenChange={setExportOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Exportar período (uma aba por semana)</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>De</Label><Input type="date" value={expIni} onChange={(e) => setExpIni(e.target.value)} /></div>
            <div><Label>Até</Label><Input type="date" value={expFim} onChange={(e) => setExpFim(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button onClick={exportarPeriodo} disabled={exportando}>{exportando && <Loader2 className="w-4 h-4 animate-spin mr-2" />} Exportar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!pautaParaExcluir} onOpenChange={(o) => { if (!o && !excluindo) setPautaParaExcluir(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" /> Excluir pauta
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>Tem certeza de que deseja excluir esta pauta? Esta ação não pode ser desfeita.</p>
                {pautaParaExcluir && (
                  <div className="rounded-md border border-border bg-muted/40 p-3 text-sm text-foreground space-y-1">
                    <p className="font-medium">{pautaParaExcluir.processo_numero || "Processo não informado"}</p>
                    <p>
                      {pautaParaExcluir.reclamante || "—"}
                      {pautaParaExcluir.reclamada ? ` × ${pautaParaExcluir.reclamada}` : ""}
                    </p>
                    <p className="text-muted-foreground">
                      Julgamento: {br(pautaParaExcluir.data_julgamento)}
                      {pautaParaExcluir.horario ? ` às ${pautaParaExcluir.horario}` : ""}
                      {pautaParaExcluir.dossie ? ` · Dossiê ${pautaParaExcluir.dossie}` : ""}
                    </p>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarExclusao}
              disabled={excluindo}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {excluindo && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Excluir pauta
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
