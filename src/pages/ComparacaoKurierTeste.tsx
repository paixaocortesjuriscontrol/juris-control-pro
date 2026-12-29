import { useEffect, useMemo, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { FileSpreadsheet, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import {
  useAtualizarComparacao, useConfigComparacao, useDiasComparacao, useItensComparacao, useSalvarDiasParaLiberar,
} from "@/hooks/useComparacaoKurierTeste";
import { ConferenciaManualSheet } from "@/components/comparacao-kurier/ConferenciaManualSheet";
import { dataHoraBrasilia } from "@/lib/saneamentoCarteira";
import { baixarPlanilhaComparacao } from "@/lib/exportComparacaoKurierTesteExcel";
import {
  agrupar, agruparOutroTermo, ajustesManuais, CATEGORIAS, dataBr, ehPerdaReal, fontesForaDjen, hojeBrasilia, indicadores,
  montarVereditos, percentual, rotuloCategoria, rotuloMarca, ROTULO_VEREDITO, somarDias, somarTotais, ultimosDiasUteis,
  type ItemComparacao, type SituacaoVeredito, type TotaisComparacao,
} from "@/lib/comparacaoKurierTeste";

const TODOS = "__todos__";
const LIMITE_LINHAS = 500;
const DIAS_HISTORICO = 90;

const TOM: Record<string, string> = {
  ok: "text-emerald-600",
  alerta: "text-amber-600",
  perda: "text-destructive",
  neutro: "text-muted-foreground",
};

const TOM_VEREDITO: Record<SituacaoVeredito, string> = {
  pode_sair: "border-emerald-500/40 text-emerald-600",
  em_observacao: "border-sky-500/40 text-sky-600",
  ainda_nao: "border-destructive/40 text-destructive",
  sem_base: "text-muted-foreground",
  pouco_movimento: "border-amber-500/40 text-amber-600",
};

const capturado = (l: TotaisComparacao) => l.id + l.id_outro + l.aprox_conf;

export default function ComparacaoKurierTeste() {
  const hoje = hojeBrasilia();
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: roleLoading } = useUserRole();
  const [params, setParams] = useSearchParams();
  const de = params.get("de") || ultimosDiasUteis(hoje, 5)[0];
  const ate = params.get("ate") || hoje;
  const aba = params.get("aba") || "resumo";
  const filtroTermo = params.get("termo") || TODOS;
  const filtroCat = params.get("cat") || TODOS;
  const busca = params.get("q") || "";
  const periodoValido = de <= ate;

  const definir = (novos: Record<string, string | null>) =>
    setParams((ant) => {
      const p = new URLSearchParams(ant);
      for (const [k, v] of Object.entries(novos)) {
        if (v == null || v === "" || v === TODOS) p.delete(k);
        else p.set(k, v);
      }
      return p;
    }, { replace: true });

  // O veredito olha o histórico, não só o período escolhido.
  const inicioHistorico = somarDias(hoje, -DIAS_HISTORICO) < de ? somarDias(hoje, -DIAS_HISTORICO) : de;
  const fimHistorico = ate > hoje ? ate : hoje;
  const diasQ = useDiasComparacao(inicioHistorico, fimHistorico);
  const kurierQ = useItensComparacao("kurier", inicioHistorico, fimHistorico);
  const testeQ = useItensComparacao("teste", de, ate);
  const configQ = useConfigComparacao();
  const salvarDias = useSalvarDiasParaLiberar();
  const [progresso, setProgresso] = useState<string | null>(null);
  const atualizar = useAtualizarComparacao((feitas, total) => setProgresso(total > 1 ? `${feitas} de ${total}` : null));
  const [aberto, setAberto] = useState<ItemComparacao | null>(null);
  const diasParaLiberar = configQ.data?.dias ?? 10;
  const minimoPublicacoes = configQ.data?.minimo ?? 20;
  const [minimoDigitado, setMinimoDigitado] = useState(String(minimoPublicacoes));
  useEffect(() => setMinimoDigitado(String(minimoPublicacoes)), [minimoPublicacoes]);
  const [diasDigitados, setDiasDigitados] = useState(String(diasParaLiberar));
  useEffect(() => setDiasDigitados(String(diasParaLiberar)), [diasParaLiberar]);

  const noPeriodo = (d: string) => d >= de && d <= ate;
  const dias = useMemo(() => (diasQ.data ?? []).filter((d) => noPeriodo(d.data)), [diasQ.data, de, ate]);
  const itensKurier = useMemo(() => (kurierQ.data ?? []).filter((i) => noPeriodo(i.data)), [kurierQ.data, de, ate]);
  const itensTeste = testeQ.data ?? [];

  const totais = useMemo(() => somarTotais(dias.map((d) => d.totais)), [dias]);
  const ind = useMemo(() => indicadores(totais, ajustesManuais(itensKurier)), [totais, itensKurier]);
  const porTermo = useMemo(() => agrupar(dias.flatMap((d) => d.por_termo ?? []), "termo"), [dias]);
  const porTribunal = useMemo(() => agrupar(dias.flatMap((d) => d.por_tribunal ?? []), "tribunal"), [dias]);
  const outroTermo = useMemo(() => agruparOutroTermo(dias), [dias]);
  const fontesFora = useMemo(() => fontesForaDjen(dias), [dias]);
  const vereditos = useMemo(
    () => montarVereditos(diasQ.data ?? [], kurierQ.data ?? [], diasParaLiberar, minimoPublicacoes),
    [diasQ.data, kurierQ.data, diasParaLiberar, minimoPublicacoes],
  );
  const aproximados = useMemo(() => itensKurier.filter((i) => i.categoria.startsWith("aproximado")), [itensKurier]);
  const soKurier = useMemo(() => itensKurier.filter((i) => !i.categoria.startsWith("aproximado")), [itensKurier]);
  const ultimaAtualizacao = useMemo(
    () => dias.reduce<string | null>((m, d) => (!m || d.atualizado_em > m ? d.atualizado_em : m), null),
    [dias],
  );

  const termosDaLista = useMemo(
    () => Array.from(new Set([...itensKurier, ...itensTeste].map((i) => i.termo).filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b, "pt-BR")),
    [itensKurier, itensTeste],
  );
  const filtrar = (lista: ItemComparacao[]) => {
    const q = busca.trim().toLowerCase();
    const digitos = q.replace(/\D/g, "");
    return lista.filter((i) =>
      (filtroTermo === TODOS || i.termo === filtroTermo) &&
      (filtroCat === TODOS || i.categoria === filtroCat) &&
      (!q ||
        `${i.termo ?? ""} ${i.tribunal ?? ""} ${i.processo ?? ""} ${i.id_djen ?? ""} ${i.id_kurier ?? ""}`.toLowerCase().includes(q) ||
        (digitos.length >= 4 && (i.processo ?? "").replace(/\D/g, "").includes(digitos))),
    );
  };

  async function aoAtualizar() {
    if (!periodoValido) return toast.error("A data inicial não pode ser maior que a final.");
    if (somarDias(de, 62) < ate) return toast.error("Atualize no máximo 62 dias por vez.");
    try {
      await atualizar.mutateAsync({ de, ate });
      toast.success("Comparação atualizada.");
    } catch (e: any) {
      toast.error(e?.message || "Não foi possível atualizar. Tente um período menor.");
    } finally {
      setProgresso(null);
    }
  }

  async function aoSalvarDias() {
    const n = Number(diasDigitados);
    if (!Number.isInteger(n) || n < 1 || n > 60) {
      setDiasDigitados(String(diasParaLiberar));
      return toast.error("Informe um número de 1 a 60 dias úteis.");
    }
    const minimo = Number(minimoDigitado);
    if (!Number.isInteger(minimo) || minimo < 1 || minimo > 10000) {
      setMinimoDigitado(String(minimoPublicacoes));
      return toast.error("Informe de 1 a 10000 publicações.");
    }
    if (n === diasParaLiberar && minimo === minimoPublicacoes) return;
    try {
      await salvarDias.mutateAsync({ dias: n, minimo, userId: user?.id ?? null });
      toast.success("Regra atualizada.");
    } catch (e: any) {
      setDiasDigitados(String(diasParaLiberar));
      setMinimoDigitado(String(minimoPublicacoes));
      toast.error(e?.message || "Não foi possível gravar a regra.");
    }
  }

  function aoBaixar() {
    baixarPlanilhaComparacao({
      de, ate, atualizadoEm: dataHoraBrasilia(ultimaAtualizacao), totais, ind, porTermo, porTribunal, soKurier, aproximados,
      testeSemKurier: itensTeste, outroTermo, vereditos, fontesFora, diasParaLiberar, minimoPublicacoes,
    });
  }

  // A rota também aceita coordenadores; esta tela é só de administradores.
  if (!authLoading && !roleLoading && !!user && !isAdmin) return <Navigate to="/" replace />;

  const carregando = diasQ.isLoading || kurierQ.isLoading;
  const erro = diasQ.error || kurierQ.error || testeQ.error || configQ.error;
  const semDados = !carregando && dias.length === 0;

  return (
    <MainLayout
      title="Comparação Kurier × Teste"
      subtitle="Conferência diária do que o Kurier entrega e a Coordenação Teste captura, para decidir o que pode sair do Kurier"
    >
      <div className="space-y-4">
        {erro && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            Não foi possível ler a comparação: {(erro as any)?.message || "erro inesperado"}.
          </div>
        )}

        <Card>
          <CardContent className="flex flex-wrap items-end gap-3 pt-6">
            <div className="space-y-1">
              <Label htmlFor="comparacao-de">Disponibilização de</Label>
              <Input id="comparacao-de" type="date" value={de} max={ate} onChange={(e) => definir({ de: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="comparacao-ate">até</Label>
              <Input id="comparacao-ate" type="date" value={ate} min={de} onChange={(e) => definir({ ate: e.target.value })} />
            </div>
            <Button onClick={aoAtualizar} disabled={atualizar.isPending}>
              {atualizar.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              {atualizar.isPending && progresso ? `Atualizando ${progresso}` : "Atualizar agora"}
            </Button>
            <Button variant="outline" onClick={aoBaixar} disabled={carregando || testeQ.isLoading || semDados}>
              <FileSpreadsheet className="mr-2 h-4 w-4" /> Baixar planilha
            </Button>
            <div className="ml-auto text-right text-xs text-muted-foreground">
              <div>Última atualização: {ultimaAtualizacao ? `${dataHoraBrasilia(ultimaAtualizacao)} (Brasília)` : "—"}</div>
              <div>Automática de segunda a sexta, depois do DJEN Servidor e do Kurier. Refaz os últimos 5 dias úteis.</div>
            </div>
          </CardContent>
        </Card>

        {carregando && (
          <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando a comparação…
          </div>
        )}
        {semDados && !erro && (
          <div className="rounded-md border px-3 py-6 text-center text-sm text-muted-foreground">
            Nenhuma comparação gravada neste período. Use Atualizar agora para calcular.
          </div>
        )}

        {!carregando && !semDados && (
          <Tabs value={aba} onValueChange={(v) => definir({ aba: v === "resumo" ? null : v, termo: null, cat: null, q: null })}>
            <TabsList className="h-auto flex-wrap justify-start">
              <TabsTrigger value="resumo">Resumo</TabsTrigger>
              <TabsTrigger value="termo">Por termo</TabsTrigger>
              <TabsTrigger value="tribunal">Por tribunal</TabsTrigger>
              <TabsTrigger value="so-kurier">Só no Kurier ({soKurier.length})</TabsTrigger>
              <TabsTrigger value="aproximados">Aproximados ({aproximados.length})</TabsTrigger>
              <TabsTrigger value="teste">Teste sem Kurier ({testeQ.isLoading ? "…" : itensTeste.length})</TabsTrigger>
              <TabsTrigger value="outro-termo">Outro termo ({totais.id_outro})</TabsTrigger>
              <TabsTrigger value="veredito">O que pode sair do Kurier</TabsTrigger>
            </TabsList>

            <TabsContent value="resumo">
              <Card>
                <CardHeader><CardTitle>Resumo de {dataBr(de)} a {dataBr(ate)}</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <Kpi rotulo="Registros do Kurier" valor={totais.kurier} />
                    <Kpi rotulo="Mesmo ID do DJEN na Teste" valor={totais.id + totais.id_outro} tom="ok" />
                    <Kpi rotulo="Aproximados confirmados" valor={totais.aprox_conf} tom="ok" />
                    <Kpi rotulo="Aproximados não confirmados" valor={totais.aprox_nao} tom="perda" />
                    <Kpi rotulo="Fora do DJEN" valor={totais.fora} tom="alerta" />
                    <Kpi rotulo="Termo não consta da publicação" valor={totais.nao_consta} tom="alerta" />
                    <Kpi rotulo="Com o termo, ainda não capturadas" valor={totais.nao_capturada} tom="perda" />
                    <Kpi rotulo="Perdas reais após a conferência manual" valor={ind.perdas} tom="perda" />
                    <Kpi rotulo="Cobertura sobre tudo o que o Kurier entregou" valor={percentual(ind.coberturaTotal)} />
                    <Kpi rotulo="Cobertura do que é alcançável por nome no DJEN" valor={percentual(ind.coberturaAlcancavel)} tom="ok" />
                    <Kpi rotulo="Registros da Teste" valor={totais.teste} />
                    <Kpi rotulo="Teste sem o mesmo ID no Kurier" valor={totais.teste_sem_kurier} />
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Dia</TableHead>
                        <TableHead className="text-right">Kurier</TableHead>
                        <TableHead className="text-right">Capturado</TableHead>
                        <TableHead className="text-right">Fora do DJEN</TableHead>
                        <TableHead className="text-right">Termo não consta</TableHead>
                        <TableHead className="text-right">Em aberto</TableHead>
                        <TableHead className="text-right">Teste</TableHead>
                        <TableHead>Atualizado em</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dias.map((d) => {
                        const t = somarTotais([d.totais]);
                        return (
                          <TableRow key={d.data}>
                            <TableCell className="font-medium">{dataBr(d.data)}</TableCell>
                            <TableCell className="text-right">{t.kurier}</TableCell>
                            <TableCell className="text-right text-emerald-600">{capturado(t)}</TableCell>
                            <TableCell className="text-right">{t.fora}</TableCell>
                            <TableCell className="text-right">{t.nao_consta}</TableCell>
                            <TableCell className="text-right font-semibold text-destructive">{t.nao_capturada + t.aprox_nao}</TableCell>
                            <TableCell className="text-right">{t.teste}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{dataHoraBrasilia(d.atualizado_em)}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="termo">
              <TabelaTotais titulo="Por termo monitorado" primeira="Termo" linhas={porTermo} />
            </TabsContent>
            <TabsContent value="tribunal">
              <TabelaTotais titulo="Por tribunal ou diário" primeira="Tribunal/diário" linhas={porTribunal} />
            </TabsContent>

            <TabsContent value="so-kurier">
              <ListaItens
                titulo="Registros do Kurier sem correspondência na Teste"
                itens={filtrar(soKurier)} total={soKurier.length} lado="kurier"
                categorias={["nao_capturada", "termo_nao_consta", "fora_djen"]}
                termos={termosDaLista} filtroTermo={filtroTermo} filtroCat={filtroCat} busca={busca} definir={definir} abrir={setAberto}
              />
            </TabsContent>
            <TabsContent value="aproximados">
              <ListaItens
                titulo="Mesmo processo na Teste, com outro ID do DJEN"
                itens={filtrar(aproximados)} total={aproximados.length} lado="kurier"
                categorias={["aproximado_nao_confirmado", "aproximado_confirmado"]}
                termos={termosDaLista} filtroTermo={filtroTermo} filtroCat={filtroCat} busca={busca} definir={definir} abrir={setAberto}
              />
            </TabsContent>
            <TabsContent value="teste">
              {testeQ.isLoading ? (
                <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Carregando…</div>
              ) : (
                <ListaItens
                  titulo="O que a Teste achou e o Kurier não trouxe com o mesmo ID"
                  itens={filtrar(itensTeste)} total={itensTeste.length} lado="teste"
                  categorias={["teste_exclusiva", "teste_mesmo_processo"]}
                  termos={termosDaLista} filtroTermo={filtroTermo} filtroCat={filtroCat} busca={busca} definir={definir} abrir={setAberto}
                />
              )}
            </TabsContent>

            <TabsContent value="outro-termo">
              <Card>
                <CardHeader><CardTitle>Capturados na Teste sob outro termo</CardTitle></CardHeader>
                <CardContent>
                  <p className="mb-3 text-sm text-muted-foreground">Não são perdas: a publicação está na coordenação, ligada a outro termo.</p>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Termo no Kurier</TableHead>
                        <TableHead>Termo de captura na Teste</TableHead>
                        <TableHead className="text-right">Registros</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {outroTermo.map((o) => (
                        <TableRow key={`${o.termo_kurier}|${o.termo_teste}`}>
                          <TableCell>{o.termo_kurier}</TableCell>
                          <TableCell>{o.termo_teste}</TableCell>
                          <TableCell className="text-right">{o.registros}</TableCell>
                        </TableRow>
                      ))}
                      {outroTermo.length === 0 && <LinhaVazia colunas={3} />}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="veredito">
              <div className="space-y-4">
                <Card>
                  <CardHeader><CardTitle>O que pode sair do Kurier</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="dias-liberar">Dias úteis seguidos sem perda real para liberar um termo</Label>
                        <Input
                          disabled={configQ.isLoading || salvarDias.isPending} id="dias-liberar" type="number" min={1} max={60} className="w-28" value={diasDigitados}
                          onChange={(e) => setDiasDigitados(e.target.value)} onBlur={aoSalvarDias}
                          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="minimo-publicacoes">Mínimo de publicações do Kurier para liberar</Label>
                        <Input id="minimo-publicacoes" type="number" min={1} max={10000} className="w-28"
                          value={minimoDigitado} onChange={(e) => setMinimoDigitado(e.target.value)} onBlur={aoSalvarDias}
                          disabled={configQ.isLoading || salvarDias.isPending}
                          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
                      </div>
                      <p className="max-w-2xl text-xs text-muted-foreground">
                        O veredito usa os últimos {DIAS_HISTORICO} dias comparados, não só o período escolhido acima. Perda real é a publicação
                        em que o termo consta e a Teste não capturou, descontado o que a conferência manual marcou como ruído, sem interesse ou mesma publicação. Termos com menos de {minimoPublicacoes} publicações na janela ficam como Pouco movimento — aguardar.
                      </p>
                    </div>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Termo</TableHead>
                          <TableHead>Situação</TableHead>
                          <TableHead className="text-right">Dias observados</TableHead>
                          <TableHead className="text-right">Seguidos sem perda</TableHead>
                          <TableHead className="text-right">Perdas na janela</TableHead>
                          <TableHead className="text-right">Kurier na janela</TableHead>
                          <TableHead>Leitura</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {vereditos.map((v) => (
                          <TableRow key={v.termo}>
                            <TableCell className="font-medium">{v.termo}</TableCell>
                            <TableCell><Badge variant="outline" className={`whitespace-nowrap ${TOM_VEREDITO[v.situacao]}`}>{ROTULO_VEREDITO[v.situacao]}</Badge></TableCell>
                            <TableCell className="text-right">{v.situacao === "sem_base" ? "—" : v.diasObservados}</TableCell>
                            <TableCell className="text-right">{v.situacao === "sem_base" ? "—" : v.diasSemPerda}</TableCell>
                            <TableCell className="text-right">{v.situacao === "sem_base" ? "—" : v.perdasNaJanela}</TableCell>
                            <TableCell className="text-right">{v.kurier}</TableCell>
                            <TableCell className="max-w-[520px] text-xs text-muted-foreground">{v.leitura}</TableCell>
                          </TableRow>
                        ))}
                        {vereditos.length === 0 && <LinhaVazia colunas={7} />}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>Diários que dependem do Kurier</CardTitle></CardHeader>
                  <CardContent>
                    <p className="mb-3 text-sm text-muted-foreground">
                      Fontes fora do DJEN no período escolhido. A Teste não consulta esses diários; sem o Kurier, essas publicações deixam de chegar.
                    </p>
                    <Table>
                      <TableHeader>
                        <TableRow><TableHead>Diário</TableHead><TableHead className="text-right">Registros</TableHead></TableRow>
                      </TableHeader>
                      <TableBody>
                        {fontesFora.map((f) => (
                          <TableRow key={f.tribunal}><TableCell>{f.tribunal}</TableCell><TableCell className="text-right">{f.registros}</TableCell></TableRow>
                        ))}
                        {fontesFora.length === 0 && <LinhaVazia colunas={2} />}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </div>
      <ConferenciaManualSheet item={aberto} onClose={() => setAberto(null)} />
    </MainLayout>
  );
}

function Kpi({ rotulo, valor, tom }: { rotulo: string; valor: number | string; tom?: keyof typeof TOM }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-xs text-muted-foreground">{rotulo}</div>
      <div className={`text-2xl font-semibold ${tom ? TOM[tom] : "text-foreground"}`}>{valor}</div>
    </div>
  );
}

function LinhaVazia({ colunas }: { colunas: number }) {
  return (
    <TableRow>
      <TableCell colSpan={colunas} className="py-6 text-center text-sm text-muted-foreground">Nenhum registro.</TableCell>
    </TableRow>
  );
}

function TabelaTotais({ titulo, primeira, linhas }: { titulo: string; primeira: string; linhas: (TotaisComparacao & { nome: string })[] }) {
  return (
    <Card>
      <CardHeader><CardTitle>{titulo}</CardTitle></CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{primeira}</TableHead>
              <TableHead className="text-right">Kurier</TableHead>
              <TableHead className="text-right">ID na Teste</TableHead>
              <TableHead className="text-right">ID em outro termo</TableHead>
              <TableHead className="text-right">Aprox. confirmados</TableHead>
              <TableHead className="text-right">Aprox. não confirmados</TableHead>
              <TableHead className="text-right">Fora do DJEN</TableHead>
              <TableHead className="text-right">Termo não consta</TableHead>
              <TableHead className="text-right">Ainda não capturadas</TableHead>
              <TableHead className="text-right">Teste</TableHead>
              <TableHead className="text-right">Teste sem Kurier</TableHead>
              <TableHead className="text-right">% capturado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {linhas.map((l) => (
              <TableRow key={l.nome}>
                <TableCell className="font-medium">{l.nome}</TableCell>
                <TableCell className="text-right">{l.kurier}</TableCell>
                <TableCell className="text-right text-emerald-600">{l.id}</TableCell>
                <TableCell className="text-right">{l.id_outro}</TableCell>
                <TableCell className="text-right">{l.aprox_conf}</TableCell>
                <TableCell className={`text-right ${l.aprox_nao ? "font-semibold text-destructive" : ""}`}>{l.aprox_nao}</TableCell>
                <TableCell className={`text-right ${l.fora ? "text-amber-600" : ""}`}>{l.fora}</TableCell>
                <TableCell className={`text-right ${l.nao_consta ? "text-amber-600" : ""}`}>{l.nao_consta}</TableCell>
                <TableCell className={`text-right ${l.nao_capturada ? "font-semibold text-destructive" : ""}`}>{l.nao_capturada}</TableCell>
                <TableCell className="text-right">{l.teste}</TableCell>
                <TableCell className="text-right">{l.teste_sem_kurier}</TableCell>
                <TableCell className="text-right">{l.kurier > 0 ? percentual(capturado(l) / l.kurier) : "—"}</TableCell>
              </TableRow>
            ))}
            {linhas.length === 0 && <LinhaVazia colunas={12} />}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function ListaItens(p: {
  titulo: string;
  itens: ItemComparacao[];
  total: number;
  lado: "kurier" | "teste";
  categorias: string[];
  termos: string[];
  filtroTermo: string;
  filtroCat: string;
  busca: string;
  definir: (novos: Record<string, string | null>) => void;
  abrir: (i: ItemComparacao) => void;
}) {
  const visiveis = p.itens.slice(0, LIMITE_LINHAS);
  return (
    <Card>
      <CardHeader><CardTitle>{p.titulo}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label>Termo</Label>
            <Select value={p.filtroTermo} onValueChange={(v) => p.definir({ termo: v })}>
              <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos os termos</SelectItem>
                {p.termos.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Classificação</Label>
            <Select value={p.categorias.includes(p.filtroCat) ? p.filtroCat : TODOS} onValueChange={(v) => p.definir({ cat: v })}>
              <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todas</SelectItem>
                {p.categorias.map((c) => <SelectItem key={c} value={c}>{rotuloCategoria(c)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor={`busca-${p.lado}-${p.categorias[0]}`}>Buscar</Label>
            <Input
              id={`busca-${p.lado}-${p.categorias[0]}`} className="w-64" placeholder="Processo, ID ou tribunal"
              value={p.busca} onChange={(e) => p.definir({ q: e.target.value })}
            />
          </div>
          <div className="ml-auto text-xs text-muted-foreground">{p.itens.length} de {p.total} registro(s)</div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Termo</TableHead>
                <TableHead>Dia</TableHead>
                <TableHead>{p.lado === "kurier" ? "Diário" : "Tribunal"}</TableHead>
                <TableHead>Processo</TableHead>
                <TableHead>ID DJEN</TableHead>
                {p.lado === "kurier" && <TableHead>ID Kurier</TableHead>}
                <TableHead>Classificação</TableHead>
                <TableHead>O que foi verificado</TableHead>
                <TableHead>Conferência manual</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visiveis.map((i) => (
                <TableRow key={i.id} className="cursor-pointer" onClick={() => p.abrir(i)}>
                  <TableCell className="max-w-[220px] truncate" title={i.termo ?? ""}>{i.termo ?? "—"}</TableCell>
                  <TableCell>{dataBr(i.data)}</TableCell>
                  <TableCell>{i.tribunal ?? "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{i.processo ?? "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{i.id_djen ?? "—"}</TableCell>
                  {p.lado === "kurier" && <TableCell className="font-mono text-xs">{i.id_kurier ?? "—"}</TableCell>}
                  <TableCell className={`whitespace-nowrap ${ehPerdaReal(i) ? "font-semibold text-destructive" : TOM[CATEGORIAS[i.categoria]?.tom ?? "neutro"]}`}>
                    {rotuloCategoria(i.categoria)}
                  </TableCell>
                  <TableCell className="max-w-[360px] text-xs text-muted-foreground">{i.motivo ?? "—"}</TableCell>
                  <TableCell>
                    {i.conferencia_manual ? <Badge variant="secondary">{rotuloMarca(i.conferencia_manual)}</Badge> : <span className="text-xs text-muted-foreground">Conferir</span>}
                  </TableCell>
                </TableRow>
              ))}
              {visiveis.length === 0 && <LinhaVazia colunas={p.lado === "kurier" ? 9 : 8} />}
            </TableBody>
          </Table>
        </div>
        {p.itens.length > LIMITE_LINHAS && (
          <div className="text-xs text-muted-foreground">Mostrando {LIMITE_LINHAS} de {p.itens.length}. Filtre ou baixe a planilha para ver tudo.</div>
        )}
      </CardContent>
    </Card>
  );
}
