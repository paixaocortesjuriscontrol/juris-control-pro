import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { DOCUMENTOS_POR_PAGINA, condicaoTipoDocumento, filtroBuscaDocumentos, intervaloPaginaDocumentos, termoBuscaDocumentos } from "@/lib/documentosBusca";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type Documento = {
  id: string;
  nome: string;
  tipo: string | null;
  url: string | null;
  tamanho_bytes: number | null;
  processo_id: string | null;
  pasta_id: string | null;
  uploaded_by: string | null;
  created_at: string;
  processo: {
    id: string;
    numero: string;
    assunto: string | null;
  } | null;
  uploader: {
    id: string;
    nome: string;
  } | null;
};

const SELECT_DOCUMENTO = `
  id,
  nome,
  tipo,
  url,
  tamanho_bytes,
  processo_id,
  pasta_id,
  uploaded_by,
  created_at,
  processo:processos!documentos_processo_id_fkey(id, numero, assunto),
  uploader:profiles!documentos_uploaded_by_fkey(id, nome)
`;

export type FiltrosDocumentos = { pagina: number; busca: string; tipo: string };

/**
 * Uma página da tela Documentos (50 por vez), com busca e tipo filtrados no banco.
 * A tabela tem dezenas de milhares de linhas: carregar tudo travava a tela.
 */
export function useDocumentosPagina({ pagina, busca, tipo }: FiltrosDocumentos) {
  const termo = termoBuscaDocumentos(busca);
  return useQuery({
    queryKey: ["documentos", "pagina", pagina, termo, tipo],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let processoIds: string[] = [];
      let usuarioIds: string[] = [];
      if (termo.length >= 3) {
        const [procs, users] = await Promise.all([
          supabase.from("processos").select("id").ilike("numero", `%${termo}%`).limit(50),
          supabase.from("profiles_basic" as any).select("id").ilike("nome", `%${termo}%`).limit(20),
        ]);
        processoIds = ((procs.data as any[]) || []).map((p) => p.id);
        usuarioIds = ((users.data as any[]) || []).map((u) => u.id);
      }

      const [de, ate] = intervaloPaginaDocumentos(pagina);
      let query = supabase
        .from("documentos")
        .select(SELECT_DOCUMENTO)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(de, ate);
      const condicaoTipo = condicaoTipoDocumento(tipo);
      if (condicaoTipo.operacao === "in") query = query.in("tipo", [...condicaoTipo.valores]);
      if (condicaoTipo.operacao === "notIn") query = query.not("tipo", "in", `(${condicaoTipo.valores.join(",")})`);
      if (condicaoTipo.operacao === "is") query = query.is("tipo", null);
      if (termo) query = query.or(filtroBuscaDocumentos(termo, processoIds, usuarioIds));

      const { data, error } = await query;
      if (error) throw error;
      const linhas = (data || []) as unknown as Documento[];
      return {
        documentos: linhas.slice(0, DOCUMENTOS_POR_PAGINA),
        temProxima: linhas.length > DOCUMENTOS_POR_PAGINA,
      };
    },
  });
}

/** Totais dos cartões; consulta separada para nunca segurar a lista. */
export function useDocumentosTotais() {
  return useQuery({
    queryKey: ["documentos", "totais"],
    staleTime: 60_000,
    queryFn: async () => {
      const [total, vinculados] = await Promise.all([
        supabase.from("documentos").select("id", { count: "exact", head: true }),
        supabase.from("documentos").select("id", { count: "exact", head: true }).not("processo_id", "is", null),
      ]);
      if (total.error) throw total.error;
      if (vinculados.error) throw vinculados.error;
      const t = total.count ?? 0;
      const v = vinculados.count ?? 0;
      return { total: t, comProcesso: v, semProcesso: Math.max(0, t - v) };
    },
  });
}

/** Documentos de uma pasta (só os dela, sem carregar a tabela inteira). */
export function useDocumentosDaPasta(pastaId: string | undefined) {
  return useQuery({
    queryKey: ["documentos", "pasta", pastaId],
    enabled: !!pastaId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("documentos")
        .select(SELECT_DOCUMENTO)
        .eq("pasta_id", pastaId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as Documento[];
    },
  });
}

export function useCreateDocumento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (documento: {
      nome: string;
      tipo?: string;
      url?: string;
      tamanho_bytes?: number;
      processo_id?: string;
      uploaded_by: string;
    }) => {
      const { data, error } = await supabase
        .from("documentos")
        .insert(documento)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documentos"] });
      toast.success("Documento cadastrado com sucesso");
    },
    onError: (error) => {
      toast.error("Erro ao cadastrar documento: " + error.message);
    },
  });
}

export function useUpdateDocumento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: {
      id: string;
      nome?: string;
      tipo?: string;
      processo_id?: string;
    }) => {
      const { data, error } = await supabase
        .from("documentos")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documentos"] });
      toast.success("Documento atualizado com sucesso");
    },
    onError: (error) => {
      toast.error("Erro ao atualizar documento: " + error.message);
    },
  });
}

export function useDeleteDocumento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("documentos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documentos"] });
      toast.success("Documento excluído com sucesso");
    },
    onError: (error) => {
      toast.error("Erro ao excluir documento: " + error.message);
    },
  });
}
