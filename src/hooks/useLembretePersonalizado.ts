import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type Tabela = "tarefas" | "audiencias_detectadas" | "eventos_agenda";
export function useLembretePersonalizado(tabela: Tabela, id: string | undefined, open: boolean, data: string, coordenacaoId?: string | null, tipo = tabela === "tarefas" ? "TAREFA" : tabela === "audiencias_detectadas" ? "AUDIENCIA" : "EVENTO") {
  const [alteracao, setAlteracao] = useState<{dias: string | null; uteis: boolean} | null>(null);
  useEffect(() => { setAlteracao(null); }, [id, open]);
  const registro = useQuery({
    queryKey: ["lembrete-personalizado", tabela, id], enabled: open && !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from(tabela).select("lembrete_dias, lembrete_uteis").eq("id", id!).single();
      if (error) throw error;
      return data;
    }, staleTime: 0,
  });
  const valor = alteracao ?? { dias: registro.data?.lembrete_dias == null ? null : String(registro.data.lembrete_dias), uteis: registro.data?.lembrete_uteis ?? false };
  const ativo = valor.dias !== null;
  const valido = ativo && /^\d+$/.test(valor.dias!) && Number(valor.dias) <= 3660;
  const calcular = async () => {
    if (!data) throw new Error("Preencha a data da atividade para ativar o lembrete.");
    if (!valido) throw new Error("Informe de 0 a 3660 dias para o lembrete.");
    const { data: prevista, error } = await supabase.rpc("calcular_data_lembrete", { p_data: data, p_dias: Number(valor.dias), p_uteis: valor.uteis, p_coordenacao: coordenacaoId || null });
    if (error) throw new Error(error.message);
    return prevista;
  };
  const canais = useQuery({queryKey: ["canais-lembrete", coordenacaoId, tipo], enabled: open && ativo && !!coordenacaoId,
    queryFn: async () => {
      const {data, error} = await supabase.from("config_envio_alertas_tarefas").select("tipo_tarefa,canal_email,canal_whatsapp").eq("coordenacao_id",coordenacaoId!).eq("ativo",true);
      if (error) throw error;
      const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
      if (!data.length) return null;
      return data.some(c => (norm(c.tipo_tarefa) === norm(tipo) || tipo === "EVENTO" && c.tipo_tarefa === "OUTROS") && (c.canal_email || c.canal_whatsapp));
    }, retry: false});
  const previa = useQuery({ queryKey: ["previa-lembrete", data, valor.dias, valor.uteis, coordenacaoId], queryFn: calcular, enabled: open && valido && !!data, retry: false });
  return {
    avisoCanal: canais.data === null ? "Não há configuração de canais disponível para conferência. Verifique Notificações no Painel de Controle." : canais.data === false ? "Nenhum canal de lembrete está habilitado para este tipo na coordenação. Confira Notificações no Painel de Controle." : canais.error ? "Não foi possível conferir os canais de envio." : null,
    ativo, dias: valor.dias ?? "", uteis: valor.uteis, previa: previa.data,
    carregando: !!id && registro.isPending, calculando: previa.isFetching,
    erro: registro.error?.message || (!ativo ? null : !data ? "Preencha a data da atividade." : !valido ? "Informe de 0 a 3660 dias." : previa.error?.message),
    mudar: (patch: Partial<typeof valor>) => setAlteracao({ ...valor, ...patch }),
    campos: async () => {
      if (id && registro.isPending) throw new Error("Aguarde carregar o lembrete da atividade.");
      if (registro.error) throw registro.error;
      if (!alteracao && id) return {};
      if (ativo) await calcular();
      return { lembrete_dias: ativo ? Number(valor.dias) : null, lembrete_uteis: ativo && valor.uteis };
    },
  };
}
export type ControleLembrete = ReturnType<typeof useLembretePersonalizado>;
