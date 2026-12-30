import { baixarDocumentoArmazenado } from "@/utils/signedUrl";
import { useState, useEffect } from "react";
import {
  FileText,
  Filter,
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  Pencil,
  Trash2,
  ExternalLink,
  File,
  FileImage,
  FileSpreadsheet,
  FileType,
  Download,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useDocumentosPagina, useDocumentosTotais, useDeleteDocumento, type Documento } from "@/hooks/useDocumentos";
import { DocumentoDialog } from "@/components/documentos/DocumentoDialog";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { rotuloTipoDocumento, TIPOS_DOCUMENTO_FILTRO } from "@/lib/documentosBusca";


const Documentos = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [tipoFilter, setTipoFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDocumento, setSelectedDocumento] = useState<Documento | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [documentoToDelete, setDocumentoToDelete] = useState<string | null>(null);

  // A busca só vai ao banco depois de uma pausa na digitação.
  const [buscaAplicada, setBuscaAplicada] = useState("");
  const [pagina, setPagina] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setBuscaAplicada(searchQuery), 400);
    return () => clearTimeout(t);
  }, [searchQuery]);
  useEffect(() => { setPagina(0); }, [buscaAplicada, tipoFilter]);

  const { data: paginaAtual, isLoading, isFetching, isError, refetch } = useDocumentosPagina({
    pagina,
    busca: buscaAplicada,
    tipo: tipoFilter,
  });
  const { data: totais, isLoading: totaisCarregando } = useDocumentosTotais();
  const deleteDocumento = useDeleteDocumento();

  const filteredDocumentos = paginaAtual?.documentos ?? [];
  const temProxima = paginaAtual?.temProxima ?? false;
  const stats = totais ?? { total: 0, comProcesso: 0, semProcesso: 0 };

  const getFileIcon = (tipo: string | null) => {
    switch (tipo) {
      case "application/pdf":
      case "peticao":
      case "recurso":
      case "sentenca":
      case "acordao":
        return <FileText className="w-5 h-5 text-blue-500" />;
      case "application/msword":
      case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      case "contrato":
      case "procuracao":
        return <FileType className="w-5 h-5 text-purple-500" />;
      case "image/png":
      case "image/jpeg":
      case "image/jpg":
      case "comprovante":
        return <FileImage className="w-5 h-5 text-green-500" />;
      case "application/vnd.ms-excel":
      case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      case "text/csv":
      case "certidao":
        return <FileSpreadsheet className="w-5 h-5 text-amber-500" />;
      default:
        return <File className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return "-";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleEdit = (documento: Documento) => {
    setSelectedDocumento(documento);
    setDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    setDocumentoToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (documentoToDelete) {
      await deleteDocumento.mutateAsync(documentoToDelete);
      setDeleteDialogOpen(false);
      setDocumentoToDelete(null);
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setTipoFilter("all");
  };

  const hasActiveFilters = searchQuery || tipoFilter !== "all";

  return (
    <MainLayout
      title="Documentos"
      subtitle="Gerencie os documentos dos processos"
    >
      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totaisCarregando ? "…" : stats.total.toLocaleString("pt-BR")}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totaisCarregando ? "…" : stats.comProcesso.toLocaleString("pt-BR")}</p>
                <p className="text-xs text-muted-foreground">Vinculados</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totaisCarregando ? "…" : stats.semProcesso.toLocaleString("pt-BR")}</p>
                <p className="text-xs text-muted-foreground">Avulsos</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Buscar por nome, processo ou usuário..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={tipoFilter} onValueChange={setTipoFilter}>
              <SelectTrigger className="w-full md:w-[180px]" aria-label="Filtrar por tipo">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_DOCUMENTO_FILTRO.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button onClick={() => { setSelectedDocumento(null); setDialogOpen(true); }}>
              <Plus className="w-4 h-4 mr-2" />
              Novo Documento
            </Button>
          </div>

          {hasActiveFilters && (
            <div className="flex items-center gap-2 mt-4">
              <span className="text-sm text-muted-foreground">Filtros ativos:</span>
              {searchQuery && (
                <Badge variant="secondary" className="cursor-pointer" onClick={() => setSearchQuery("")}>
                  Busca: {searchQuery} ×
                </Badge>
              )}
              {tipoFilter !== "all" && (
                <Badge variant="secondary" className="cursor-pointer" onClick={() => setTipoFilter("all")}>
                  {TIPOS_DOCUMENTO_FILTRO.find(({ value }) => value === tipoFilter)?.label} ×
                </Badge>
              )}
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Limpar todos
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : isError ? (
            <div className="p-12 text-center">
              <h3 className="text-lg font-medium mb-2">Não foi possível carregar os documentos</h3>
              <p className="text-muted-foreground mb-4">A consulta demorou mais do que o esperado. Tente novamente.</p>
              <Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button>
            </div>
          ) : filteredDocumentos.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Nenhum documento encontrado</h3>
              <p className="text-muted-foreground mb-4">
                {hasActiveFilters
                  ? "Tente ajustar os filtros de busca"
                  : "Cadastre seu primeiro documento"}
              </p>
              {!hasActiveFilters && (
                <Button onClick={() => { setSelectedDocumento(null); setDialogOpen(true); }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Documento
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Documento</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Processo</TableHead>
                  <TableHead>Tamanho</TableHead>
                  <TableHead>Cadastrado por</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDocumentos.map((documento) => (
                  <TableRow key={documento.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {getFileIcon(documento.tipo)}
                        <span className="font-medium">{documento.nome}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={documento.tipo ? "secondary" : "outline"}>
                        {rotuloTipoDocumento(documento.tipo)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {documento.processo ? (
                        <Button
                          variant="link"
                          className="p-0 h-auto text-primary"
                          onClick={() => navigate(`/processos/${documento.processo_id}`)}
                        >
                          {documento.processo.numero}
                        </Button>
                      ) : (
                        <span className="text-muted-foreground">Avulso</span>
                      )}
                    </TableCell>
                    <TableCell>{formatFileSize(documento.tamanho_bytes)}</TableCell>
                    <TableCell>{documento.uploader?.nome || "-"}</TableCell>
                    <TableCell>
                      {format(parseISO(documento.created_at), "dd/MM/yyyy", { locale: ptBR })}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {documento.url && (
                            <DropdownMenuItem asChild>
                              <a href={documento.url} onClick={(e) => { if (/documentos_processos\//.test(documento.url || "")) { e.preventDefault(); void baixarDocumentoArmazenado(documento.url!, documento.nome || "documento"); } }} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="w-4 h-4 mr-2" />
                                Abrir Link
                              </a>
                            </DropdownMenuItem>
                          )}
                          {documento.processo_id && (
                            <DropdownMenuItem onClick={() => navigate(`/processos/${documento.processo_id}`)}>
                              <Eye className="w-4 h-4 mr-2" />
                              Ver Processo
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => handleEdit(documento)}>
                            <Pencil className="w-4 h-4 mr-2" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDelete(documento.id)}
                            className="text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {!isLoading && !isError && (pagina > 0 || temProxima) && (
            <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
              <span className="text-sm text-muted-foreground">
                Página {pagina + 1}{isFetching ? " · carregando…" : ""}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={pagina === 0 || isFetching} onClick={() => setPagina((p) => Math.max(0, p - 1))}>
                  Anterior
                </Button>
                <Button variant="outline" size="sm" disabled={!temProxima || isFetching} onClick={() => setPagina((p) => p + 1)}>
                  Próxima
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog */}
      <DocumentoDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        documento={selectedDocumento}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este documento? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
};

export default Documentos;
