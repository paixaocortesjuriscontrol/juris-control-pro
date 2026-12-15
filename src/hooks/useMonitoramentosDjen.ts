import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { normalizeTribunais } from "@/utils/djenTribunais";

export interface MonitoramentoDjen {
  id: string;
  tipo: 'palavra-chave' | 'advogado' | 'processo' | 'parte' | 'geral';
  termo_busca: string;
  oab?: string;
  uf?: string;
  coordenacao_id?: string;
  ativo: boolean;
  criado_por: string;
  created_at: string;
  updated_at: string;
  // Novos campos avançados
  descricao?: string;
  exclusoes?: string[];
  condicao_concomitante?: string;
  termos_or?: string[];
  tribunais?: string[];
  tribunais_ufs?: string[];
  buscar_parte?: boolean;
  somente_kurier?: boolean;
  busca_stf_ativa?: boolean;
  arquivado?: boolean;
  arquivado_em?: string | null;
  arquivado_por?: string | null;
}

export interface PublicacaoDjen {
  id: string;
  monitoramento_id: string;
  hash_conteudo: string;
  data_publicacao: string | null;
  processo_numero: string | null;
  conteudo: string | null;
  fonte: string | null;
  lida: boolean;
  created_at: string;
  importada_de_descartada?: boolean;
}

export interface PublicacaoDescartada {
  id: string;
  monitoramento_id: string;
  hash_conteudo: string;
  data_publicacao: string | null;
  processo_numero: string | null;
  conteudo: string | null;
  fonte: string | null;
  motivo_descarte: string;
  created_at: string;
}

export interface PublicacaoContagem {
  monitoramento_id: string;
  total: number;
  nao_lidas: number;
}

/** Filtros da tela Termos DJEN, aplicados no servidor (a lista é paginada). */
export interface FiltrosTermosDjen {
  /** null = sem restrição (admin); lista = só essas coordenações. */
  coordenacoesPermitidas: string[] | null;
  coordenacaoId?: string | null;
  tipo?: string | null;
  tribunal?: string | null; // id do tribunal ou "sem-tribunal"
  status?: "ativo" | "pausado" | null;
  kurier?: "somente" | "excluir" | null;
  arquivados: "ativos" | "arquivados" | "todos";
  busca?: string;
}

export const TERMOS_DJEN_POR_PAGINA = 50;
const LOTE_TERMOS_DJEN = 1000;

export function textoBuscaTermosDjen(busca?: string): string {
  // Caracteres que quebram o filtro composto são trocados por espaço.
  return (busca || "").replace(/[,()%*\\"]/g, " ").replace(/\s+/g, " ").trim();
}

function consultaTermosDjen(f: FiltrosTermosDjen, comTotal: boolean) {
  let q: any = supabase
    .from("monitoramentos_djen")
    .select("*", comTotal ? { count: "exact" } : undefined);

  if (f.arquivados === "ativos") q = q.eq("arquivado", false);
  if (f.arquivados === "arquivados") q = q.eq("arquivado", true);

  if (f.coordenacaoId) q = q.eq("coordenacao_id", f.coordenacaoId);
  else if (f.coordenacoesPermitidas) q = q.in("coordenacao_id", f.coordenacoesPermitidas);

  if (f.tipo) q = q.eq("tipo", f.tipo);
  if (f.status === "ativo") q = q.eq("ativo", true);
  if (f.status === "pausado") q = q.eq("ativo", false);
  if (f.kurier === "somente") q = q.eq("somente_kurier", true);
  if (f.kurier === "excluir") q = q.not("somente_kurier", "is", true);

  if (f.tribunal === "sem-tribunal") q = q.or("tribunais.is.null,tribunais.eq.{}");
  else if (f.tribunal) q = q.contains("tribunais", [f.tribunal]);

  const s = textoBuscaTermosDjen(f.busca);
  if (s) q = q.or(`termo_busca.ilike."%${s}%",oab.ilike."%${s}%",uf.ilike."%${s}%"`);

  return q
    .order("descricao", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });
}

function semAcessoTermos(f: FiltrosTermosDjen) {
  if (!f.coordenacoesPermitidas) return false;
  if (f.coordenacoesPermitidas.length === 0) return true;
  return !!f.coordenacaoId && !f.coordenacoesPermitidas.includes(f.coordenacaoId);
}

function normalizarLinhaTermo(item: any): MonitoramentoDjen {
  return { ...item, tribunais: normalizeTribunais(item.tribunais) ?? undefined };
}

/** Uma página da lista da tela Termos DJEN, com o total do filtro. */
export function useTermosDjenPaginados(f: FiltrosTermosDjen, pagina: number, enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["monitoramentos-djen", "pagina", user?.id, JSON.stringify(f), pagina],
    queryFn: async () => {
      if (semAcessoTermos(f)) return { itens: [] as MonitoramentoDjen[], total: 0 };
      const de = pagina * TERMOS_DJEN_POR_PAGINA;
      const { data, error, count } = await consultaTermosDjen(f, true).range(de, de + TERMOS_DJEN_POR_PAGINA - 1);
      if (error) throw error;
      return { itens: (data || []).map(normalizarLinhaTermo), total: count ?? 0 };
    },
    enabled: !!user?.id && enabled,
    placeholderData: keepPreviousData,
  });
}

/** Todos os termos do filtro (para relatórios), lidos em lotes. */
export async function buscarTodosTermosDjen(f: FiltrosTermosDjen): Promise<MonitoramentoDjen[]> {
  if (semAcessoTermos(f)) return [];
  const todos: MonitoramentoDjen[] = [];
  for (let de = 0; ; de += LOTE_TERMOS_DJEN) {
    const { data, error } = await consultaTermosDjen(f, false).range(de, de + LOTE_TERMOS_DJEN - 1);
    if (error) throw error;
    todos.push(...(data || []).map(normalizarLinhaTermo));
    if (!data || data.length < LOTE_TERMOS_DJEN) break;
  }
  return todos;
}

export function useMonitoramentosDjen(options?: { enabled?: boolean; includeArquivados?: boolean; apenasContagens?: boolean }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const enabled = options?.enabled ?? true;
  // Listas completas (termos e publicações recentes); a tela Termos DJEN usa a paginada.
  const carregarListas = enabled && !options?.apenasContagens;
  const includeArquivados = options?.includeArquivados ?? false;

  const { data: monitoramentos = [], isLoading } = useQuery({
    queryKey: ['monitoramentos-djen', user?.id, includeArquivados],
    queryFn: async () => {
      if (!user?.id) return [];
      
      // Lê em lotes: o servidor devolve no máximo 1000 linhas por consulta,
      // e cortar a lista esconderia os termos mais antigos.
      const todos: MonitoramentoDjen[] = [];
      for (let de = 0; ; de += LOTE_TERMOS_DJEN) {
        let q = supabase
          .from('monitoramentos_djen')
          .select('*')
          .order('created_at', { ascending: false })
          .order('id', { ascending: true })
          .range(de, de + LOTE_TERMOS_DJEN - 1);
        if (!includeArquivados) {
          q = q.eq('arquivado', false);
        }
        const { data, error } = await q;
        if (error) throw error;
        todos.push(...((data || []) as any[]).map(normalizarLinhaTermo));
        if (!data || data.length < LOTE_TERMOS_DJEN) break;
      }
      return todos;
    },
    enabled: !!user?.id && carregarListas,
  });

  // Buscar contagens agregadas por monitoramento via RPC (mais eficiente)
  const { data: contagensPublicacoes = [], isLoading: loadingContagens } = useQuery({
    queryKey: ['publicacoes-djen-contagens', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      // Usar RPC que faz GROUP BY no servidor
      const { data, error } = await supabase.rpc('get_publicacoes_contagens_por_monitoramento');

      if (error) {
        console.error('Erro ao buscar contagens:', error);
        return [];
      }
      
      return (data || []).map((item: { monitoramento_id: string; total: number; nao_lidas: number }) => ({
        monitoramento_id: item.monitoramento_id,
        total: Number(item.total),
        nao_lidas: Number(item.nao_lidas),
      })) as PublicacaoContagem[];
    },
    enabled: !!user?.id && enabled,
  });

  // Manter busca de publicações recentes para exibição em detalhes
  const { data: publicacoes = [], isLoading: loadingPublicacoes } = useQuery({
    queryKey: ['publicacoes-djen', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('publicacoes_djen')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);

      if (error) throw error;
      return data as PublicacaoDjen[];
    },
    enabled: !!user?.id && carregarListas,
  });

  const { data: descartadas = [], isLoading: loadingDescartadas } = useQuery({
    queryKey: ['publicacoes-djen-descartadas', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('publicacoes_djen_descartadas')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      return data as PublicacaoDescartada[];
    },
    enabled: !!user?.id && carregarListas,
  });

  const criarMonitoramento = useMutation({
    mutationFn: async (dados: Omit<MonitoramentoDjen, 'id' | 'criado_por' | 'created_at' | 'updated_at' | 'ativo'>) => {
      if (!user?.id) throw new Error("Usuário não autenticado");
      
      const payload = {
        ...dados,
        tribunais: normalizeTribunais(dados.tribunais) ?? null,
        criado_por: user.id,
        ativo: true,
      };

      const { data, error } = await supabase
        .from('monitoramentos_djen')
        .insert(payload)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['monitoramentos-djen'] });
      toast.success("Monitoramento criado com sucesso!");
    },
    onError: (error) => {
      toast.error(`Erro ao criar monitoramento: ${error.message}`);
    },
  });

  const criarMonitoramentosEmLote = useMutation({
    mutationFn: async (lista: Omit<MonitoramentoDjen, 'id' | 'criado_por' | 'created_at' | 'updated_at' | 'ativo'>[]) => {
      if (!user?.id) throw new Error("Usuário não autenticado");
      if (lista.length === 0) return [];

      const payload = lista.map((dados) => ({
        ...dados,
        tribunais: normalizeTribunais(dados.tribunais) ?? null,
        criado_por: user.id,
        ativo: true,
      }));

      const { data, error } = await supabase
        .from('monitoramentos_djen')
        .insert(payload)
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ['monitoramentos-djen'] });
      toast.success(`${data?.length || 0} monitoramentos criados com sucesso!`);
    },
    onError: (error) => {
      toast.error(`Erro ao criar monitoramentos: ${error.message}`);
    },
  });

  const atualizarMonitoramento = useMutation({
    mutationFn: async ({ id, ...dados }: Partial<MonitoramentoDjen> & { id: string }) => {
      const payload = {
        ...dados,
        ...(Object.prototype.hasOwnProperty.call(dados, 'tribunais')
          ? { tribunais: normalizeTribunais(dados.tribunais) }
          : {}),
      };

      const { data, error } = await supabase
        .from('monitoramentos_djen')
        .update(payload)
        .eq('id', id)
        .select('id');

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Sem permissão para atualizar este monitoramento.');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['monitoramentos-djen'] });
      toast.success("Monitoramento atualizado!");
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Erro ao atualizar monitoramento.');
    },
  });

  const excluirMonitoramento = useMutation({
    mutationFn: async (id: string) => {
      throw new Error('Exclusão desabilitada. Use a função Arquivar.');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['monitoramentos-djen'] });
      queryClient.invalidateQueries({ queryKey: ['publicacoes-djen'] });
      queryClient.invalidateQueries({ queryKey: ['publicacoes-djen-descartadas'] });
      toast.success("Monitoramento excluído!");
    },
    onError: (error) => {
      console.error("Erro ao excluir monitoramento:", error);
      toast.error(`Erro ao excluir monitoramento: ${error.message}`);
    },
  });

  const arquivarMonitoramento = useMutation({
    mutationFn: async ({ id, arquivado }: { id: string; arquivado: boolean }) => {
      const { data, error } = await supabase
        .from('monitoramentos_djen')
        .update({ arquivado, ativo: !arquivado })
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Sem permissão para arquivar este monitoramento.');
      }
    },
    onSuccess: (_d, vars) => {
      queryClient.invalidateQueries({ queryKey: ['monitoramentos-djen'] });
      toast.success(vars.arquivado ? 'Monitoramento arquivado!' : 'Monitoramento desarquivado!');
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Erro ao arquivar monitoramento.');
    },
  });

  const marcarPublicacaoLida = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('publicacoes_djen')
        .update({ lida: true })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publicacoes-djen'] });
    },
  });

  const importarDescartada = useMutation({
    mutationFn: async (descartadaId: string) => {
      // Buscar a publicação descartada
      const { data: descartada, error: fetchError } = await supabase
        .from('publicacoes_djen_descartadas')
        .select('*')
        .eq('id', descartadaId)
        .single();

      if (fetchError) throw fetchError;

      // Inserir na tabela principal
      const { error: insertError } = await supabase
        .from('publicacoes_djen')
        .insert({
          monitoramento_id: descartada.monitoramento_id,
          hash_conteudo: descartada.hash_conteudo,
          data_publicacao: descartada.data_publicacao,
          processo_numero: descartada.processo_numero,
          conteudo: descartada.conteudo,
          fonte: descartada.fonte,
          importada_de_descartada: true,
        });

      if (insertError) throw insertError;

      // Remover das descartadas
      const { error: deleteError } = await supabase
        .from('publicacoes_djen_descartadas')
        .delete()
        .eq('id', descartadaId);

      if (deleteError) throw deleteError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publicacoes-djen'] });
      queryClient.invalidateQueries({ queryKey: ['publicacoes-djen-descartadas'] });
      toast.success("Publicação importada com sucesso!");
    },
    onError: (error) => {
      toast.error(`Erro ao importar: ${error.message}`);
    },
  });

  const descartarDefinitivamente = useMutation({
    mutationFn: async (descartadaId: string) => {
      const { error } = await supabase
        .from('publicacoes_djen_descartadas')
        .delete()
        .eq('id', descartadaId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publicacoes-djen-descartadas'] });
      toast.success("Publicação descartada definitivamente!");
    },
  });

  return {
    monitoramentos,
    publicacoes,
    descartadas,
    contagensPublicacoes,
    isLoading,
    loadingPublicacoes,
    loadingDescartadas,
    loadingContagens,
    criarMonitoramento,
    criarMonitoramentosEmLote,
    atualizarMonitoramento,
    excluirMonitoramento,
    arquivarMonitoramento,
    marcarPublicacaoLida,
    importarDescartada,
    descartarDefinitivamente,
  };
}