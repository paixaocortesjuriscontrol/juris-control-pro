import { APP_VERSION } from "@/constants/version";
import { useState, useMemo, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Archive, ArchiveRestore, History, Newspaper, Filter, Search, Users, Power, PowerOff, Copy, FileText, FileType, Building2, BookOpen } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import {
  useMonitoramentosDjen,
  useTermosDjenPaginados,
  buscarTodosTermosDjen,
  textoBuscaTermosDjen,
  TERMOS_DJEN_POR_PAGINA,
  MonitoramentoDjen,
  FiltrosTermosDjen,
} from "@/hooks/useMonitoramentosDjen";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { MonitoramentoDialog, TRIBUNAIS_DISPONIVEIS } from "@/components/djen/MonitoramentoDialog";
import { AuditoriaDjenDialog } from "@/components/djen/AuditoriaDjenDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { gerarRelatorioTermosDjen } from "@/utils/gerarRelatorioTermosDjen";
import { gerarRelatorioTermosDjenDocx } from "@/utils/gerarRelatorioTermosDjenDocx";
import { gerarRelatorioTermosDjenPorTribunal } from "@/utils/gerarRelatorioTermosDjenPorTribunal";
import { toast } from "sonner";

// Hook para buscar coordenações do usuário logado (ou todas se admin)
function useCoordenacoesFiltradas(isAdmin: boolean, userId: string | undefined) {
  return useQuery({
    queryKey: ["coordenacoes-usuario", userId, isAdmin],
    queryFn: async () => {
      if (!userId) return [];

      if (isAdmin) {
        const { data, error } = await supabase
          .from("coordenacoes")
          .select("id, nome, area")
          .order("nome");
        if (error) throw error;
        return data || [];
      }

      const { data, error } = await supabase
        .from("membros_coordenacao")
        .select("coordenacao_id, coordenacoes(id, nome, area)")
        .eq("usuario_id", userId);

      if (error) throw error;

      const coordenacoes = (data || [])
        .map((m: any) => m.coordenacoes)
        .filter(Boolean);

      // Inclui também coordenações onde o usuário é o coordenador
      const { data: coordsAsCoordenador, error: coordError } = await supabase
        .from("coordenacoes")
        .select("id, nome, area")
        .eq("coordenador_id", userId);

      if (coordError) throw coordError;

      coordenacoes.push(...(coordsAsCoordenador || []));

      const seen = new Set<string>();
      return coordenacoes.filter((c: any) => {
        if (seen.has(c.id)) return false;
        seen.add(c.id);
        return true;
      });
    },
    enabled: !!userId,
  });
}

export default function TermosDjen() {
  const { user } = useAuth();
  const { isAdmin } = useUserRole();

  const { data: coordenacoes = [], isLoading: loadingCoordenacoes } = useCoordenacoesFiltradas(
    isAdmin,
    user?.id
  );

  const [coordenacaoFiltro, setCoordenacaoFiltro] = useState<string>("__all__");
  const [tipoFiltro, setTipoFiltro] = useState<string>("todos");
  const [tribunalFiltro, setTribunalFiltro] = useState<string>("todos");
  const [statusFiltro, setStatusFiltro] = useState<string>("todos");
  const [kurierFiltro, setKurierFiltro] = useState<string>("todos");
  const [termoBusca, setTermoBusca] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMonitoramento, setEditingMonitoramento] = useState<MonitoramentoDjen | null>(null);
  const [duplicatingMonitoramento, setDuplicatingMonitoramento] = useState<MonitoramentoDjen | null>(null);
  const [auditoriaTarget, setAuditoriaTarget] = useState<MonitoramentoDjen | null>(null);
  const [arquivadosFiltro, setArquivadosFiltro] = useState<string>("ativos");

  const [pagina, setPagina] = useState(0);
  const [gerandoRelatorio, setGerandoRelatorio] = useState(false);
  const buscaAplicada = useDebouncedValue(termoBusca, 400);

  const {
    contagensPublicacoes,
    atualizarMonitoramento,
    arquivarMonitoramento,
  } = useMonitoramentosDjen({ apenasContagens: true });

  // Criar mapa de nomes de coordenações
  const coordNomeMap = new Map<string, string>(
    coordenacoes.map((c: any) => [c.id, c.nome])
  );

  const idsCoordenacoes = coordenacoes.map((c: any) => c.id as string).sort().join(",");

  // Filtros aplicados no servidor: a lista vem em páginas, não inteira.
  const filtros = useMemo<FiltrosTermosDjen>(() => ({
    coordenacoesPermitidas: isAdmin ? null : (idsCoordenacoes ? idsCoordenacoes.split(",") : []),
    coordenacaoId: coordenacaoFiltro !== "__all__" ? coordenacaoFiltro : null,
    tipo: tipoFiltro !== "todos" ? tipoFiltro : null,
    tribunal: tribunalFiltro !== "todos" ? tribunalFiltro : null,
    status: statusFiltro === "ativo" || statusFiltro === "pausado" ? statusFiltro : null,
    kurier: kurierFiltro === "somente" || kurierFiltro === "excluir" ? kurierFiltro : null,
    arquivados: (isAdmin ? arquivadosFiltro : "ativos") as FiltrosTermosDjen["arquivados"],
    busca: textoBuscaTermosDjen(buscaAplicada),
  }), [isAdmin, idsCoordenacoes, coordenacaoFiltro, tipoFiltro, tribunalFiltro, statusFiltro, kurierFiltro, arquivadosFiltro, buscaAplicada]);

  const chaveFiltros = JSON.stringify(filtros);
  useEffect(() => { setPagina(0); }, [chaveFiltros]);

  const { data: paginaAtual, isLoading, isFetching } = useTermosDjenPaginados(filtros, pagina, !loadingCoordenacoes);
  const monitoramentosFiltrados = paginaAtual?.itens ?? [];
  const totalFiltrado = paginaAtual?.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(totalFiltrado / TERMOS_DJEN_POR_PAGINA));

  // Se a página atual deixou de existir (ex.: itens saíram do filtro), volta para a última.
  useEffect(() => {
    if (paginaAtual && pagina > 0 && pagina >= totalPaginas) setPagina(totalPaginas - 1);
  }, [paginaAtual, pagina, totalPaginas]);

  const contagemPorTermo = useMemo(
    () => new Map(contagensPublicacoes.map((c) => [c.monitoramento_id, c])),
    [contagensPublicacoes]
  );

  const tribunaisDisponiveis = useMemo(() => TRIBUNAIS_DISPONIVEIS.map((t) => t.id).sort(), []);
  const tiposDisponiveis = ["advogado", "geral", "palavra-chave", "parte", "processo"];

  /** Relatórios usam todos os termos do filtro, não só a página exibida. */
  const carregarTodosDoFiltro = async (): Promise<MonitoramentoDjen[] | null> => {
    setGerandoRelatorio(true);
    try {
      const lista = await buscarTodosTermosDjen(filtros);
      if (lista.length === 0) {
        toast.error("Não há termos para incluir no relatório com os filtros atuais.");
        return null;
      }
      return lista;
    } catch (e: any) {
      console.error(e);
      toast.error("Erro ao carregar os termos: " + (e?.message || "desconhecido"));
      return null;
    } finally {
      setGerandoRelatorio(false);
    }
  };

  const filtrosAtivos =
    coordenacaoFiltro !== "__all__" ||
    tipoFiltro !== "todos" ||
    tribunalFiltro !== "todos" ||
    statusFiltro !== "todos" ||
    kurierFiltro !== "todos" ||
    termoBusca.trim() !== "";

  const limparFiltros = () => {
    setCoordenacaoFiltro("__all__");
    setTipoFiltro("todos");
    setTribunalFiltro("todos");
    setStatusFiltro("todos");
    setKurierFiltro("todos");
    setTermoBusca("");
  };

  const handleNovo = () => {
    setEditingMonitoramento(null);
    setDuplicatingMonitoramento(null);
    setDialogOpen(true);
  };

  const handleEditar = (m: MonitoramentoDjen) => {
    setEditingMonitoramento(m);
    setDuplicatingMonitoramento(null);
    setDialogOpen(true);
  };

  const handleDuplicar = (m: MonitoramentoDjen) => {
    setEditingMonitoramento(null);
    setDuplicatingMonitoramento(m);
    setDialogOpen(true);
  };

  const handleGerarRelatorio = async () => {
    const todosDoFiltro = await carregarTodosDoFiltro();
    if (!todosDoFiltro) return;
    const filtrosDesc: string[] = [];
    if (coordenacaoFiltro !== "__all__") {
      const nome = coordNomeMap.get(coordenacaoFiltro) || coordenacaoFiltro;
      filtrosDesc.push(`Coordenação: ${nome}`);
    }
    if (tipoFiltro !== "todos") filtrosDesc.push(`Tipo: ${tipoFiltro}`);
    if (tribunalFiltro !== "todos") {
      filtrosDesc.push(`Tribunal: ${tribunalFiltro === "sem-tribunal" ? "Sem tribunal (todos)" : tribunalFiltro}`);
    }
    if (statusFiltro !== "todos") filtrosDesc.push(`Status: ${statusFiltro === "ativo" ? "Ativos" : "Pausados"}`);
    if (termoBusca.trim()) filtrosDesc.push(`Busca: "${termoBusca.trim()}"`);

    let tituloCoord = "Todas as coordenações";
    if (coordenacaoFiltro !== "__all__") {
      tituloCoord = coordNomeMap.get(coordenacaoFiltro) || "Coordenação";
    } else if (!isAdmin && coordenacoes.length === 1) {
      tituloCoord = (coordenacoes[0] as any).nome;
    }

    try {
      gerarRelatorioTermosDjen({
        monitoramentos: todosDoFiltro,
        coordNomeMap,
        filtrosDescricao: filtrosDesc,
        tituloCoordenacao: tituloCoord,
      });
      toast.success("Relatório gerado com sucesso");
    } catch (e: any) {
      console.error(e);
      toast.error("Erro ao gerar relatório: " + (e?.message || "desconhecido"));
    }
  };

  const handleGerarRelatorioDocx = async () => {
    const todosDoFiltro = await carregarTodosDoFiltro();
    if (!todosDoFiltro) return;
    const filtrosDesc: string[] = [];
    if (coordenacaoFiltro !== "__all__") {
      const nome = coordNomeMap.get(coordenacaoFiltro) || coordenacaoFiltro;
      filtrosDesc.push(`Coordenação: ${nome}`);
    }
    if (tipoFiltro !== "todos") filtrosDesc.push(`Tipo: ${tipoFiltro}`);
    if (tribunalFiltro !== "todos") {
      filtrosDesc.push(`Tribunal: ${tribunalFiltro === "sem-tribunal" ? "Sem tribunal (todos)" : tribunalFiltro}`);
    }
    if (statusFiltro !== "todos") filtrosDesc.push(`Status: ${statusFiltro === "ativo" ? "Ativos" : "Pausados"}`);
    if (termoBusca.trim()) filtrosDesc.push(`Busca: "${termoBusca.trim()}"`);

    let tituloCoord = "Todas as coordenações";
    if (coordenacaoFiltro !== "__all__") {
      tituloCoord = coordNomeMap.get(coordenacaoFiltro) || "Coordenação";
    } else if (!isAdmin && coordenacoes.length === 1) {
      tituloCoord = (coordenacoes[0] as any).nome;
    }

    try {
      await gerarRelatorioTermosDjenDocx({
        monitoramentos: todosDoFiltro,
        coordNomeMap,
        filtrosDescricao: filtrosDesc,
        tituloCoordenacao: tituloCoord,
      });
      toast.success("Relatório DOCX gerado com sucesso");
    } catch (e: any) {
      console.error(e);
      toast.error("Erro ao gerar DOCX: " + (e?.message || "desconhecido"));
    }
  };

  const handleGerarRelatorioPorTribunal = async () => {
    const todosDoFiltro = await carregarTodosDoFiltro();
    if (!todosDoFiltro) return;
    const filtrosDesc: string[] = [];
    if (coordenacaoFiltro !== "__all__") {
      const nome = coordNomeMap.get(coordenacaoFiltro) || coordenacaoFiltro;
      filtrosDesc.push(`Coordenação: ${nome}`);
    }
    if (tipoFiltro !== "todos") filtrosDesc.push(`Tipo: ${tipoFiltro}`);
    if (tribunalFiltro !== "todos") {
      filtrosDesc.push(`Tribunal: ${tribunalFiltro === "sem-tribunal" ? "Sem tribunal (todos)" : tribunalFiltro}`);
    }
    if (statusFiltro !== "todos") filtrosDesc.push(`Status: ${statusFiltro === "ativo" ? "Ativos" : "Pausados"}`);
    if (termoBusca.trim()) filtrosDesc.push(`Busca: "${termoBusca.trim()}"`);

    let tituloCoord = "Todas as coordenações";
    if (coordenacaoFiltro !== "__all__") {
      tituloCoord = coordNomeMap.get(coordenacaoFiltro) || "Coordenação";
    } else if (!isAdmin && coordenacoes.length === 1) {
      tituloCoord = (coordenacoes[0] as any).nome;
    }

    try {
      gerarRelatorioTermosDjenPorTribunal({
        monitoramentos: todosDoFiltro,
        filtrosDescricao: filtrosDesc,
        tituloCoordenacao: tituloCoord,
        incluirInativos: statusFiltro !== "ativo",
      });
      toast.success("Relatório por tribunal gerado com sucesso");
    } catch (e: any) {
      console.error(e);
      toast.error("Erro ao gerar relatório: " + (e?.message || "desconhecido"));
    }
  };

  return (
    <MainLayout
      title="Termos DJEN"
      subtitle="Gerencie os monitoramentos do Diário de Justiça Eletrônico Nacional por termos, advogado ou processo"
    >
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <Newspaper className="h-5 w-5" />
                  Monitoramentos Cadastrados
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  {isAdmin
                    ? "Exibindo os monitoramentos de todas as coordenações"
                    : "Exibindo monitoramentos das suas coordenações"}
                  {` • ${totalFiltrado.toLocaleString("pt-BR")} ${filtrosAtivos ? "com os filtros" : "no total"}`}
                </CardDescription>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <Button
                  onClick={handleGerarRelatorio}
                  size="sm"
                  variant="outline"
                  className="gap-2 w-full sm:w-auto"
                  disabled={isLoading || gerandoRelatorio || totalFiltrado === 0}
                  title="Gerar PDF dos termos exibidos (respeita os filtros)"
                >
                  <FileText className="h-4 w-4" />
                  Gerar Relatório PDF
                </Button>
                <Button
                  onClick={handleGerarRelatorioDocx}
                  size="sm"
                  variant="outline"
                  className="gap-2 w-full sm:w-auto"
                  disabled={isLoading || gerandoRelatorio || totalFiltrado === 0}
                  title="Gerar DOCX dos termos exibidos (respeita os filtros)"
                >
                  <FileType className="h-4 w-4" />
                  Gerar Relatório DOC
                </Button>
                <Button
                  onClick={handleGerarRelatorioPorTribunal}
                  size="sm"
                  variant="outline"
                  className="gap-2 w-full sm:w-auto"
                  disabled={isLoading || gerandoRelatorio || totalFiltrado === 0}
                  title="Gerar PDF agrupado por tribunal (respeita os filtros)"
                >
                  <Building2 className="h-4 w-4" />
                  Gerar PDF por Tribunal
                </Button>
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="gap-2 w-full sm:w-auto"
                  title="Abrir manual em PDF"
                >
                  <a href={`/manuais/Manual_Termos_DJEN_v${APP_VERSION}.pdf`} download={`Manual_Termos_DJEN_v${APP_VERSION}.pdf`}>
                    <BookOpen className="h-4 w-4" />
                    Manual
                  </a>
                </Button>
                <Button onClick={handleNovo} size="sm" className="gap-2 w-full sm:w-auto">
                  <Plus className="h-4 w-4" />
                  Novo Monitoramento
                </Button>
              </div>
            </div>

            {/* Linha de Filtros */}
            <div className="flex flex-col lg:flex-row gap-2 p-3 bg-muted/30 rounded-lg border">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Filter className="w-4 h-4" />
                <span className="font-medium">Filtros:</span>
              </div>
              <div className="flex flex-wrap gap-2 flex-1">
                {/* Busca por termo */}
                <div className="relative w-full sm:w-[200px]">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar termo, OAB..."
                    value={termoBusca}
                    onChange={(e) => setTermoBusca(e.target.value)}
                    className="pl-8 h-9"
                  />
                </div>

                {/* Filtro por coordenação */}
                {coordenacoes.length > 1 && (
                  <Select value={coordenacaoFiltro} onValueChange={setCoordenacaoFiltro}>
                    <SelectTrigger className="w-full sm:w-[200px] h-9">
                      <Users className="h-4 w-4 mr-2 text-muted-foreground" />
                      <SelectValue placeholder="Coordenação" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">Todas as coordenações</SelectItem>
                      {coordenacoes.map((c: any) => (
                        <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {/* Filtro por tipo */}
                <Select value={tipoFiltro} onValueChange={setTipoFiltro}>
                  <SelectTrigger className="w-full sm:w-[150px] h-9">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos tipos</SelectItem>
                    {tiposDisponiveis.map((tipo) => (
                      <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Filtro por tribunal */}
                <Select value={tribunalFiltro} onValueChange={setTribunalFiltro}>
                  <SelectTrigger className="w-full sm:w-[180px] h-9">
                    <SelectValue placeholder="Tribunal" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos tribunais</SelectItem>
                    <SelectItem value="sem-tribunal">Sem tribunal (todos)</SelectItem>
                    {tribunaisDisponiveis.map((trib) => (
                      <SelectItem key={trib} value={trib}>{trib}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Filtro por status */}
                <Select value={statusFiltro} onValueChange={setStatusFiltro}>
                  <SelectTrigger className="w-full sm:w-[130px] h-9">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos status</SelectItem>
                    <SelectItem value="ativo">Ativos</SelectItem>
                    <SelectItem value="pausado">Pausados</SelectItem>
                  </SelectContent>
                </Select>

                {/* Filtro Somente Kurier */}
                <Select value={kurierFiltro} onValueChange={setKurierFiltro}>
                  <SelectTrigger className="w-full sm:w-[170px] h-9">
                    <SelectValue placeholder="Kurier" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos (Kurier)</SelectItem>
                    <SelectItem value="somente">Somente Kurier</SelectItem>
                    <SelectItem value="excluir">Excluir Somente Kurier</SelectItem>
                  </SelectContent>
                </Select>

                {/* Filtro Arquivados (somente admin) */}
                {isAdmin && (
                  <Select value={arquivadosFiltro} onValueChange={setArquivadosFiltro}>
                    <SelectTrigger className="w-full sm:w-[150px] h-9">
                      <Archive className="h-4 w-4 mr-2 text-muted-foreground" />
                      <SelectValue placeholder="Arquivados" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ativos">Apenas ativos</SelectItem>
                      <SelectItem value="arquivados">Apenas arquivados</SelectItem>
                      <SelectItem value="todos">Ativos + arquivados</SelectItem>
                    </SelectContent>
                  </Select>
                )}

                {filtrosAtivos && (
                  <Button variant="ghost" size="sm" onClick={limparFiltros} className="h-9">
                    Limpar
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading || loadingCoordenacoes ? (
            <div className="text-center py-8 text-muted-foreground">Carregando...</div>
          ) : monitoramentosFiltrados.length === 0 ? (
            <div className="text-center py-12">
              <Newspaper className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
              {filtrosAtivos ? (
                <>
                  <p className="text-muted-foreground font-medium">Nenhum monitoramento encontrado com os filtros aplicados</p>
                  <Button variant="link" onClick={limparFiltros} className="mt-2">Limpar filtros</Button>
                </>
              ) : (
                <>
                  <p className="text-muted-foreground font-medium">Nenhum monitoramento cadastrado</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Clique em "Novo Monitoramento" para começar a configurar alertas do DJEN.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto -mx-6">
              <Table className="min-w-[900px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6 w-[90px]">Tipo</TableHead>
                    <TableHead className="w-[220px]">Termo</TableHead>
                    <TableHead className="hidden sm:table-cell w-[110px]">OAB/UF</TableHead>
                    <TableHead className="hidden md:table-cell w-[220px]">Coordenação</TableHead>
                    <TableHead className="hidden md:table-cell w-[140px]">Tribunais</TableHead>
                    <TableHead className="w-[80px]">Status</TableHead>
                    <TableHead className="hidden sm:table-cell w-[130px]">Publicações</TableHead>
                    <TableHead className="text-right pr-6 w-[160px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monitoramentosFiltrados.map((m) => {
                    const contagem = contagemPorTermo.get(m.id);
                    const pubCount = contagem?.total || 0;
                    const naoLidas = contagem?.nao_lidas || 0;

                    return (
                      <TableRow key={m.id}>
                        <TableCell className="pl-6">
                          <Badge variant="outline">{m.tipo}</Badge>
                        </TableCell>
                        <TableCell className="font-medium max-w-[200px]">
                          <div className="truncate" title={m.termo_busca}>{m.termo_busca}</div>
                          {m.descricao && (
                            <div className="text-xs text-muted-foreground truncate" title={m.descricao}>
                              {m.descricao}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-sm">
                          {m.oab && m.uf ? `${m.oab}/${m.uf}` : '-'}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm">
                          {m.coordenacao_id
                            ? coordNomeMap.get(m.coordenacao_id) || m.coordenacao_id.slice(0, 8) + "…"
                            : <span className="text-muted-foreground text-xs">Sem coordenação</span>}
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {m.tribunais && m.tribunais.length > 0 ? (
                            <div className="flex flex-wrap gap-1 max-w-[160px]">
                              {m.tribunais.length <= 2 ? (
                                m.tribunais.map((t: string) => (
                                  <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
                                ))
                              ) : (
                                <>
                                  <Badge variant="secondary" className="text-xs">{m.tribunais[0]}</Badge>
                                  <Badge variant="secondary" className="text-xs">+{m.tribunais.length - 1}</Badge>
                                </>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">Todos</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={m.ativo ? "default" : "secondary"}>
                            {m.ativo ? "Ativo" : "Pausado"}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          {pubCount > 0 ? (
                            <span className="flex items-center gap-1">
                              {pubCount}
                              {naoLidas > 0 && (
                                <Badge variant="destructive" className="text-xs">
                                  {naoLidas} nova{naoLidas > 1 ? 's' : ''}
                                </Badge>
                              )}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditar(m)}
                              title="Editar"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDuplicar(m)}
                              title="Duplicar"
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => atualizarMonitoramento.mutate({ id: m.id, ativo: !m.ativo })}
                              title={m.ativo ? "Pausar" : "Ativar"}
                            >
                              {m.ativo ? (
                                <PowerOff className="h-4 w-4" />
                              ) : (
                                <Power className="h-4 w-4" />
                              )}
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title={m.arquivado ? "Desarquivar" : "Arquivar"}
                                  disabled={!isAdmin}
                                >
                                  {m.arquivado ? (
                                    <ArchiveRestore className="h-4 w-4 text-primary" />
                                  ) : (
                                    <Archive className="h-4 w-4 text-destructive" />
                                  )}
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    {m.arquivado ? "Desarquivar monitoramento?" : "Arquivar monitoramento?"}
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    O monitoramento <strong>"{m.termo_busca}"</strong> será{" "}
                                    {m.arquivado
                                      ? "desarquivado e voltará a ser exibido na lista ativa."
                                      : "arquivado e ocultado da lista padrão. Nenhum dado será excluído e a ação ficará registrada na trilha de auditoria."}
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => arquivarMonitoramento.mutate({ id: m.id, arquivado: !m.arquivado })}
                                    className={m.arquivado ? "" : "bg-destructive text-destructive-foreground"}
                                  >
                                    {m.arquivado ? "Desarquivar" : "Arquivar"}
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                            {isAdmin && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setAuditoriaTarget(m)}
                                title="Trilha de auditoria"
                              >
                                <History className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-6 pt-4">
                <span className="text-sm text-muted-foreground">
                  {`${(pagina * TERMOS_DJEN_POR_PAGINA + 1).toLocaleString("pt-BR")}–${(pagina * TERMOS_DJEN_POR_PAGINA + monitoramentosFiltrados.length).toLocaleString("pt-BR")} de ${totalFiltrado.toLocaleString("pt-BR")}`}
                  {isFetching ? " • atualizando…" : ""}
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPagina(0)} disabled={pagina === 0}>
                    Primeira
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setPagina((p) => Math.max(0, p - 1))} disabled={pagina === 0}>
                    Anterior
                  </Button>
                  <span className="text-sm whitespace-nowrap">
                    Página {pagina + 1} de {totalPaginas.toLocaleString("pt-BR")}
                  </span>
                  <Button variant="outline" size="sm" onClick={() => setPagina((p) => Math.min(totalPaginas - 1, p + 1))} disabled={pagina >= totalPaginas - 1}>
                    Próxima
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setPagina(totalPaginas - 1)} disabled={pagina >= totalPaginas - 1}>
                    Última
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <MonitoramentoDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        monitoramento={editingMonitoramento}
        duplicateFrom={duplicatingMonitoramento}
        coordenacoesOverride={coordenacoes}
      />

      <AuditoriaDjenDialog
        open={!!auditoriaTarget}
        onOpenChange={(o) => { if (!o) setAuditoriaTarget(null); }}
        monitoramentoId={auditoriaTarget?.id || null}
        termoBusca={auditoriaTarget?.termo_busca}
      />
    </MainLayout>
  );
}
