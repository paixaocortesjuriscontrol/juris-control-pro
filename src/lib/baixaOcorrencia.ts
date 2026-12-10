import { supabase } from "@/integrations/supabase/client";
import { isItemTratado } from "@/components/shared/TratadoCheck";

export type OrigemOcorrencia = "tarefa" | "evento";

/**
 * Itens recorrentes são UM registro no banco expandido em várias ocorrências
 * virtuais no calendário (id "<itemId>::YYYY-MM-DD").
 * A baixa individual é gravada em `ocorrencias_recorrentes_status`, sem
 * alterar a situação do registro-pai (que vale para toda a série).
 */
export function parseOcorrenciaId(id: string): { rawId: string; dataOcorrencia: string | null } {
  const str = String(id ?? "");
  const [rawId, data] = str.split("::");
  return { rawId, dataOcorrencia: data ? data.slice(0, 10) : null };
}

export function isOcorrenciaRecorrente(item: any): boolean {
  if (!item) return false;
  return String(item.id ?? "").includes("::") || !!item.recorrencia_pai_id;
}

/** Descobre se a ocorrência é de tarefa/prazo ou de evento, mesmo quando `origem` não vem preenchida. */
function inferirOrigem(item: any): OrigemOcorrencia {
  const o = String(item?.origem ?? item?._registro_pai?.origem ?? "").toLowerCase();
  if (o === "tarefa" || o === "prazo") return "tarefa";
  if (o === "evento") return "evento";
  const ref = item?._registro_pai ?? item;
  if (ref && ("data_vencimento" in ref || "tipo_tarefa" in ref || "tipo_registro" in ref)) return "tarefa";
  return "evento";
}

export function dadosOcorrencia(item: any): {
  origem: OrigemOcorrencia;
  itemId: string;
  dataOcorrencia: string;
} | null {
  if (!isOcorrenciaRecorrente(item)) return null;
  const { rawId, dataOcorrencia } = parseOcorrenciaId(item.id);
  const itemId = (item.recorrencia_pai_id as string | undefined) ?? rawId;
  const data = dataOcorrencia ?? String(item.data_inicio ?? "").slice(0, 10);
  if (!itemId || !data) return null;
  return { origem: inferirOrigem(item), itemId, dataOcorrencia: data };
}

/** Grava (ou atualiza) a baixa de UMA ocorrência da série. */
export async function salvarBaixaOcorrencia(params: {
  origem: OrigemOcorrencia;
  itemId: string;
  dataOcorrencia: string;
  status: string;
  observacao?: string | null;
  userId?: string | null;
}) {
  const concluido = isItemTratado({ status: params.status } as any);
  const { error } = await supabase
    .from("ocorrencias_recorrentes_status")
    .upsert(
      {
        origem: params.origem,
        item_id: params.itemId,
        data_ocorrencia: params.dataOcorrencia,
        status: params.status,
        observacao: params.observacao ?? null,
        alterado_por: params.userId ?? null,
        concluido_em: concluido ? new Date().toISOString() : null,
      },
      { onConflict: "origem,item_id,data_ocorrencia" },
    );
  if (error) throw error;
}

/** Remove a baixa individual, voltando a ocorrência à situação da série. */
export async function removerBaixaOcorrencia(params: {
  origem: OrigemOcorrencia;
  itemId: string;
  dataOcorrencia: string;
}) {
  const { error } = await supabase
    .from("ocorrencias_recorrentes_status")
    .delete()
    .eq("origem", params.origem)
    .eq("item_id", params.itemId)
    .eq("data_ocorrencia", params.dataOcorrencia);
  if (error) throw error;
}

/** Busca a baixa individual de uma ocorrência (se existir). */
export async function buscarBaixaOcorrencia(params: {
  origem: OrigemOcorrencia;
  itemId: string;
  dataOcorrencia: string;
}) {
  const { data } = await supabase
    .from("ocorrencias_recorrentes_status")
    .select("*")
    .eq("origem", params.origem)
    .eq("item_id", params.itemId)
    .eq("data_ocorrencia", params.dataOcorrencia)
    .maybeSingle();
  return data ?? null;
}



/**
 * Reagenda UMA ocorrência de prazo/tarefa recorrente: cria um item avulso na
 * nova data (mesmos dados e pessoas) e oculta a ocorrência original. A série
 * e as datas futuras não mudam.
 */
export async function reagendarSomenteOcorrencia(params: {
  itemId: string;
  dataOcorrencia: string;
  novaData: string;
  observacao?: string | null;
  userId?: string | null;
}) {
  const { data: pai, error } = await supabase.from("tarefas").select("*").eq("id", params.itemId).single();
  if (error || !pai) throw error ?? new Error("Item não encontrado.");
  const dia = (s: string) => new Date(`${s.slice(0, 10)}T12:00:00`).getTime();
  const venc = pai.data_vencimento ? String(pai.data_vencimento).slice(0, 10) : null;
  const fatal = (pai as any).data_fatal ? String((pai as any).data_fatal).slice(0, 10) : null;
  let novaFatal: string | null = null;
  if (fatal) {
    const folga = venc ? Math.max(0, Math.round((dia(fatal) - dia(venc)) / 86400000)) : 0;
    const d = new Date(dia(params.novaData) + folga * 86400000);
    novaFatal = d.toISOString().slice(0, 10);
  }
  const { id: _id, created_at: _c, updated_at: _u, ...resto } = pai as any;
  const copia = {
    ...resto,
    data_vencimento: params.novaData,
    data_fatal: novaFatal,
    status: "pendente",
    data_cumprimento: null,
    recorrente: false,
    recorrencia_tipo: null,
    recorrencia_intervalo: null,
    recorrencia_fim: null,
    recorrencia_rrule: null,
    observacoes: [pai.observacoes, `Reagendado da ocorrência de ${params.dataOcorrencia.split("-").reverse().join("/")} da série recorrente.`]
      .filter(Boolean).join("\n"),
  };
  const { data: nova, error: e2 } = await supabase.from("tarefas").insert(copia).select("id").single();
  if (e2 || !nova) throw e2 ?? new Error("Não foi possível criar o item reagendado.");
  for (const tabela of ["tarefa_responsaveis", "tarefa_envolvidos"] as const) {
    const { data: pessoas } = await (supabase.from(tabela) as any).select("usuario_id").eq("tarefa_id", params.itemId);
    if (pessoas?.length) {
      const { error: e3 } = await (supabase.from(tabela) as any)
        .insert(pessoas.map((p: any) => ({ tarefa_id: nova.id, usuario_id: p.usuario_id })));
      if (e3) throw e3;
    }
  }
  await salvarBaixaOcorrencia({
    origem: "tarefa",
    itemId: params.itemId,
    dataOcorrencia: params.dataOcorrencia,
    status: "cancelado_oculto",
    observacao: params.observacao || `Reagendado para ${params.novaData.split("-").reverse().join("/")}`,
    userId: params.userId,
  });
  return nova.id as string;
}
