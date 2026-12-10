import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import {
  montarCatalogoModelos,
  modeloAtualDoRegistro,
  modeloSemVinculo,
  type ModeloCatalogoLinha,
  type ModeloDoItem,
} from "@/lib/modeloTarefa";

export type { ModeloDoItem } from "@/lib/modeloTarefa";

/**
 * Tarefas do período que vieram de um Modelo de tarefa (inclui tipos do
 * Projuris): devolve, por ID da tarefa, o nome do modelo e a cor.
 * O vínculo gravado tem prioridade quando é compatível com o tipo atual. Para
 * itens antigos sem vínculo ou convertidos de tipo, procura um modelo ativo
 * único com o mesmo título, tipo e coordenação, sem alterar dados.
 */
export function useModeloTarefaItens(inicio: Date, fim: Date, coordenacaoIds?: string[] | null, enabled = true) {
  const coords = coordenacaoIds && coordenacaoIds.length > 0 ? [...coordenacaoIds].sort() : null;
  const de = format(inicio, "yyyy-MM-dd");
  const ate = format(fim, "yyyy-MM-dd");
  return useQuery({
    queryKey: ["agenda-modelo-tarefa", de, ate, coords ? coords.join(",") : "todas"],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const db = supabase as any;
      // Busca pronta no banco: mesma regra de visibilidade da agenda,
      // devolve nome/cor do modelo (cor do workflow tem prioridade).
      const mapa = new Map<string, ModeloDoItem>();
      const { data: linhas, error } = await db.rpc("modelos_tarefas_periodo", { _de: de, _ate: ate, _coords: coords });
      if (error) throw error;
      for (const r of linhas || []) mapa.set(r.id, { nome: r.nome || "", cor: r.cor || null });

      let modelosQuery = db.from("modelos_titulo_coordenacao")
        .select("id,nome,tipo,coordenacao_id,padroes,ativo")
        .in("tipo", ["tarefa", "prazo", "ata", "audiencia", "evento"])
        .or("ativo.is.null,ativo.eq.true");
      if (coords) modelosQuery = modelosQuery.in("coordenacao_id", coords);
      const { data: mods, error: erroModelos } = await modelosQuery;
      if (erroModelos) throw erroModelos;
      const porChave = montarCatalogoModelos(mods || []);
      const porId = new Map<string, ModeloCatalogoLinha>((mods || []).map((m: any) => [m.id, m]));
      if (porChave.size === 0) return mapa;

      // Itens antigos/importados podem ter o mesmo título do modelo, mas não ter
      // modelo_tarefa_id. A leitura é paginada e não grava nem vincula nada.
      const temModeloTarefa = (mods || []).some((m: any) => ["tarefa", "prazo", "ata"].includes(m.tipo));
      if (temModeloTarefa) {
        // Mesma leitura SECURITY DEFINER da agenda: evita o custo da RLS por
        // linha e mantém exatamente o mesmo escopo de visibilidade dos itens.
        const { data, error: erroTarefas } = await db.rpc("_agenda_tarefas_visiveis", {
          p_ini: de,
          p_fim: ate,
          p_recorrentes: false,
          p_usuario: null,
          p_coords: coords,
        });
        if (erroTarefas) throw erroTarefas;
        for (const t of data || []) {
          const modelo = modeloAtualDoRegistro(t, porChave, porId, mapa.get(t.id));
          if (modelo) mapa.set(t.id, modelo);
          else mapa.delete(t.id);
        }
      }

      // Audiências e eventos não guardam o modelo: usa o modelo do mesmo tipo
      // e coordenação cujo nome é igual ao título do item.
      for (let off = 0; ; off += 1000) {
        const { data, error: erroAudiencias } = await db.from("audiencias_detectadas").select("id,titulo,tipo_audiencia,coordenacao_id")
          .gte("data_audiencia", de).lte("data_audiencia", ate).order("id").range(off, off + 999);
        if (erroAudiencias) break;
        for (const a of data || []) {
          const modelo = modeloSemVinculo({ ...a, titulo: a.titulo || a.tipo_audiencia }, porChave, "audiencia")
            || modeloSemVinculo({ ...a, titulo: a.tipo_audiencia }, porChave, "audiencia");
          if (modelo) mapa.set(a.id, modelo);
        }
        if (!data || data.length < 1000) break;
      }
      for (let off = 0; ; off += 1000) {
        const { data, error: erroEventos } = await db.from("eventos_agenda").select("id,titulo,tipo,coordenacao_id")
          .gte("data_inicio", de).lte("data_inicio", `${ate}T23:59:59`).order("id").range(off, off + 999);
        if (erroEventos) break;
        for (const ev of data || []) {
          const modelo = modeloSemVinculo(ev, porChave, "evento")
            || modeloSemVinculo({ ...ev, titulo: ev.tipo }, porChave, "evento");
          if (modelo) mapa.set(ev.id, modelo);
        }
        if (!data || data.length < 1000) break;
      }
      return mapa;
    },
  });
}
