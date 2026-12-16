import { useCallback, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { motivoFalhaFuncao } from "@/lib/motivoFalhaFuncao";
import { ehFalhaIaPessoal, type FornecedorIa, type ModeloIa, type StatusIaPessoal } from "@/lib/iaPessoal";

const chave = (userId?: string) => ["ia-pessoal-status", userId ?? null];

async function chamar<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("ia-pessoal", { body });
  if (error) throw new Error(await motivoFalhaFuncao(error, "Não foi possível concluir agora. Tente de novo."));
  if (typeof data?.error === "string") throw new Error(data.error);
  return data as T;
}

export interface SalvarIaPessoal {
  fornecedor: FornecedorIa;
  /** ausente = manter a chave já guardada */
  chave?: string;
  modelo: string;
  modelo_avancado?: string | null;
}

/** Configuração da IA pessoal de quem está logado. A chave nunca volta do servidor. */
export function useIaPessoal() {
  const { user } = useAuth();
  const userId = user?.id;
  const qc = useQueryClient();

  const status = useQuery({
    queryKey: chave(userId),
    enabled: Boolean(userId),
    staleTime: 60_000,
    queryFn: () => chamar<StatusIaPessoal>({ acao: "status" }),
  });

  const aplicar = async (novo: StatusIaPessoal) => {
    qc.setQueryData(chave(userId), novo);
    await qc.invalidateQueries({ queryKey: chave(userId) });
  };

  const salvar = useMutation({
    mutationFn: (d: SalvarIaPessoal) => chamar<StatusIaPessoal>({ acao: "salvar", ...d, aceite_sigilo: true }),
    onSuccess: aplicar,
  });
  const alternar = useMutation({
    mutationFn: (ativo: boolean) => chamar<StatusIaPessoal>({ acao: "alternar", ativo }),
    onSuccess: aplicar,
  });
  const testar = useMutation({
    mutationFn: () => chamar<StatusIaPessoal & { teste_ok: boolean; teste_erro: string | null }>({ acao: "testar" }),
    onSuccess: ({ teste_ok: _ok, teste_erro: _erro, ...novo }) => aplicar(novo),
  });
  const remover = useMutation({
    mutationFn: () => chamar<StatusIaPessoal>({ acao: "remover" }),
    onSuccess: aplicar,
  });
  const listarModelos = useCallback(
    (fornecedor: FornecedorIa, chaveApi?: string) =>
      chamar<{ modelos: ModeloIa[] }>({ acao: "modelos", fornecedor, ...(chaveApi ? { chave: chaveApi } : {}) }).then((r) => r.modelos),
    [],
  );

  /** Mostra a falha de uma função de IA; se veio da IA pessoal, oferece voltar ao Gemini do escritório. */
  const avisarFalhaIa = useCallback((mensagem: string) => {
    if (!ehFalhaIaPessoal(mensagem)) { toast.error(mensagem); return; }
    toast.error(mensagem, {
      id: "ia-pessoal-falha",
      duration: 15000,
      action: {
        label: "Usar o Gemini do escritório",
        onClick: () => {
          alternar.mutate(false, {
            onSuccess: () => toast.success("Pronto: as próximas consultas usam o Gemini do escritório."),
            onError: (e) => toast.error((e as Error).message),
          });
        },
      },
    });
  }, [alternar]);

  return { status, salvar, alternar, testar, remover, listarModelos, avisarFalhaIa };
}

/**
 * As funções de IA tratam erros cada uma do seu jeito e nem sempre repassam o motivo.
 * Quando qualquer função do servidor falha e a pessoa usa IA pessoal, conferimos se o
 * servidor anotou uma falha nova da IA dela e mostramos o motivo, com a opção de voltar
 * ao Gemini do escritório.
 */
export function AvisoFalhaIaPessoal() {
  const { status, avisarFalhaIa } = useIaPessoal();
  const avisar = useRef(avisarFalhaIa);
  avisar.current = avisarFalhaIa;
  const atual = useRef(status.data);
  atual.current = status.data;
  const refetch = status.refetch;
  const ativa = Boolean(status.data?.configurada && status.data.ativo);

  useEffect(() => {
    if (!ativa) return;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const aoFalhar = () => {
      const antes = atual.current?.atualizado_em;
      clearTimeout(espera);
      // o servidor anota a falha logo depois de responder
      espera = setTimeout(async () => {
        const { data } = await refetch();
        if (data?.ativo && data.ultimo_erro && data.atualizado_em !== antes) avisar.current(data.ultimo_erro);
      }, 1500);
    };
    window.addEventListener("jc-funcao-falhou", aoFalhar);
    return () => { clearTimeout(espera); window.removeEventListener("jc-funcao-falhou", aoFalhar); };
  }, [ativa, refetch]);

  return null;
}
