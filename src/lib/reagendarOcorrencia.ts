import { addDays, differenceInCalendarDays, format, isValid, parseISO } from "date-fns";
import { exigirResponsavelOuEnvolvido } from "./pessoasAtividadeObrigatoria";

export interface ReagendamentoOcorrencia {
  itemId: string;
  dataOcorrencia: string;
  novaData: string;
  observacao?: string | null;
  userId?: string | null;
}

export function prepararItemReagendado(pai: Record<string, any>, params: ReagendamentoOcorrencia): Record<string, any> {
  const novaData = parseISO(params.novaData);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.novaData) || !isValid(novaData)) throw new Error("Informe uma data válida.");
  if (params.novaData === params.dataOcorrencia) throw new Error("Escolha uma data diferente da ocorrência original.");
  const { id, created_at, updated_at, ...campos } = pai;
  const vencimento = pai.data_vencimento && parseISO(String(pai.data_vencimento).slice(0, 10));
  const fatal = pai.data_fatal && parseISO(String(pai.data_fatal).slice(0, 10));
  const folga = fatal && vencimento ? Math.max(0, differenceInCalendarDays(fatal, vencimento)) : 0;
  return {
    ...campos,
    criado_por: params.userId ?? pai.criado_por,
    identificador_projuris: null,
    data_vencimento: params.novaData,
    data_fatal: fatal ? format(addDays(novaData, folga), "yyyy-MM-dd") : null,
    status: "pendente",
    data_cumprimento: null,
    concluido_por_nome: null,
    hora_conclusao: null,
    recorrente: false,
    recorrencia_tipo: null,
    recorrencia_intervalo: null,
    recorrencia_fim: null,
    recorrencia_rrule: null,
    observacoes: [pai.observacoes, params.observacao,
      `Reagendado da ocorrência de ${params.dataOcorrencia.split("-").reverse().join("/")} da série recorrente.`]
      .filter(Boolean).join("\n"),
  };
}

/** Só oculta a ocorrência após confirmar a cópia e todas as pessoas. */
export async function executarReagendamentoOcorrencia(
  client: any, params: ReagendamentoOcorrencia,
  ocultarOriginal: () => Promise<void>,
) {
  const { data: pai, error } = await client.from("tarefas").select("*").eq("id", params.itemId).single();
  if (error || !pai) throw error ?? new Error("Item não encontrado.");
  const copia = prepararItemReagendado(pai, params);
  const participantes: Record<string, string[]> = {};
  for (const tabela of ["tarefa_responsaveis", "tarefa_envolvidos"]) {
    const { data, error: erroPessoas } = await client.from(tabela).select("usuario_id").eq("tarefa_id", params.itemId);
    if (erroPessoas) throw erroPessoas;
    participantes[tabela] = [...new Set<string>((data || []).map((p: any) => p.usuario_id))];
  }
  exigirResponsavelOuEnvolvido([pai.responsavel_id, ...participantes.tarefa_responsaveis], participantes.tarefa_envolvidos);
  const { data: nova, error: erroCopia } = await client.from("tarefas").insert(copia).select("id").single();
  if (erroCopia || !nova) throw erroCopia ?? new Error("Não foi possível criar o item reagendado.");
  try {
    for (const tabela of ["tarefa_responsaveis", "tarefa_envolvidos"]) {
      const { data: atuais, error: erroLeitura } = await client.from(tabela).select("usuario_id").eq("tarefa_id", nova.id);
      if (erroLeitura) throw erroLeitura;
      const faltantes = participantes[tabela].filter((id) => !(atuais || []).some((p: any) => p.usuario_id === id));
      if (faltantes.length) {
        const { error: erroPessoas } = await client.from(tabela).insert(faltantes.map((id) => ({ tarefa_id: nova.id, usuario_id: id })));
        if (erroPessoas) throw erroPessoas;
      }
    }
    await ocultarOriginal();
    return nova.id as string;
  } catch (erro: any) {
    const { data: removidos, error: erroLimpeza } = await client.from("tarefas").delete().eq("id", nova.id).select("id");
    if (erroLimpeza || !removidos?.length) throw new Error(`O reagendamento não terminou. A ocorrência original foi mantida, mas confira o item criado antes de tentar novamente. ${erro?.message || ""}`);
    throw erro;
  }
}