import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type Tabela = "tarefas" | "audiencias_detectadas" | "eventos_agenda";
export function useLembretePersonalizado(tabela: Tabela, id: string | undefined, open: boolean, data: string, coordenacaoId?: string | null, tipo = tabela === "tarefas" ? "TAREFA" : tabela === "audiencias_detectadas" ? "AUDIENCIA" : "EVENTO") {
  const [alteracao, setAlteracao] = useState<{dias: string; uteis: boolean}[] | null>(null);
  useEffect(() => { setAlteracao(null); }, [id, open]);
  const registro = useQuery({
    queryKey: ["lembrete-personalizado", tabela, id], enabled: open && !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from(tabela).select("lembrete_dias, lembrete_uteis, lembretes_personalizados").eq("id", id!).single();
      if (error) throw error;
      return data;
    }, staleTime: 0,
  });
  const legado = registro.data?.lembrete_dias == null ? [] : [{ dias: String(registro.data.lembrete_dias), uteis: registro.data.lembrete_uteis ?? false }];
  const salvos = registro.data?.lembretes_personalizados;
  const valores: {dias: string; uteis: boolean}[] = alteracao ?? (Array.isArray(salvos) ? salvos.map((x: any) => ({dias: String(x.dias), uteis: x.uteis === true})) : legado);
  const ativo = valores.length > 0;
  const valido = valores.every(v => /^\d+$/.test(v.dias) && Number(v.dias) <= 3660);
  const duplicados = new Set(valores.map(v => `${Number(v.dias)}:${v.uteis}`)).size !== valores.length;
  const erroValores = !valido ? "Informe de 0 a 3660 dias em cada lembrete." : duplicados ? "Remova os lembretes repetidos." : null;
  const calcular = async () => {
    if (!data) throw new Error("Preencha a data da atividade para ativar o lembrete.");
    if (erroValores) throw new Error(erroValores);
    return Promise.all(valores.map(async v => {
      const { data: prevista, error } = await supabase.rpc("calcular_data_lembrete", { p_data: data, p_dias: Number(v.dias), p_uteis: v.uteis, p_coordenacao: coordenacaoId || null });
      if (error) throw new Error(error.message);
      return prevista;
    }));
  };
  const canais = useQuery({queryKey: ["canais-lembrete", coordenacaoId, tipo], enabled: open && ativo && !!coordenacaoId,
    queryFn: async () => {
      const {data, error} = await supabase.from("config_envio_alertas_tarefas").select("tipo_tarefa,canal_email,canal_whatsapp").eq("coordenacao_id",coordenacaoId!).eq("ativo",true);
      if (error) throw error;
      const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
      if (!data.length) return null;
      return data.some(c => (norm(c.tipo_tarefa) === norm(tipo) || tipo === "EVENTO" && c.tipo_tarefa === "OUTROS") && (c.canal_email || c.canal_whatsapp));
    }, retry: false});
  const previa = useQuery({ queryKey: ["previa-lembrete", data, JSON.stringify(valores), coordenacaoId], queryFn: calcular, enabled: open && ativo && valido && !duplicados && !!data, retry: false });
  return {
    avisoCanal: canais.data === null ? "Não há configuração de canais disponível para conferência. Verifique Notificações no Painel de Controle." : canais.data === false ? "Nenhum canal de lembrete está habilitado para este tipo na coordenação. Confira Notificações no Painel de Controle." : canais.error ? "Não foi possível conferir os canais de envio." : null,
    ativo, lembretes: valores, previas: previa.data,
    carregando: !!id && registro.isPending, calculando: previa.isFetching,
    erro: registro.error?.message || (!ativo ? null : !data ? "Preencha a data da atividade." : erroValores || previa.error?.message),
    ativar: (sim: boolean) => setAlteracao(sim ? [{dias: "1", uteis: false}] : []),
    adicionar: () => {
      let dias = 1;
      while (valores.some(v => Number(v.dias) === dias && !v.uteis)) dias++;
      setAlteracao([...valores, {dias: String(dias), uteis: false}]);
    },
    mudar: (indice: number, patch: Partial<{dias: string; uteis: boolean}>) => setAlteracao(valores.map((v, i) => i === indice ? {...v, ...patch} : v)),
    remover: (indice: number) => setAlteracao(valores.filter((_, i) => i !== indice)),
    campos: async () => {
      if (id && registro.isPending) throw new Error("Aguarde carregar os lembretes da atividade.");
      if (registro.error) throw registro.error;
      if (!alteracao && id) return {};
      if (ativo) await calcular();
      return {
        lembretes_personalizados: ativo ? valores.map(v => ({dias: Number(v.dias), uteis: v.uteis})) : null,
        lembrete_dias: ativo ? Number(valores[0].dias) : null,
        lembrete_uteis: ativo && valores[0].uteis,
      };
    },
  };
}
export type ControleLembrete = ReturnType<typeof useLembretePersonalizado>;
