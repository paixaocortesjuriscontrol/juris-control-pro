import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ptBR } from "date-fns/locale";
import { format, parseISO } from "date-fns";
import { Trash2, Plus, CalendarIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { feriadosNacionais, definirFeriadosCache } from "@/lib/feriados";
import { datasPeriodoFeriados, agruparPeriodosFeriados, type FeriadoProprio } from "@/lib/periodoFeriados";

const sb = supabase as any;
const br = (iso: string) => iso.split("-").reverse().join("/");

function DataFeriado({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="min-w-0 space-y-1.5">
      <Label>{label}</Label>
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <Button variant="outline" aria-label={label} className="w-full min-w-0 justify-start gap-2 font-normal">
            <CalendarIcon className="h-4 w-4 shrink-0" />
            <span>{value ? br(value) : "Selecionar data"}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar mode="single" locale={ptBR} selected={value ? parseISO(value) : undefined}
            defaultMonth={value ? parseISO(value) : undefined} initialFocus className="p-3 pointer-events-auto"
            onSelect={(dia) => { if (dia) { onChange(format(dia, "yyyy-MM-dd")); setAberto(false); } }} />
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function FeriadosCoordenacaoDialog({ open, onOpenChange, coordenacaoId, coordenacaoNome }: {
  open: boolean; onOpenChange: (v: boolean) => void; coordenacaoId: string; coordenacaoNome: string;
}) {
  const [usar, setUsar] = useState(false);
  const [lista, setLista] = useState<FeriadoProprio[]>([]);
  const [data, setData] = useState("");
  const [dataFinal, setDataFinal] = useState("");
  const [modo, setModo] = useState("dia");
  const [salvando, setSalvando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [nome, setNome] = useState("");
  const ano = new Date().getFullYear();
  const periodos = agruparPeriodosFeriados(lista);

  async function carregar() {
    const [{ data: c, error: erroCoord }, { data: l, error: erroLista }] = await Promise.all([
      sb.from("coordenacoes").select("usar_feriados_nacionais").eq("id", coordenacaoId).maybeSingle(),
      sb.from("feriados_coordenacao").select("id,data,nome").eq("coordenacao_id", coordenacaoId).order("data"),
    ]);
    if (erroCoord || erroLista) throw erroCoord || erroLista;
    setUsar(!!c?.usar_feriados_nacionais);
    setLista(l || []);
    definirFeriadosCache(coordenacaoId, !!c?.usar_feriados_nacionais, (l || []).map((r: any) => r.data));
  }
  useEffect(() => {
    if (!open) return;
    setData(""); setDataFinal(""); setNome(""); setLista([]); setCarregando(true);
    void carregar().catch((erro) => toast.error(erro.message)).finally(() => setCarregando(false));
  }, [open, coordenacaoId]);

  async function alternar(v: boolean) {
    const { data: r, error } = await sb.from("coordenacoes").update({ usar_feriados_nacionais: v }).eq("id", coordenacaoId).select("id");
    if (error || !r?.length) { toast.error(error?.message || "Sem permissão para alterar esta coordenação."); return; }
    toast.success(v ? "Feriados nacionais passam a contar como dias não úteis." : "Feriados nacionais desligados.");
    await carregar();
  }
  async function adicionar() {
    if (salvando || carregando) return;
    if (!data || !nome.trim() || (modo === "periodo" && !dataFinal)) {
      toast.error(modo === "periodo" ? "Informe data inicial, data final e nome." : "Informe data e nome."); return;
    }
    setSalvando(true);
    try {
      const datas = datasPeriodoFeriados(data, modo === "periodo" ? dataFinal : data);
      const existentes = new Set(lista.map((feriado) => feriado.data));
      const novos = datas.filter((dia) => !existentes.has(dia));
      if (!novos.length) { toast.info("Todas as datas já estão cadastradas nesta coordenação."); return; }
      const { data: inseridos, error } = await sb.from("feriados_coordenacao")
        .insert(novos.map((dia) => ({ coordenacao_id: coordenacaoId, data: dia, nome: nome.trim() }))).select("id");
      if (error) throw error;
      if (inseridos?.length !== novos.length) throw new Error("Não foi possível confirmar o cadastro de todas as datas.");
      await carregar();
      setData(""); setDataFinal(""); setNome("");
      toast.success(`${novos.length} dia(s) não útil(eis) cadastrado(s).`);
    } catch (erro) { toast.error(erro instanceof Error ? erro.message : "Não foi possível cadastrar o período."); }
    finally { setSalvando(false); }
  }
  async function remover(ids: string[]) {
    const { error } = await sb.from("feriados_coordenacao").delete().eq("coordenacao_id", coordenacaoId).in("id", ids);
    if (error) { toast.error(error.message); return; }
    await carregar();
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="shrink-0 border-b px-6 py-4 text-left">
          <SheetTitle>Feriados</SheetTitle>
          <SheetDescription>{coordenacaoNome} — dias não úteis na contagem de prazos em dias úteis.</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
        <div className="flex items-center justify-between rounded-md border p-3">
          <span className="text-sm">Considerar feriados nacionais como dias não úteis</span>
          <Switch checked={usar} onCheckedChange={alternar} disabled={carregando || salvando} />
        </div>
        <div className="text-xs text-muted-foreground">
          Feriados nacionais de {ano}: {feriadosNacionais(ano).map((f) => `${br(f.data).slice(0, 5)} ${f.nome}`).join(" · ")}
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">Feriados próprios da equipe</p>
          <Tabs value={modo} onValueChange={setModo}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="dia">Dia único</TabsTrigger>
              <TabsTrigger value="periodo">Período</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DataFeriado label={modo === "periodo" ? "Data inicial" : "Data"} value={data} onChange={setData} />
            {modo === "periodo" && <DataFeriado label="Data final (inclusive)" value={dataFinal} onChange={setDataFinal} />}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="nome-feriado">Nome</Label>
            <Input id="nome-feriado" placeholder="Ex.: recesso forense" value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          {carregando ? <p className="text-sm text-muted-foreground">Carregando feriados…</p> : lista.length === 0 && <p className="text-xs text-muted-foreground">Nenhum feriado próprio.</p>}
          {periodos.map((f) => (
            <div key={f.ids[0]} className="flex items-center justify-between gap-2 rounded border px-3 py-2 text-sm">
              <div className="min-w-0 break-words">
                <p className="font-medium">{f.nome}</p>
                <p className="text-xs text-muted-foreground">{br(f.inicio)}{f.fim !== f.inicio && ` a ${br(f.fim)} · ${f.ids.length} dias`}</p>
              </div>
              <Button size="icon" variant="ghost" className="shrink-0" disabled={salvando} title={`Excluir ${f.nome}`} aria-label={`Excluir ${f.nome}`} onClick={() => remover(f.ids)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t px-6 py-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
          <Button onClick={adicionar} disabled={salvando || carregando} className="gap-2">
            {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {modo === "periodo" ? "Adicionar período" : "Adicionar feriado"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
