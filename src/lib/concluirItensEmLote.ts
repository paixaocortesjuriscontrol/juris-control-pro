import { supabase } from "@/integrations/supabase/client";
import { getItemRawId } from "@/hooks/useItensComAtividades";
import { buscarBaixaOcorrencia, parseOcorrenciaId, salvarBaixaOcorrencia } from "@/lib/baixaOcorrencia";
import { guardarUltimoLote, type AlvoDesfazer, type ItemDesfazer } from "@/lib/desfazerConclusaoLote";
import { gravarComRecuo, separarItensParaConclusao, type ItemConclusaoLote } from "@/lib/planoConclusaoLote";

export type { ItemConclusaoLote } from "@/lib/planoConclusaoLote";

const ENCERRADAS_SQL = "(cumprido,cancelado,cancelado_oculto,protocolado,baixado,tratado,verificado,concluido_sem_sucesso)";

export type ResultadoConclusaoLote = {
  concluidos: number;
  /** Já estavam concluídos, protocolados, baixados ou cancelados: não foram alterados. */
  ignorados: ItemConclusaoLote[];
  /** O banco recusou por falta de permissão: ficaram como estavam. */
  semPermissao: ItemConclusaoLote[];
};

/**
 * Conclui tarefas, eventos e audiências em aberto, respeitando a baixa individual
 * das recorrências. Item sem permissão não derruba o lote: os demais são concluídos.
 */
export async function concluirItensEmLote(itens: ItemConclusaoLote[]): Promise<ResultadoConclusaoLote> {
  const agora = new Date().toISOString();
  const { abertos, ignorados } = separarItensParaConclusao(itens);
  const tarefas = new Map<string, ItemConclusaoLote>();
  const eventos = new Map<string, ItemConclusaoLote>();
  const audiencias = new Map<string, ItemConclusaoLote>();
  const ocorrencias: { origem: "tarefa" | "evento"; itemId: string; dataOcorrencia: string; item: ItemConclusaoLote }[] = [];

  for (const item of abertos) {
    const { rawId, dataOcorrencia } = parseOcorrenciaId(String(item.id));
    if (dataOcorrencia && (item.origem === "tarefa" || item.tipo === "evento")) {
      ocorrencias.push({ origem: item.origem === "tarefa" ? "tarefa" : "evento", itemId: rawId, dataOcorrencia, item });
    } else if (item.tipo === "audiencia") {
      audiencias.set(getItemRawId(String(item.id)), item);
    } else if (item.tipo === "evento") {
      eventos.set(rawId, item);
    } else if (item.origem === "tarefa") {
      tarefas.set(rawId, item);
    }
  }

  let concluidos = 0;
  const desfazer: ItemDesfazer[] = [];

  // Situação anterior lida do banco antes de gravar, para o "Desfazer último lote".
  const lerAnteriores = async (tabela: string, campoData: string | null, ids: string[]) => {
    const mapa = new Map<string, { status: string | null; data: string | null }>();
    for (let i = 0; i < ids.length; i += 100) {
      const { data } = await (supabase.from(tabela as any) as any)
        .select(campoData ? `id, status, ${campoData}` : "id, status").in("id", ids.slice(i, i + 100));
      for (const l of (data ?? []) as any[]) mapa.set(String(l.id), { status: l.status, data: campoData ? l[campoData] ?? null : null });
    }
    return mapa;
  };
  const anotar = (
    alvo: AlvoDesfazer, ids: string[], itensPorId: Map<string, ItemConclusaoLote>,
    anteriores: Map<string, { status: string | null; data: string | null }>,
  ) => {
    for (const id of ids) {
      const item = itensPorId.get(id)!;
      const antes = anteriores.get(id);
      desfazer.push({
        alvo, id, titulo: item.titulo ?? null, tipo: item.tipo ?? null,
        statusAnterior: String(antes?.status ?? item.status ?? "pendente"),
        dataAnterior: antes?.data ?? null,
      });
    }
  };
  const [antesTarefas, antesEventos, antesAudiencias] = await Promise.all([
    lerAnteriores("tarefas", "data_cumprimento", [...tarefas.keys()]),
    lerAnteriores("eventos_agenda", "concluido_em", [...eventos.keys()]),
    lerAnteriores("audiencias_detectadas", null, [...audiencias.keys()]),
  ]);
  const semPermissao: ItemConclusaoLote[] = [];

  const dadosTarefa = { status: "cumprido" as const, data_cumprimento: agora, updated_at: agora };
  const rTarefas = await gravarComRecuo(
    [...tarefas.keys()],
    // Guarda no banco: mesmo que a tela mande um item já encerrado, ele não é alterado.
    async (ids) => await supabase.from("tarefas").update(dadosTarefa).in("id", ids).not("status", "in", ENCERRADAS_SQL),
    async (id) => await supabase.from("tarefas").update(dadosTarefa).eq("id", id).not("status", "in", ENCERRADAS_SQL),
  );
  concluidos += rTarefas.ok.length;
  anotar("tarefa", rTarefas.ok, tarefas, antesTarefas);
  for (const id of rTarefas.semPermissao) semPermissao.push(tarefas.get(id)!);

  const dadosEvento = { status: "concluido", concluido_em: agora, updated_at: agora };
  const rEventos = await gravarComRecuo(
    [...eventos.keys()],
    async (ids) => await supabase.from("eventos_agenda").update(dadosEvento).in("id", ids),
    async (id) => await supabase.from("eventos_agenda").update(dadosEvento).eq("id", id),
  );
  concluidos += rEventos.ok.length;
  anotar("evento", rEventos.ok, eventos, antesEventos);
  for (const id of rEventos.semPermissao) semPermissao.push(eventos.get(id)!);

  const dadosAudiencia = { status: "concluido", updated_at: agora };
  const rAudiencias = await gravarComRecuo(
    [...audiencias.keys()],
    // Audiência não tem data de conclusão própria: grava só a situação.
    async (ids) => await supabase.from("audiencias_detectadas").update(dadosAudiencia).in("id", ids),
    async (id) => await supabase.from("audiencias_detectadas").update(dadosAudiencia).eq("id", id),
  );
  concluidos += rAudiencias.ok.length;
  anotar("audiencia", rAudiencias.ok, audiencias, antesAudiencias);
  for (const id of rAudiencias.semPermissao) semPermissao.push(audiencias.get(id)!);

  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id ?? null;
  if (ocorrencias.length) {
    for (const ocorrencia of ocorrencias) {
      // Mesma conferência da baixa individual: a ocorrência não passa pela trava da tabela de tarefas.
      if (ocorrencia.origem === "tarefa" && userId) {
        const { data: pode } = await (supabase.rpc as any)("pode_alterar_situacao_item", {
          _user: userId, _tarefa: ocorrencia.itemId, _status: "cumprido",
        });
        if (pode === false) { semPermissao.push(ocorrencia.item); continue; }
      }
      const baixaAnterior: any = await buscarBaixaOcorrencia(ocorrencia);
      await salvarBaixaOcorrencia({
        origem: ocorrencia.origem,
        itemId: ocorrencia.itemId,
        dataOcorrencia: ocorrencia.dataOcorrencia,
        status: ocorrencia.origem === "tarefa" ? "cumprido" : "concluido",
        observacao: null,
        userId,
      });
      concluidos++;
      desfazer.push({
        alvo: "ocorrencia", id: ocorrencia.itemId, titulo: ocorrencia.item.titulo ?? null, tipo: ocorrencia.item.tipo ?? null,
        statusAnterior: String(baixaAnterior?.status ?? ocorrencia.item.status ?? "pendente"), dataAnterior: null,
        origem: ocorrencia.origem, dataOcorrencia: ocorrencia.dataOcorrencia,
        baixaAnterior: baixaAnterior ? { status: baixaAnterior.status, observacao: baixaAnterior.observacao ?? null } : null,
      });
    }
  }

  if (userId && desfazer.length > 0) guardarUltimoLote({ userId, carimbo: agora, itens: desfazer });

  return { concluidos, ignorados, semPermissao };
}
