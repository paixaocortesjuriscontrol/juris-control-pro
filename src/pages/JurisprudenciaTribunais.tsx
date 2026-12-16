import { FormEvent, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, FileDown, FileSpreadsheet, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CartaoDecisaoTribunal } from "@/components/jurisprudencia/CartaoDecisaoTribunal";
import { PainelInteiroTeorTribunal } from "@/components/jurisprudencia/PainelInteiroTeorTribunal";
import { VincularProcessoTribunalDialog } from "@/components/jurisprudencia/VincularProcessoTribunalDialog";
import { ConsultaIaTribunais } from "@/components/jurisprudencia/ConsultaIaTribunais";
import {
  BaseTribunal, buscarInteiroTeorTribunal, chamarJurisprudenciaTribunais, DecisaoTribunal,
  FILTROS_INICIAIS_TRIBUNAL, FiltrosTribunal, filtrosTribunalDaUrl, filtrosTribunalVazios,
  ResultadoPesquisaTribunal, TAMANHO_JURISPRUDENCIA_TRIBUNAL, TribunalCodigo,
} from "@/lib/jurisprudenciaTribunais";
import { gerarPlanilhaDecisoesTribunais, gerarWordDecisoesTribunais } from "@/lib/exportarJurisprudenciaTribunais";
import { dataBr } from "@/lib/jurisprudenciaTst";

type ListaTribunais = { tribunais: {
  codigo: TribunalCodigo; nome: string; fonte: string;
  bases: { codigo: BaseTribunal; nome: string }[];
  campos?: string[];
  cobertura?: { inicio?: string | null; fim?: string | null; atualizado_em?: string | null };
}[] };

export default function JurisprudenciaTribunais() {
  const [sp, setSp] = useSearchParams();
  const chaveUrl = sp.toString();
  const filtros = useMemo(() => filtrosTribunalDaUrl(new URLSearchParams(chaveUrl)), [chaveUrl]);
  const tribunalUrl = sp.get("tribunal");
  const tribunal: TribunalCodigo = tribunalUrl === "STJ" || tribunalUrl === "TRF4" || tribunalUrl === "TRF2" ? tribunalUrl : "STF";
  const aba = sp.get("aba") === "ia" ? "ia" : "pesquisa";
  const executar = sp.get("executar") === "1";
  const [selecionadas, setSelecionadas] = useState<Record<string, DecisaoTribunal>>({});
  const [aberta, setAberta] = useState<DecisaoTribunal | null>(null);
  const [vincular, setVincular] = useState<DecisaoTribunal | null>(null);
  const [exportando, setExportando] = useState(false);

  const listas = useQuery({
    queryKey: ["jurisprudencia-tribunais-listas"],
    queryFn: () => chamarJurisprudenciaTribunais({ acao: "listas", tribunal }) as Promise<ListaTribunais>,
    staleTime: 24 * 3600_000,
    retry: false,
  });
  const infoTribunal = listas.data?.tribunais.find((t) => t.codigo === tribunal);
  const campos = infoTribunal?.campos || (tribunal === "STJ" ? ["publicacao"] : ["orgaoJulgador", "datas"]);
  const permiteOrgao = campos.includes("orgaoJulgador");
  const permiteJulgamento = campos.includes("datas") || campos.includes("julgamento");
  const permitePublicacao = campos.includes("datas") || campos.includes("publicacao");
  const bases = infoTribunal?.bases || (tribunal === "STJ" ? [
    { codigo: "acordaos" as const, nome: "Acórdãos" }, { codigo: "decisoes" as const, nome: "Decisões terminativas" },
  ] : tribunal === "TRF4" ? [
    { codigo: "acordaos" as const, nome: "Acórdãos" }, { codigo: "decisoes" as const, nome: "Decisões monocráticas" },
  ] : tribunal === "TRF2" ? [
    { codigo: "acordaos" as const, nome: "Acórdãos" }, { codigo: "decisoes" as const, nome: "Decisões monocráticas" },
  ] : [
    { codigo: "acordaos" as const, nome: "Acórdãos" }, { codigo: "decisoes" as const, nome: "Decisões monocráticas" },
    { codigo: "sumulas" as const, nome: "Súmulas" }, { codigo: "informativos" as const, nome: "Informativos" },
  ]);
  const mudarTribunal = (valor: TribunalCodigo) => {
    setSelecionadas({}); setAberta(null); setVincular(null);
    setSp((anterior) => {
      const p = new URLSearchParams(anterior);
      p.set("tribunal", valor); p.set("f", JSON.stringify(FILTROS_INICIAIS_TRIBUNAL));
      p.set("aba", "pesquisa"); p.delete("p"); p.delete("executar");
      return p;
    });
  };

  const pesquisa = useQuery({
    queryKey: ["jurisprudencia-tribunais-pesquisa", tribunal, JSON.stringify(filtros), executar],
    queryFn: () => chamarJurisprudenciaTribunais({ acao: "pesquisar", tribunal, filtros }) as Promise<ResultadoPesquisaTribunal>,
    enabled: executar && !filtrosTribunalVazios(filtros),
    staleTime: 10 * 60_000,
    retry: false,
    placeholderData: (anterior) => anterior,
  });

  const atualizar = (patch: Partial<FiltrosTribunal>) => {
    setSp((anterior) => {
      const atual = filtrosTribunalDaUrl(anterior);
      const proximo = { ...atual, ...patch, pagina: 1 };
      const p = new URLSearchParams(anterior);
      p.set("f", JSON.stringify(proximo));
      p.set("aba", "pesquisa");
      p.delete("p"); p.delete("executar");
      return p;
    }, { replace: true });
  };
  const pesquisar = (e?: FormEvent) => {
    e?.preventDefault();
    if (filtrosTribunalVazios(filtros)) { toast.error("Informe um termo, número de processo, relator ou órgão julgador."); return; }
    setSelecionadas({});
    setSp((anterior) => {
      const p = new URLSearchParams(anterior);
      const f = { ...filtrosTribunalDaUrl(anterior), pagina: 1 };
      p.set("f", JSON.stringify(f)); p.set("executar", "1"); p.delete("p"); p.set("aba", "pesquisa");
      return p;
    });
  };
  const irPagina = (pagina: number) => {
    setSp((anterior) => {
      const p = new URLSearchParams(anterior);
      const f = { ...filtrosTribunalDaUrl(anterior), pagina };
      p.set("f", JSON.stringify(f)); p.set("p", String(pagina)); p.set("executar", "1");
      return p;
    });
  };
  const limpar = () => {
    setSelecionadas({});
    setSp((anterior) => {
      const p = new URLSearchParams(anterior);
      p.set("f", JSON.stringify(FILTROS_INICIAIS_TRIBUNAL)); p.delete("p"); p.delete("executar");
      return p;
    });
  };
  const word = async (lista: DecisaoTribunal[], comTeor: boolean, conhecidos: Record<string, string> = {}) => {
    if (!lista.length || exportando) return;
    if (comTeor && lista.length > 20) { toast.error("Selecione até 20 decisões por vez para o Word com inteiro teor."); return; }
    setExportando(true);
    try {
      const inteiros = { ...conhecidos };
      if (comTeor) {
        for (const d of lista) {
          if (inteiros[d.id]) continue;
          try { inteiros[d.id] = (await buscarInteiroTeorTribunal(d.tribunal, d.id)).html; } catch { /* informado ao final */ }
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        }
      }
      await gerarWordDecisoesTribunais(lista, inteiros);
      const faltou = comTeor ? lista.filter((d) => !inteiros[d.id]).length : 0;
      if (faltou) toast.warning(`Word gerado, mas ${faltou} decisão(ões) saíram sem o inteiro teor porque a fonte não respondeu.`);
      else toast.success("Word gerado");
    } catch (e) { toast.error("Não foi possível gerar o Word: " + (e as Error).message); }
    finally { setExportando(false); }
  };

  const listaSel = Object.values(selecionadas);
  const total = pesquisa.data?.total || 0;
  const totalPaginas = Math.ceil(total / TAMANHO_JURISPRUDENCIA_TRIBUNAL);
  const pagina = filtros.pagina;

  return (
    <MainLayout title="Jurisprudência — Demais Tribunais" subtitle="Pesquisa nas fontes oficiais, com íntegra, IA, Word, planilha e vínculo aos processos." headerActions={<Button asChild variant="outline" size="sm"><Link to="/jurisprudencia-tst">Abrir Jurisprudência TST</Link></Button>}>
      <Tabs value={aba} onValueChange={(v) => setSp((anterior) => { const p = new URLSearchParams(anterior); p.set("aba", v); return p; })}>
        <TabsList className="mb-3"><TabsTrigger value="pesquisa">Pesquisa</TabsTrigger><TabsTrigger value="ia">Pergunte à IA</TabsTrigger></TabsList>
        <TabsContent value="pesquisa"><div className="space-y-4">
          <Card><CardContent className="p-4">
            <form className="space-y-4" onSubmit={pesquisar}>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1"><Label>Tribunal integrado</Label><Select value={tribunal} onValueChange={(v) => mudarTribunal(v as TribunalCodigo)}><SelectTrigger aria-label="Tribunal integrado"><SelectValue /></SelectTrigger><SelectContent>{(listas.data?.tribunais || [{ codigo: "STF" as const, nome: "Supremo Tribunal Federal" }, { codigo: "STJ" as const, nome: "Superior Tribunal de Justiça" }, { codigo: "TRF4" as const, nome: "Tribunal Regional Federal da 4ª Região" }, { codigo: "TRF2" as const, nome: "Tribunal Regional Federal da 2ª Região" }]).map((t) => <SelectItem key={t.codigo} value={t.codigo}>{t.codigo} — {t.nome}</SelectItem>)}</SelectContent></Select></div>
                <div className="space-y-1"><Label>Tipo de documento</Label><Select value={filtros.base} onValueChange={(v) => atualizar({ base: v as BaseTribunal })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{bases.map((b) => <SelectItem key={b.codigo} value={b.codigo}>{b.nome}</SelectItem>)}</SelectContent></Select></div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1"><Label htmlFor="jtr-termo">Com todas as palavras</Label><Input id="jtr-termo" value={filtros.termo || ""} onChange={(e) => atualizar({ termo: e.target.value })} placeholder="ex.: horas extras divisor" /></div>
                <div className="space-y-1"><Label htmlFor="jtr-exata">Com a expressão exata</Label><Input id="jtr-exata" value={filtros.expressaoExata || ""} onChange={(e) => atualizar({ expressaoExata: e.target.value })} /></div>
                <div className="space-y-1"><Label htmlFor="jtr-qualquer">Com qualquer uma das palavras</Label><Input id="jtr-qualquer" value={filtros.qualquerTermo || ""} onChange={(e) => atualizar({ qualquerTermo: e.target.value })} /></div>
                <div className="space-y-1"><Label htmlFor="jtr-sem">Sem as palavras</Label><Input id="jtr-sem" value={filtros.semTermos || ""} onChange={(e) => atualizar({ semTermos: e.target.value })} /></div>
              </div>
              <div className="grid gap-3 md:grid-cols-4">
                <div className="space-y-1"><Label htmlFor="jtr-numero">Número ou classe do processo</Label><Input id="jtr-numero" value={filtros.numeroProcesso || ""} onChange={(e) => atualizar({ numeroProcesso: e.target.value })} placeholder={tribunal === "STF" ? "ex.: ARE 1336085" : "ex.: 5003445-43.2025.4.04.7104"} /></div>
                <div className="space-y-1"><Label htmlFor="jtr-relator">Relator</Label><Input id="jtr-relator" value={filtros.relator || ""} onChange={(e) => atualizar({ relator: e.target.value })} placeholder={tribunal === "STF" ? "Nome do ministro" : "Nome do relator"} /></div>
                {permiteOrgao && <div className="space-y-1"><Label htmlFor="jtr-orgao">Órgão julgador</Label><Input id="jtr-orgao" value={filtros.orgaoJulgador || ""} onChange={(e) => atualizar({ orgaoJulgador: e.target.value })} placeholder="ex.: Tribunal Pleno" /></div>}
                <div className="space-y-1"><Label>Ordenar por</Label><Select value={filtros.ordenacao} onValueChange={(v) => atualizar({ ordenacao: v as FiltrosTribunal["ordenacao"] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="relevancia">Relevância</SelectItem><SelectItem value="data_desc">Mais recentes</SelectItem><SelectItem value="data_asc">Mais antigos</SelectItem></SelectContent></Select></div>
              </div>
              <div className="grid gap-3 md:grid-cols-4">
                {permitePublicacao && <><div className="space-y-1"><Label htmlFor="jtr-pi">Publicação de</Label><Input id="jtr-pi" type="date" value={filtros.publicacaoInicial || ""} onChange={(e) => atualizar({ publicacaoInicial: e.target.value || null })} /></div>
                <div className="space-y-1"><Label htmlFor="jtr-pf">Publicação até</Label><Input id="jtr-pf" type="date" value={filtros.publicacaoFinal || ""} onChange={(e) => atualizar({ publicacaoFinal: e.target.value || null })} /></div></>}
                {permiteJulgamento && <><div className="space-y-1"><Label htmlFor="jtr-ji">Julgamento de</Label><Input id="jtr-ji" type="date" value={filtros.julgamentoInicial || ""} onChange={(e) => atualizar({ julgamentoInicial: e.target.value || null })} /></div>
                <div className="space-y-1"><Label htmlFor="jtr-jf">Julgamento até</Label><Input id="jtr-jf" type="date" value={filtros.julgamentoFinal || ""} onChange={(e) => atualizar({ julgamentoFinal: e.target.value || null })} /></div></>}
              </div>
              <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="ghost" onClick={limpar}>Limpar filtros</Button><Button type="submit" disabled={pesquisa.isFetching}>{pesquisa.isFetching ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Search className="h-4 w-4 mr-1" />}Pesquisar no {tribunal}</Button></div>
            </form>
          </CardContent></Card>
          {tribunal === "STJ" && <p className="text-xs text-muted-foreground">Dados abertos oficiais, com carga inicial desde 16/12/2025 e atualização diária.{infoTribunal?.cobertura?.fim ? ` Documentos importados até ${dataBr(infoTribunal.cobertura.fim)}.` : " A carga inicial ainda não foi concluída."} A íntegra aparece quando incluída no arquivo oficial.</p>}
          {listas.error && <p className="text-xs text-muted-foreground">Não foi possível atualizar a lista de fontes; os tribunais já conhecidos continuam disponíveis.</p>}
          {pesquisa.error && <Card><CardContent className="p-4 text-destructive">{(pesquisa.error as Error).message}</CardContent></Card>}
          {pesquisa.data && <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">{total.toLocaleString("pt-BR")} decisões encontradas{totalPaginas > 1 ? ` · página ${pagina} de ${totalPaginas.toLocaleString("pt-BR")}` : ""}</span><div className="flex-1" />
            {listaSel.length > 0 && <><span className="text-sm">{listaSel.length} selecionada(s)</span>
              <Button size="sm" variant="outline" disabled={exportando} onClick={() => word(listaSel, false)}><FileDown className="h-4 w-4 mr-1" />Word (ementas)</Button>
              <Button size="sm" variant="outline" disabled={exportando || listaSel.length > 20} onClick={() => word(listaSel, true)}>{exportando ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <FileDown className="h-4 w-4 mr-1" />}Word com inteiro teor</Button>
              <Button size="sm" variant="outline" onClick={() => gerarPlanilhaDecisoesTribunais(listaSel)}><FileSpreadsheet className="h-4 w-4 mr-1" />Planilha</Button>
              <Button size="sm" variant="ghost" onClick={() => setSelecionadas({})}>Limpar seleção</Button></>}
          </div>}
          {pesquisa.data?.decisoes.length === 0 && <Card><CardContent className="p-4 text-sm text-muted-foreground">Nenhuma decisão encontrada com esses critérios.</CardContent></Card>}
          <div className="space-y-3">{(pesquisa.data?.decisoes || []).map((d) => <CartaoDecisaoTribunal key={d.id} decisao={d} selecionada={!!selecionadas[d.id]}
            onSelecionar={(v) => setSelecionadas((s) => { const n = { ...s }; if (v) n[d.id] = d; else delete n[d.id]; return n; })}
            onInteiroTeor={() => setAberta(d)} onWord={() => word([d], true)} onVincular={() => setVincular(d)} />)}</div>
          {totalPaginas > 1 && <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" size="sm" disabled={pagina === 1 || pesquisa.isFetching} onClick={() => irPagina(1)}>Primeira</Button>
            <Button variant="outline" size="sm" disabled={pagina === 1 || pesquisa.isFetching} onClick={() => irPagina(pagina - 1)}><ChevronLeft className="h-4 w-4" />Anterior</Button>
            <Button variant="outline" size="sm" disabled={pagina >= totalPaginas || pesquisa.isFetching} onClick={() => irPagina(pagina + 1)}>Próxima<ChevronRight className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" disabled={pagina >= totalPaginas || pesquisa.isFetching} onClick={() => irPagina(totalPaginas)}>Última</Button>
          </div>}
        </div></TabsContent>
        <TabsContent value="ia"><ConsultaIaTribunais key={tribunal} tribunal={tribunal} bases={bases} onAbrir={setAberta} onVincular={setVincular} /></TabsContent>
      </Tabs>
      <PainelInteiroTeorTribunal decisao={aberta} onClose={() => setAberta(null)} onWord={(d, html) => word([d], true, html ? { [d.id]: html } : {})} onVincular={setVincular} />
      <VincularProcessoTribunalDialog decisao={vincular} onClose={() => setVincular(null)} />
    </MainLayout>
  );
}
