import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Link2, Loader2, Plus, Trash2, FolderPlus, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { TIPOS_VINCULO_PROCESSO, direcaoVinculo, resultadoBuscaVinculo, vinculoValido } from "@/lib/vinculosProcesso";

interface ProcessoBase {
  id: string;
  numero?: string | null;
  area?: string | null;
  coordenacao_id?: string | null;
  cliente_id?: string | null;
  polo_ativo?: string | null;
  polo_passivo?: string | null;
  assunto?: string | null;
}

type Vinculo = {
  id: string;
  processo_origem_id: string;
  processo_vinculado_id: string;
  tipo_vinculo: string;
  descricao: string | null;
  created_at: string;
  outro?: { id: string; numero: string | null; polo_ativo: string | null; polo_passivo: string | null } | null;
};

const soDigitos = (s: string) => s.replace(/\D/g, "");

export function ProcessosVinculadosSection({ processo }: { processo: ProcessoBase }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const chave = ["processos-vinculos", processo.id];

  const [modo, setModo] = useState<null | "existente" | "novo">(null);
  const [tipo, setTipo] = useState<string>("");
  const [descricao, setDescricao] = useState("");
  const [busca, setBusca] = useState("");
  const [resultados, setResultados] = useState<{ id: string; numero: string | null; polo_ativo: string | null }[]>([]);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [avisoBusca, setAvisoBusca] = useState<{ texto: string; podeCriar: boolean } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [novoNumero, setNovoNumero] = useState("");
  const [novoAtivo, setNovoAtivo] = useState(processo.polo_ativo ?? "");
  const [novoPassivo, setNovoPassivo] = useState(processo.polo_passivo ?? "");
  const [novoAssunto, setNovoAssunto] = useState(processo.assunto ?? "");
  const [remover, setRemover] = useState<Vinculo | null>(null);

  const { data: vinculos = [], isLoading } = useQuery({
    queryKey: chave,
    queryFn: async (): Promise<Vinculo[]> => {
      const { data, error } = await (supabase as any)
        .from("processos_vinculos")
        .select("id, processo_origem_id, processo_vinculado_id, tipo_vinculo, descricao, created_at")
        .or(`processo_origem_id.eq.${processo.id},processo_vinculado_id.eq.${processo.id}`)
        .order("created_at");
      if (error) throw error;
      const lista = (data ?? []) as Vinculo[];
      const outros = lista.map((v) => (v.processo_origem_id === processo.id ? v.processo_vinculado_id : v.processo_origem_id));
      if (!outros.length) return lista;
      const { data: procs } = await supabase.from("processos").select("id, numero, polo_ativo, polo_passivo").in("id", outros);
      const mapa = new Map((procs ?? []).map((p: any) => [p.id, p]));
      return lista.map((v) => ({ ...v, outro: mapa.get(v.processo_origem_id === processo.id ? v.processo_vinculado_id : v.processo_origem_id) ?? null }));
    },
  });

  const limpar = () => {
    setModo(null); setTipo(""); setDescricao(""); setBusca(""); setResultados([]); setSelecionado(null); setNovoNumero(""); setAvisoBusca(null);
  };

  const buscar = async () => {
    const d = soDigitos(busca);
    if (d.length < 5) { toast.error("Digite ao menos 5 números do processo."); return; }
    setBuscando(true);
    try {
      const { data, error } = await supabase.rpc("find_processo_by_digits" as any, { _numero: busca.trim() } as any);
      let lista: any[] = !error && Array.isArray(data) ? data : [];
      if (!lista.length) {
        const r = await supabase.from("processos").select("id, numero, polo_ativo").ilike("numero", `%${busca.trim()}%`).limit(10);
        lista = r.data ?? [];
      }
      const r = resultadoBuscaVinculo(lista.map((p: any) => ({ id: p.id, numero: p.numero, polo_ativo: p.polo_ativo ?? null })), processo.id);
      const candidatos = r.candidatos.slice(0, 10);
      setResultados(candidatos);
      // Com um único processo encontrado, ele já fica escolhido; com vários, a pessoa escolhe.
      setSelecionado(candidatos.length === 1 ? candidatos[0].id : null);
      setAvisoBusca(r.aviso ? { texto: r.aviso, podeCriar: r.podeCriar } : null);
    } finally { setBuscando(false); }
  };

  const gravarVinculo = async (vinculadoId: string) => {
    const { error } = await (supabase as any).from("processos_vinculos").insert({
      processo_origem_id: processo.id,
      processo_vinculado_id: vinculadoId,
      tipo_vinculo: tipo,
      descricao: descricao.trim() || null,
      created_by: user?.id,
    });
    if (error) {
      if (String(error.message).includes("par_unico")) throw new Error("Esses processos já estão vinculados.");
      throw error;
    }
  };

  const salvarExistente = async () => {
    if (!selecionado || !vinculoValido(tipo, descricao)) return;
    setSalvando(true);
    try {
      await gravarVinculo(selecionado);
      await qc.invalidateQueries({ queryKey: ["processos-vinculos"] });
      toast.success("Processo vinculado.");
      limpar();
    } catch (e: any) { toast.error(e?.message || "Não foi possível vincular."); }
    finally { setSalvando(false); }
  };

  const salvarNovo = async () => {
    if (!novoNumero.trim() || !vinculoValido(tipo, descricao)) return;
    setSalvando(true);
    try {
      const { data: novo, error } = await supabase.from("processos").insert({
        numero: novoNumero.trim(),
        area: processo.area ?? "civil",
        coordenacao_id: processo.coordenacao_id ?? null,
        cliente_id: processo.cliente_id ?? null,
        polo_ativo: novoAtivo.trim() || null,
        polo_passivo: novoPassivo.trim() || null,
        assunto: novoAssunto.trim() || null,
      } as any).select("id").single();
      if (error) throw error;
      await gravarVinculo(novo.id);
      await qc.invalidateQueries({ queryKey: ["processos-vinculos"] });
      toast.success("Processo vinculado criado.");
      limpar();
      navigate(`/processos/${novo.id}`);
    } catch (e: any) { toast.error(e?.message || "Não foi possível criar o processo vinculado."); }
    finally { setSalvando(false); }
  };

  const confirmarRemocao = async () => {
    if (!remover) return;
    const { data, error } = await (supabase as any).from("processos_vinculos").delete().eq("id", remover.id).select("id");
    if (error || !data?.length) {
      toast.error("Não foi possível remover. Só quem criou o vínculo, coordenadores ou admins podem remover.");
    } else {
      await qc.invalidateQueries({ queryKey: ["processos-vinculos"] });
      toast.success("Vínculo removido.");
    }
    setRemover(null);
  };

  const camposTipo = (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label className="text-xs">Tipo do vínculo *</Label>
        <Select value={tipo} onValueChange={setTipo}>
          <SelectTrigger className="h-9"><SelectValue placeholder="Selecione" /></SelectTrigger>
          <SelectContent>
            {TIPOS_VINCULO_PROCESSO.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Descrição {tipo === "Outro" ? "*" : "(opcional)"}</Label>
        <Input className="h-9" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: agravo contra a liminar" />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold flex items-center gap-2"><Link2 className="h-4 w-4" /> Processos vinculados</h3>
        {!modo && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setModo("existente")}><Plus className="h-4 w-4 mr-1" /> Vincular processo existente</Button>
            <Button size="sm" onClick={() => setModo("novo")}><FolderPlus className="h-4 w-4 mr-1" /> Criar processo vinculado</Button>
          </div>
        )}
      </div>

      {modo === "existente" && (
        <div className="rounded-md border p-4 space-y-3 bg-muted/20">
          <div className="flex gap-2">
            <Input aria-label="Número do processo para vincular" value={busca} onChange={(e) => { setBusca(e.target.value); setSelecionado(null); setResultados([]); setAvisoBusca(null); }} onKeyDown={(e) => e.key === "Enter" && buscar()} placeholder="Número do processo" />
            <Button variant="outline" onClick={buscar} disabled={buscando}>{buscando ? <Loader2 className="h-4 w-4 animate-spin" /> : "Buscar"}</Button>
          </div>
          {resultados.length > 0 && (
            <div className="space-y-1">
              {resultados.map((r) => (
                <button key={r.id} type="button" aria-pressed={selecionado === r.id} onClick={() => setSelecionado(r.id)}
                  className={`w-full text-left rounded border px-3 py-2 text-sm ${selecionado === r.id ? "border-primary bg-primary/10" : "bg-background"}`}>
                  <span className="font-medium">{r.numero}</span>{r.polo_ativo ? <span className="text-muted-foreground"> — {r.polo_ativo}</span> : null}
                  <span className="flex items-center gap-1 mt-1 text-xs text-primary">
                    {selecionado === r.id ? <><CheckCircle2 className="h-3.5 w-3.5" /> Processo selecionado para vincular</> : "Clique para selecionar este processo"}
                  </span>
                </button>
              ))}
            </div>
          )}
          {avisoBusca && (
            <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm flex flex-wrap items-center justify-between gap-2">
              <span>{avisoBusca.texto}</span>
              {avisoBusca.podeCriar && (
                <Button size="sm" variant="outline" onClick={() => { setNovoNumero(busca.trim()); setAvisoBusca(null); setModo("novo"); }}>
                  <FolderPlus className="h-4 w-4 mr-1" /> Criar processo vinculado
                </Button>
              )}
            </div>
          )}
          {camposTipo}
          {!selecionado && !avisoBusca && (
            <p className="text-xs text-muted-foreground text-right">
              {resultados.length ? "Clique no processo da lista acima para liberar o botão Vincular." : "Busque o número do outro processo e escolha-o na lista para liberar o botão Vincular."}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={limpar}>Cancelar</Button>
            <Button onClick={salvarExistente} disabled={salvando || buscando || !selecionado || !vinculoValido(tipo, descricao)}>
              {salvando && <Loader2 className="h-4 w-4 mr-1 animate-spin" />} Vincular
            </Button>
          </div>
        </div>
      )}

      {modo === "novo" && (
        <div className="rounded-md border p-4 space-y-3 bg-muted/20">
          <p className="text-xs text-muted-foreground">O novo processo terá pasta própria e já nasce ligado a este, com o mesmo cliente e coordenação.</p>
          <div className="space-y-1.5">
            <Label className="text-xs">Número do novo processo *</Label>
            <Input value={novoNumero} onChange={(e) => setNovoNumero(e.target.value)} placeholder="0000000-00.0000.0.00.0000" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label className="text-xs">Polo ativo</Label><Input value={novoAtivo} onChange={(e) => setNovoAtivo(e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Polo passivo</Label><Input value={novoPassivo} onChange={(e) => setNovoPassivo(e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Assunto</Label><Input value={novoAssunto} onChange={(e) => setNovoAssunto(e.target.value)} /></div>
          </div>
          {camposTipo}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={limpar}>Cancelar</Button>
            <Button onClick={salvarNovo} disabled={salvando || !novoNumero.trim() || !vinculoValido(tipo, descricao)}>
              {salvando && <Loader2 className="h-4 w-4 mr-1 animate-spin" />} Criar e vincular
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="py-6 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" /></div>
      ) : vinculos.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">Nenhum processo vinculado.</p>
      ) : (
        <div className="space-y-2">
          {vinculos.map((v) => {
            const dir = direcaoVinculo(processo.id, v.processo_origem_id);
            return (
              <div key={v.id} className="flex items-start justify-between gap-3 rounded-md border px-3 py-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{v.tipo_vinculo}</Badge>
                    <span className="text-xs text-muted-foreground">{dir === "principal_de" ? "Este processo é o principal de" : "Este processo está vinculado a"}</span>
                  </div>
                  {v.outro ? (
                    <Link to={`/processos/${v.outro.id}`} className="text-sm font-medium text-primary hover:underline">{v.outro.numero || "Processo sem número"}</Link>
                  ) : <span className="text-sm text-muted-foreground">Processo sem acesso</span>}
                  {v.outro?.polo_ativo && <div className="text-xs text-muted-foreground truncate">{v.outro.polo_ativo}{v.outro.polo_passivo ? ` x ${v.outro.polo_passivo}` : ""}</div>}
                  {v.descricao && <div className="text-xs">{v.descricao}</div>}
                </div>
                <Button size="icon" variant="ghost" title="Remover vínculo" onClick={() => setRemover(v)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            );
          })}
        </div>
      )}

      <AlertDialog open={!!remover} onOpenChange={(o) => !o && setRemover(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover vínculo?</AlertDialogTitle>
            <AlertDialogDescription>Os dois processos continuam existindo; só a ligação entre eles é removida.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmarRemocao}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
