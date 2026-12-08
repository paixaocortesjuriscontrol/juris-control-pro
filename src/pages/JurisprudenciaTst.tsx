import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, FileDown, FileSpreadsheet, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DecisaoTst, FiltrosTst, TIPOS_TST, filtrosVazios } from "@/lib/jurisprudenciaTst";
import { gerarPlanilhaDecisoes, gerarWordDecisoes } from "@/lib/exportarJurisprudenciaTst";
import { CartaoDecisao } from "@/components/jurisprudencia/CartaoDecisao";
import { PainelInteiroTeor } from "@/components/jurisprudencia/PainelInteiroTeor";
import { VincularProcessoDialog } from "@/components/jurisprudencia/VincularProcessoDialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConsultaIaTst } from "@/components/jurisprudencia/ConsultaIaTst";
import { SeletorBusca } from "@/components/jurisprudencia/SeletorBusca";
import { buscarInteiroTeorTst } from "@/components/jurisprudencia/useInteiroTeorTst";

const TAMANHO = 20;
type Ministro = { codMin: string; nomMin: string; indExclusao?: string };
type Orgao = { codigo: number; descricao: string; sigla?: string };

async function chamar(body: unknown) {
  const { data, error } = await supabase.functions.invoke("jurisprudencia-tst", { body });
  if (error || data?.error) throw new Error(typeof data?.error === "string" ? data.error : "O TST não respondeu, tente em alguns minutos.");
  return data;
}

function lerFiltros(sp: URLSearchParams): FiltrosTst | null {
  const f = sp.get("f");
  if (!f) return null;
  try { return JSON.parse(f); } catch { return null; }
}

export default function JurisprudenciaTst() {
  const [sp, setSp] = useSearchParams();
  const aplicados = useMemo(() => lerFiltros(sp), [sp]);
  const pagina = Math.max(0, Number(sp.get("p") || 0));
  const [form, setForm] = useState<FiltrosTst>(() => aplicados || { tipos: ["ACORDAO"], ordenacao: "data" });
  const [selecionadas, setSelecionadas] = useState<Record<string, DecisaoTst>>({});
  const [aberta, setAberta] = useState<DecisaoTst | null>(null);
  const [vincular, setVincular] = useState<DecisaoTst | null>(null);
  const [exportando, setExportando] = useState(false);

  const listas = useQuery({
    queryKey: ["jurisprudencia-tst-listas"],
    queryFn: () => chamar({ acao: "listas" }) as Promise<{ ministros: Ministro[]; orgaos: Orgao[] }>,
    staleTime: 24 * 3600_000,
  });
  const ministros = useMemo(() => (listas.data?.ministros || []).filter((m) => m.indExclusao !== "S").sort((a, b) => a.nomMin.localeCompare(b.nomMin)), [listas.data]);
  const orgaos = listas.data?.orgaos || [];

  const pesquisa = useQuery({
    queryKey: ["jurisprudencia-tst", JSON.stringify(aplicados), pagina],
    queryFn: () => chamar({ acao: "pesquisar", pagina, tamanho: TAMANHO, filtros: aplicados }) as Promise<{ total: number; registros: DecisaoTst[] }>,
    enabled: !!aplicados,
    staleTime: 10 * 60_000,
    retry: false,
  });

  const set = (p: Partial<FiltrosTst>) => setForm((f) => ({ ...f, ...p }));
  const pesquisar = () => {
    if (filtrosVazios(form)) { toast.error("Informe um termo, um número de processo, um relator, um órgão ou uma data."); return; }
    if (!form.tipos?.length) { toast.error("Escolha pelo menos um tipo de decisão."); return; }
    setSelecionadas({});
    setSp({ f: JSON.stringify(form), p: "0" });
  };
  const irPagina = (p: number) => setSp({ f: JSON.stringify(aplicados), p: String(p) });

  const word = async (lista: DecisaoTst[], comTeor: boolean, htmlPronto?: Record<string, string>) => {
    setExportando(true);
    try {
      const inteiros: Record<string, string> = { ...(htmlPronto || {}) };
      if (comTeor) {
        for (const d of lista) {
          if (inteiros[d.id]) continue;
          try { inteiros[d.id] = await buscarInteiroTeorTst(d.id); } catch { /* segue sem o teor desta */ }
        }
      }
      await gerarWordDecisoes(lista, inteiros);
      const faltou = comTeor ? lista.filter((d) => !inteiros[d.id]).length : 0;
      if (faltou) toast.warning(`Word gerado, mas ${faltou} decisão(ões) saíram sem o inteiro teor porque o TST não respondeu.`);
      else toast.success("Word gerado");
    } catch (e) {
      toast.error("Não foi possível gerar o Word: " + (e as Error).message);
    } finally { setExportando(false); }
  };

  const listaSel = Object.values(selecionadas);
  const total = pesquisa.data?.total || 0;
  const totalPaginas = Math.ceil(total / TAMANHO);

  return (
    <MainLayout title="Jurisprudência TST" subtitle="Pesquisa direto no Tribunal Superior do Trabalho: ementa, dispositivo e inteiro teor.">
      <Tabs defaultValue={sp.get("aba") === "ia" ? "ia" : "pesquisa"}>
        <TabsList className="mb-3">
          <TabsTrigger value="pesquisa">Pesquisa</TabsTrigger>
          <TabsTrigger value="ia">Pergunte à IA</TabsTrigger>
        </TabsList>
        <TabsContent value="ia">
          <ConsultaIaTst orgaos={orgaos} onAbrir={setAberta} onVincular={setVincular} />
        </TabsContent>
        <TabsContent value="pesquisa">
      <div className="space-y-4">
        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1"><Label htmlFor="jt-todas">Com todas as palavras</Label>
                <Input id="jt-todas" value={form.todas || ""} onChange={(e) => set({ todas: e.target.value })} onKeyDown={(e) => e.key === "Enter" && pesquisar()} placeholder="ex.: horas extras bancário" /></div>
              <div className="space-y-1"><Label htmlFor="jt-exata">Com a expressão exata</Label>
                <Input id="jt-exata" value={form.exata || ""} onChange={(e) => set({ exata: e.target.value })} onKeyDown={(e) => e.key === "Enter" && pesquisar()} /></div>
              <div className="space-y-1"><Label htmlFor="jt-qualquer">Com qualquer uma das palavras</Label>
                <Input id="jt-qualquer" value={form.qualquer || ""} onChange={(e) => set({ qualquer: e.target.value })} onKeyDown={(e) => e.key === "Enter" && pesquisar()} /></div>
              <div className="space-y-1"><Label htmlFor="jt-sem">Sem as palavras</Label>
                <Input id="jt-sem" value={form.sem || ""} onChange={(e) => set({ sem: e.target.value })} onKeyDown={(e) => e.key === "Enter" && pesquisar()} /></div>
            </div>
            <div className="grid gap-3 md:grid-cols-4">
              <div className="space-y-1"><Label htmlFor="jt-numero">Número do processo (CNJ)</Label>
                <Input id="jt-numero" value={form.numero || ""} onChange={(e) => set({ numero: e.target.value })} placeholder="0000000-00.0000.5.00.0000" /></div>
              <div className="space-y-1"><Label>Relator</Label>
                <SeletorBusca<Ministro> opcoes={ministros} valor={form.ministros?.[0] ? { ...form.ministros[0] } : null}
                  chave={(m) => m.codMin} rotulo={(m) => m.nomMin} placeholder={listas.isLoading ? "Carregando..." : "Todos"}
                  onChange={(m) => set({ ministros: m ? [{ codMin: m.codMin, nomMin: m.nomMin }] : [] })} /></div>
              <div className="space-y-1"><Label>Órgão julgador</Label>
                <SeletorBusca<Orgao> opcoes={orgaos} valor={form.orgaosJudicantes?.[0] ? { ...form.orgaosJudicantes[0] } : null}
                  chave={(o) => String(o.codigo)} rotulo={(o) => o.descricao} placeholder={listas.isLoading ? "Carregando..." : "Todos"}
                  onChange={(o) => set({ orgaosJudicantes: o ? [{ codigo: o.codigo, descricao: o.descricao }] : [] })} /></div>
              <div className="space-y-1"><Label>Ordenar por</Label>
                <Select value={form.ordenacao || "data"} onValueChange={(v) => set({ ordenacao: v as FiltrosTst["ordenacao"] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="data">Mais recentes</SelectItem>
                    <SelectItem value="relevancia">Relevância</SelectItem>
                    <SelectItem value="numero">Número do processo</SelectItem>
                  </SelectContent>
                </Select></div>
            </div>
            <div className="grid gap-3 md:grid-cols-4">
              <div className="space-y-1"><Label htmlFor="jt-pi">Publicação de</Label><Input id="jt-pi" type="date" value={form.publicacaoInicial || ""} onChange={(e) => set({ publicacaoInicial: e.target.value || null })} /></div>
              <div className="space-y-1"><Label htmlFor="jt-pf">Publicação até</Label><Input id="jt-pf" type="date" value={form.publicacaoFinal || ""} onChange={(e) => set({ publicacaoFinal: e.target.value || null })} /></div>
              <div className="space-y-1"><Label htmlFor="jt-ji">Julgamento de</Label><Input id="jt-ji" type="date" value={form.julgamentoInicial || ""} onChange={(e) => set({ julgamentoInicial: e.target.value || null })} /></div>
              <div className="space-y-1"><Label htmlFor="jt-jf">Julgamento até</Label><Input id="jt-jf" type="date" value={form.julgamentoFinal || ""} onChange={(e) => set({ julgamentoFinal: e.target.value || null })} /></div>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {TIPOS_TST.map((t) => (
                <label key={t.valor} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={!!form.tipos?.includes(t.valor)}
                    onCheckedChange={(v) => set({ tipos: v ? [...(form.tipos || []), t.valor] : (form.tipos || []).filter((x) => x !== t.valor) })} />
                  {t.rotulo}
                </label>
              ))}
              <div className="flex-1" />
              <Button onClick={pesquisar} disabled={pesquisa.isFetching}>
                {pesquisa.isFetching ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Search className="h-4 w-4 mr-1" />}Pesquisar no TST
              </Button>
            </div>
          </CardContent>
        </Card>

        {pesquisa.error && <Card><CardContent className="p-4 text-destructive">{(pesquisa.error as Error).message}</CardContent></Card>}

        {pesquisa.data && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">{total.toLocaleString("pt-BR")} decisões encontradas{totalPaginas > 1 ? ` · página ${pagina + 1} de ${totalPaginas.toLocaleString("pt-BR")}` : ""}</span>
            <div className="flex-1" />
            {listaSel.length > 0 && (
              <>
                <span className="text-sm">{listaSel.length} selecionada(s)</span>
                <Button size="sm" variant="outline" disabled={exportando} onClick={() => word(listaSel, false)}><FileDown className="h-4 w-4 mr-1" />Word (ementas)</Button>
                <Button size="sm" variant="outline" disabled={exportando || listaSel.length > 20} title={listaSel.length > 20 ? "Até 20 decisões com inteiro teor por vez" : undefined} onClick={() => word(listaSel, true)}>
                  {exportando ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <FileDown className="h-4 w-4 mr-1" />}Word com inteiro teor</Button>
                <Button size="sm" variant="outline" onClick={() => gerarPlanilhaDecisoes(listaSel)}><FileSpreadsheet className="h-4 w-4 mr-1" />Planilha</Button>
                <Button size="sm" variant="ghost" onClick={() => setSelecionadas({})}>Limpar seleção</Button>
              </>
            )}
          </div>
        )}

        <div className="space-y-3">
          {(pesquisa.data?.registros || []).map((d) => (
            <CartaoDecisao key={d.id} decisao={d}
              selecionada={!!selecionadas[d.id]}
              onSelecionar={(v) => setSelecionadas((s) => { const n = { ...s }; if (v) n[d.id] = d; else delete n[d.id]; return n; })}
              onInteiroTeor={() => setAberta(d)}
              onWord={() => word([d], true)}
              onVincular={() => setVincular(d)} />
          ))}
        </div>

        {totalPaginas > 1 && (
          <div className="flex justify-center gap-2">
            <Button variant="outline" size="sm" disabled={pagina === 0 || pesquisa.isFetching} onClick={() => irPagina(pagina - 1)}><ChevronLeft className="h-4 w-4" />Anterior</Button>
            <Button variant="outline" size="sm" disabled={pagina + 1 >= totalPaginas || pesquisa.isFetching} onClick={() => irPagina(pagina + 1)}>Próxima<ChevronRight className="h-4 w-4" /></Button>
          </div>
        )}
      </div>
        </TabsContent>
      </Tabs>

      <PainelInteiroTeor decisao={aberta} onClose={() => setAberta(null)}
        onWord={(d, html) => word([d], true, html ? { [d.id]: html } : undefined)}
        onVincular={(d) => setVincular(d)} />
      <VincularProcessoDialog decisao={vincular} onClose={() => setVincular(null)} />
    </MainLayout>
  );
}
