import { somarDiasUteis, anteciparParaDiaUtil, precarregarFeriados } from "@/lib/feriados";
import { aplicarModeloChecklist } from "@/components/comum/ItemChecklist";
import { supabase } from "@/integrations/supabase/client";
import { vincularItemPublicacao } from "@/lib/vincularItemPublicacao";
import { format, addDays, addBusinessDays, addWeeks, addMonths, addYears } from "date-fns";
import { toZonedTime } from "date-fns-tz";
import { lerCamposEtapa, resolverDataEtapa, unidadeAlertaWorkflow } from "@/lib/camposEtapaWorkflow";
import { exigirResponsavelOuEnvolvido } from "@/lib/pessoasAtividadeObrigatoria";


export type WorkflowItemType =
  | "PRAZO"
  | "TAREFA"
  | "AUDIENCIA"
  | "EVENTO"
  | "PARCELAMENTO";

export const WORKFLOW_ITEM_LABELS: Record<WorkflowItemType, string> = {
  PRAZO: "Prazo",
  TAREFA: "Tarefa",
  AUDIENCIA: "Audiência",
  EVENTO: "Evento",
  PARCELAMENTO: "Parcelamento",
};

export const WORKFLOW_ITEM_SITUACAO_INICIAL: Record<WorkflowItemType, string> = {
  PRAZO: "pendente",
  TAREFA: "pendente",
  AUDIENCIA: "pendente",
  EVENTO: "pendente",
  PARCELAMENTO: "pendente",
};

export interface WorkflowEtapa {
  id: string;
  campos_item?: Record<string, any> | null;
  workflow_id: string;

  ordem: number;
  titulo: string;
  tipo_item: WorkflowItemType;
  tipo_prazo: "dias_corridos" | "dias_uteis";
  dias_previsto: number;
  dias_fatal?: number | null;
  prioridade: "baixa" | "media" | "alta" | "urgente";
  descricao?: string | null;
  exibir_kanban: boolean;
  regra_responsavel: "predefinido" | "etapa_anterior" | "iniciador";
  condicao: "sempre" | "sucesso_anterior";
  etapa_anterior_id?: string | null;
  responsavel_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Workflow {
  id: string;
  coordenacao_id: string;
  nome: string;
  descricao?: string | null;
  ativo: boolean;
  created_at: string;
  updated_at: string;
  coordenacao?: { id: string; nome: string } | null;
}

export interface WorkflowExecucao {
  id: string;
  workflow_id: string;
  processo_id: string;
  iniciado_por: string | null;
  coordenacao_id: string;
  data_inicio: string;
  status: "em_andamento" | "concluido" | "cancelado";
  observacoes?: string | null;
  publicacao_origem_tipo?: string | null;
  publicacao_origem_id?: string | null;
  created_at: string;
  updated_at: string;
  workflow?: Workflow | null;
}

export interface WorkflowExecucaoEtapa {
  id: string;
  execucao_id: string;
  etapa_id: string;
  item_id: string | null;
  item_tipo: WorkflowItemType;
  status: "pendente" | "materializada" | "concluida" | "cancelada";
  sucesso: boolean;
  ordem: number;
  data_prevista_calculada: string | null;
  data_fatal_calculada: string | null;
  created_at: string;
  updated_at: string;
  etapa?: WorkflowEtapa | null;
}

/** Alterações feitas etapa por etapa ao iniciar o fluxo. O modelo não muda. */
export interface SobrescritaEtapa {
  titulo?: string;
  tipo_item?: WorkflowItemType;
  prioridade?: "baixa" | "media" | "alta" | "urgente";
  descricao?: string | null;
  dias_previsto?: number | null;
  dias_fatal?: number | null;
  tipo_prazo?: "dias_corridos" | "dias_uteis";
  eh_defesa?: boolean;
  envolvidos?: string[];
}

export interface IniciarWorkflowInput {
  workflow_id: string;
  processo_id?: string;
  processo_numero?: string;
  coordenacao_id?: string;
  responsavel_inicial?: string;
  /** Responsáveis escolhidos por etapa ao iniciar ({ etapa_id: [usuario_id] }) */
  responsaveis_etapas?: Record<string, string[]>;
  /** Alterações por etapa ({ etapa_id: { titulo, tipo_item, ... } }) */
  sobrescritas_etapas?: Record<string, SobrescritaEtapa>;
  observacoes?: string;
  /** Data de início da execução (yyyy-MM-dd). Se vazia, assume o dia atual. */
  data_inicio?: string;
  publicacao_origem_tipo?: "termo" | "processo" | "descartada" | "datajud";
  publicacao_origem_id?: string;
}

export function calcularDataOffset(
  base: Date,
  dias: number,
  unidade: "dias_corridos" | "dias_uteis" = "dias_corridos",
  coordenacaoId?: string | null
): Date {
  if (unidade === "dias_uteis") {
    return coordenacaoId ? somarDiasUteis(base, dias, coordenacaoId) : addBusinessDays(base, dias);
  }
  return anteciparParaDiaUtil(addDays(base, dias), coordenacaoId);
}

export function formatarDataISOBrasilia(data: Date): string {
  const zoned = toZonedTime(data, "America/Sao_Paulo");
  return format(zoned, "yyyy-MM-dd");
}

export function formatarTimestampISOBrasilia(
  data: string,
  hora?: string | null
): string {
  const h = hora || "12:00";
  return `${data}T${h}:00-03:00`;
}

export function resolverResponsavelEtapa(
  etapa: WorkflowEtapa,
  contexto: {
    responsavelAnterior?: string | null;
    iniciadorId?: string | null;
    responsavelInicial?: string | null;
    /** true quando a etapa é criada ao iniciar o fluxo: a escolha feita na tela vale sempre. */
    inicioDoFluxo?: boolean;
    /** Quem concluiu a etapa anterior: fica com as etapas seguintes sem pessoa fixa no modelo. */
    concluidoPor?: string | null;
  }
): string | null | undefined {
  if (contexto.inicioDoFluxo && contexto.responsavelInicial) return contexto.responsavelInicial;
  if (!contexto.inicioDoFluxo) {
    if (etapa.regra_responsavel === "predefinido" && (etapa as any).responsavel_id) {
      return (etapa as any).responsavel_id;
    }
    const seguinte = contexto.concluidoPor || contexto.responsavelAnterior || contexto.iniciadorId;
    if (seguinte) return seguinte;
  }
  switch (etapa.regra_responsavel) {
    case "predefinido":
      return (etapa as any).responsavel_id || contexto.responsavelInicial || undefined;
    case "etapa_anterior":
      return contexto.responsavelAnterior || contexto.responsavelInicial || undefined;
    case "iniciador":
      return contexto.iniciadorId || contexto.responsavelInicial || undefined;
    default:
      return contexto.responsavelInicial || undefined;
  }
}

/**
 * O que foi alterado ao iniciar o fluxo vale só para esta execução; o modelo
 * (workflow_etapas) continua igual.
 */
export function sobrescritaDaEtapa(
  execucao: { sobrescritas_etapas?: Record<string, SobrescritaEtapa> | null } | null | undefined,
  etapaId?: string | null
): SobrescritaEtapa | null {
  if (!execucao || !etapaId) return null;
  const mapa = (execucao as any).sobrescritas_etapas;
  if (!mapa || typeof mapa !== "object") return null;
  return (mapa[etapaId] as SobrescritaEtapa) || null;
}

/** Junta a etapa do modelo com o que foi alterado ao iniciar o fluxo. */
export function mesclarEtapa(
  etapa: WorkflowEtapa,
  sobrescrita?: SobrescritaEtapa | null
): WorkflowEtapa {
  if (!sobrescrita) return etapa;
  const titulo = String(sobrescrita.titulo ?? "").trim();
  const tipo = String(sobrescrita.tipo_item ?? "").trim().toUpperCase();
  const dias = (v: number | null | undefined, atual: number) =>
    v === undefined || v === null || Number.isNaN(Number(v)) ? atual : Number(v);
  return {
    ...etapa,
    titulo: titulo || etapa.titulo,
    tipo_item: (tipo || etapa.tipo_item) as WorkflowItemType,
    prioridade: sobrescrita.prioridade || etapa.prioridade,
    descricao:
      sobrescrita.descricao === undefined ? etapa.descricao : sobrescrita.descricao || null,
    dias_previsto: dias(sobrescrita.dias_previsto, etapa.dias_previsto),
    dias_fatal:
      sobrescrita.dias_fatal === undefined
        ? etapa.dias_fatal
        : sobrescrita.dias_fatal ?? null,
    tipo_prazo: sobrescrita.tipo_prazo || etapa.tipo_prazo,
    ...(sobrescrita.eh_defesa === undefined ? {} : { campos_item: { ...(etapa.campos_item || {}), eh_defesa: sobrescrita.eh_defesa } }),
  };
}

/** Envolvidos da etapa: só os escolhidos ao iniciar, quando houver escolha. */
export function envolvidosDaEtapa(
  sobrescrita?: SobrescritaEtapa | null
): string[] {
  if (sobrescrita && Array.isArray(sobrescrita.envolvidos)) {
    return sobrescrita.envolvidos.filter(Boolean);
  }
  return [];
}

export async function criarItemWorkflow(
  execucao: WorkflowExecucao,
  etapaParam: WorkflowEtapa,
  dataReferencia: Date,
  responsavelId?: string | null,
  processoId?: string,
  processoNumero?: string,
  observacoesAnteriores?: string | null
): Promise<{ id: string; tipo: WorkflowItemType } | null> {
  const sobrescrita = sobrescritaDaEtapa(execucao as any, etapaParam?.id);
  const etapa = mesclarEtapa(etapaParam, sobrescrita);
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData?.user?.id || execucao.iniciado_por;

  // Responsáveis configurados na etapa (múltiplos)
  let responsaveisEtapa: string[] = [];
  try {
    const { data: resp } = await supabase
      .from("workflow_etapa_responsaveis")
      .select("usuario_id")
      .eq("etapa_id", etapa.id);
    responsaveisEtapa = ((resp as any[]) || []).map((r) => r.usuario_id).filter(Boolean);
  } catch {
    responsaveisEtapa = [];
  }
  // Usuários inativados não recebem itens novos do workflow
  if (responsaveisEtapa.length > 0) {
    try {
      const { data: inativos } = await supabase
        .from("profiles")
        .select("id")
        .in("id", responsaveisEtapa)
        .eq("ativo", false);
      const setInativos = new Set(((inativos as any[]) || []).map((p) => p.id));
      if (setInativos.size > 0) {
        responsaveisEtapa = responsaveisEtapa.filter((id) => !setInativos.has(id));
      }
    } catch {
      /* mantém a lista original */
    }
  }
  // Responsáveis escolhidos para esta etapa ao iniciar o fluxo têm prioridade
  const escolhidos: string[] = (((execucao as any)?.responsaveis_etapas || {})[etapa.id] || []).filter(Boolean);
  if (escolhidos.length > 0) responsaveisEtapa = escolhidos;
  const responsavelPrincipal = escolhidos[0] || responsavelId || responsaveisEtapa[0] || null;
  const todosResponsaveis = Array.from(
    new Set([...(responsavelPrincipal ? [responsavelPrincipal] : []), ...responsaveisEtapa])
  );
  exigirResponsavelOuEnvolvido(todosResponsaveis, envolvidosDaEtapa(sobrescrita));

  // A etapa é criada NO DIA da referência (início do fluxo ou conclusão da
  // etapa anterior). Os dias previstos/fatais são apenas orientativos.
  const dataCriacaoStr = formatarDataISOBrasilia(dataReferencia);
  const coordFer = execucao.coordenacao_id || null;
  try { await precarregarFeriados(coordFer); } catch { /* sem feriados */ }
  const dataBase = calcularDataOffset(
    dataReferencia,
    etapa.dias_previsto || 0,
    etapa.tipo_prazo || "dias_corridos",
    coordFer
  );
  const dataBaseStr = formatarDataISOBrasilia(dataBase);
  const dataFatal = etapa.dias_fatal
    ? formatarDataISOBrasilia(
        calcularDataOffset(dataReferencia, etapa.dias_fatal, etapa.tipo_prazo || "dias_corridos", coordFer)
      )
    : dataBaseStr;


  const tipo = String(etapa.tipo_item || "TAREFA").toUpperCase() as WorkflowItemType;

  // Campos específicos configurados na etapa (mesmos campos do formulário do tipo)
  const cfg = lerCamposEtapa(etapa, tipo);
  const dataCfg = (key: string): string | null => {
    const d = resolverDataEtapa(cfg[key], dataReferencia);
    return d ? formatarDataISOBrasilia(d) : null;
  };
  const txt = (key: string): string | null => {
    const v = cfg[key];
    return v === undefined || v === null || String(v).trim() === "" ? null : String(v).trim();
  };
  // Observações digitadas ao iniciar o workflow entram em todas as atividades
  // criadas por ele, junto com as da etapa (antes ficavam só na execução).
  // As observações da etapa anterior (ex.: prazo recursal) seguem para a próxima.
  const observacoesItem = juntarObservacoesWorkflow(
    txt("observacoes") || etapa.descricao || null,
    observacoesHerdadas(observacoesAnteriores, (execucao as any)?.observacoes)
  );
  const recorrencia = () => {
    const recorrenciaTipo = txt("recorrencia_tipo") || "nenhuma";
    const recorrenciaIntervalo = Math.max(1, Number(cfg.recorrencia_intervalo) || 1);
    const recorrenciaFim = dataCfg("recorrencia_fim");
    return {
      recorrente: recorrenciaTipo !== "nenhuma",
      recorrencia_tipo: recorrenciaTipo !== "nenhuma" ? recorrenciaTipo : null,
      recorrencia_intervalo: recorrenciaTipo !== "nenhuma" ? recorrenciaIntervalo : null,
      recorrencia_fim: recorrenciaTipo !== "nenhuma" ? recorrenciaFim : null,
      recorrencia_rrule:
        recorrenciaTipo !== "nenhuma"
          ? `FREQ=${recorrenciaTipo.toUpperCase()};INTERVAL=${recorrenciaIntervalo}${recorrenciaFim ? `;UNTIL=${recorrenciaFim.replace(/-/g, "")}T235959Z` : ""}`
          : null,
    };
  };

  const itemBase: Record<string, any> = {
    coordenacao_id: execucao.coordenacao_id,
    criado_por: userId,
    status: WORKFLOW_ITEM_SITUACAO_INICIAL[tipo],
  };
  if (processoId) itemBase.processo_id = processoId;
  // processo_numero existe apenas em audiencias_detectadas; não incluir em itemBase
  // (tarefas/eventos_agenda não possuem essa coluna).

  /**
   * Cria as ATIVIDADES (subatividades) pré-definidas da etapa dentro do item
   * recém-criado. A data prevista é a mesma data prevista do item da etapa e o
   * responsável em branco herda o responsável principal da etapa.
   * Uma falha aqui nunca derruba a criação da etapa.
   */
  const finalizar = async (
    resultado: { id: string; tipo: WorkflowItemType } | null
  ): Promise<{ id: string; tipo: WorkflowItemType } | null> => {
    if (!resultado?.id) return resultado;
    try {
      const { data: atividades } = await supabase
        .from("workflow_etapa_atividades")
        .select("titulo, responsavel_id, observacao, ordem")
        .eq("etapa_id", etapa.id)
        .order("ordem", { ascending: true });
      const rows = ((atividades as any[]) || [])
        .filter((a) => String(a?.titulo || "").trim().length > 0)
        .map((a) => ({
          tipo_item: String(resultado.tipo).toLowerCase(),
          item_id: resultado.id,
          titulo: String(a.titulo).trim(),
          responsavel_id: a.responsavel_id || responsavelPrincipal || null,
          data_prevista: dataBaseStr,
          situacao: "pendente",
          observacao: a.observacao || null,
          criado_por: userId,
        }));
      if (rows.length) {
        const { error } = await supabase.from("subatividades_item").insert(rows as any);
        if (error) throw error;
      }
    } catch (err) {
      console.error("Erro ao criar atividades da etapa do workflow:", err);
    }
    try {
      const envolvidos = envolvidosDaEtapa(sobrescrita).filter(
        (u) => !todosResponsaveis.includes(u)
      );
      if (envolvidos.length) {
        const { error: envErr } =
          tipo === "AUDIENCIA"
            ? await supabase
                .from("audiencia_envolvidos")
                .insert(envolvidos.map((u) => ({ audiencia_id: resultado.id, usuario_id: u })))
            : tipo === "EVENTO" || tipo === "PARCELAMENTO"
              ? await supabase
                  .from("evento_envolvidos")
                  .insert(envolvidos.map((u) => ({ evento_id: resultado.id, usuario_id: u })))
              : await supabase
                  .from("tarefa_envolvidos")
                  .insert(envolvidos.map((u) => ({ tarefa_id: resultado.id, usuario_id: u })));
        if (envErr) throw envErr;
      }
    } catch (err) {
      console.error("Erro ao criar envolvidos da etapa do workflow:", err);
    }
    try {
      const modeloId = (etapa as any).checklist_modelo_id;
      if (modeloId) await aplicarModeloChecklist(modeloId, String(resultado.tipo).toLowerCase(), resultado.id, userId);
    } catch (err) {
      console.error("Erro ao aplicar checklist da etapa do workflow:", err);
    }
    return resultado;
  };



  // Vincula a tarefa ao modelo de tarefa de mesmo nome da coordenação para herdar a cor do modelo.
  if ((tipo === "PRAZO" || tipo === "TAREFA") && execucao.coordenacao_id && etapa.titulo) {
    try {
      const norm = (s: string) =>
        String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toUpperCase();
      const alvo = norm(etapa.titulo);
      const { data: modelos } = await supabase
        .from("modelos_titulo_coordenacao")
        .select("id, nome, titulo, ativo")
        .eq("coordenacao_id", execucao.coordenacao_id);
      const achado = ((modelos as any[]) || []).find(
        (m) => m.ativo !== false && (norm(m.nome) === alvo || norm(m.titulo) === alvo)
      );
      if (achado) itemBase.modelo_tarefa_id = achado.id;
    } catch (err) {
      console.error("Erro ao localizar modelo da tarefa do workflow:", err);
    }
  }

  try {
    switch (tipo) {
      case "PRAZO": {
        const dataLimite = dataCfg("data_limite") || dataBaseStr;
        const dataFatalPrazo = dataCfg("data_fatal") || dataFatal;
        const { data, error } = await supabase
          .from("tarefas")
          .insert({
            ...itemBase,
            titulo: etapa.titulo,
            descricao: etapa.descricao || null,
            tipo_tarefa: "PRAZO",
            eh_defesa: etapa.campos_item?.eh_defesa === true,
            origem: "workflow",
            data_vencimento: dataLimite,
            data_base: dataCriacaoStr,
            data_prevista: dataLimite,
            data_fatal: dataFatalPrazo,
            prioridade: etapa.prioridade || "media",
            responsavel_id: responsavelPrincipal,
            observacoes: observacoesItem,
            alerta_dias: Number(cfg.alerta_dias) || null,
            alerta_unidade: unidadeAlertaWorkflow(cfg.alerta_unidade),
            prazo_dias: etapa.dias_previsto > 0 ? etapa.dias_previsto : null,
            prazo_unidade:
              etapa.dias_previsto > 0
                ? etapa.tipo_prazo === "dias_uteis"
                  ? "uteis"
                  : "corridos"
                : null,
            ...recorrencia(),
          } as any)
          .select("id")
          .single();
        if (error) throw error;
        if (todosResponsaveis.length) {
          await supabase.from("tarefa_responsaveis").insert(
            todosResponsaveis.map((u) => ({ tarefa_id: data.id, usuario_id: u }))
          );
        }
        return await finalizar({ id: data.id, tipo });
      }

      case "TAREFA": {
        const { data, error } = await supabase
          .from("tarefas")
          .insert({
            ...itemBase,
            titulo: etapa.titulo,
            descricao: etapa.descricao || null,
            tipo_tarefa: tipo,
            origem: "workflow",
            data_vencimento: dataCfg("data_vencimento") || dataBaseStr,
            data_base: dataCfg("data_base") || dataCriacaoStr,
            data_prevista: dataCfg("data_vencimento") || dataBaseStr,
            data_fatal: dataCfg("data_fatal") || dataFatal || dataBaseStr,
            hora_prevista: txt("hora_prevista"),
            hora_fatal: txt("hora_fatal"),
            link_local: txt("local"),

            prioridade: etapa.prioridade || "media",
            responsavel_id: responsavelPrincipal,
            observacoes: observacoesItem,
            alerta_dias: Number(cfg.alerta_dias) || null,
            alerta_unidade: unidadeAlertaWorkflow(cfg.alerta_unidade),
            prazo_dias: etapa.dias_previsto || 0,
            prazo_unidade: etapa.tipo_prazo === "dias_uteis" ? "uteis" : "corridos",
            ...recorrencia(),
          } as any)

          .select("id")
          .single();
        if (error) throw error;
        if (todosResponsaveis.length) {
          await supabase.from("tarefa_responsaveis").insert(
            todosResponsaveis.map((u) => ({ tarefa_id: data.id, usuario_id: u }))
          );
        }
        return await finalizar({ id: data.id, tipo });
      }

      case "AUDIENCIA": {
        const horaAudiencia = txt("hora") || "12:00";
        const dataAudienciaISO = formatarTimestampISOBrasilia(
          dataCfg("data_audiencia") || dataBaseStr,
          horaAudiencia
        );
        // Nas próximas etapas, a execução traz só processo_id; o texto do
        // número precisa ser lido no cadastro para não criar audiência sem ele.
        let numeroProcessoVinculado = processoNumero || null;
        if (processoId && !numeroProcessoVinculado) {
          const { data: processo, error: erroProcesso } = await supabase
            .from("processos")
            .select("numero")
            .eq("id", processoId)
            .maybeSingle();
          if (erroProcesso) throw erroProcesso;
          numeroProcessoVinculado = processo?.numero || null;
        }
        const novaAudienciaId =
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : undefined;
        const { error } = await supabase.from("audiencias_detectadas").insert({
          ...(novaAudienciaId ? { id: novaAudienciaId } : {}),
          ...itemBase,
          processo_id: processoId || null,
          processo_numero: numeroProcessoVinculado,
          titulo: etapa.titulo,
          tipo_audiencia: etapa.titulo,
          data_audiencia: dataAudienciaISO,
          hora: horaAudiencia,
          hora_brasilia: horaAudiencia,
          hora_fim: txt("hora_fim"),
          modalidade: txt("modalidade"),
          forum: txt("forum"),
          sala_forum: txt("sala_forum"),
          local_audiencia: txt("local_audiencia"),
          vara_camara: txt("vara_camara"),
          comarca: txt("comarca"),
          polo_ativo: txt("polo_ativo"),
          cliente: txt("cliente"),
          terceirizado: txt("terceirizado"),
          preposto: txt("preposto"),
          testemunhas: txt("testemunhas"),
          alerta_valor: Number(cfg.alerta_valor) || null,
          alerta_unidade: txt("alerta_unidade"),
          observacoes: observacoesItem,
          origem: "workflow",
        } as any);

        if (error) throw error;
        const id =
          novaAudienciaId ||
          (await buscarAudienciaPorTituloData(etapa.titulo, dataAudienciaISO)) ||
          "";
        if (id && todosResponsaveis.length) {
          await supabase
            .from("audiencia_envolvidos")
            .insert(todosResponsaveis.map((u) => ({ audiencia_id: id, usuario_id: u })));
        }
        return await finalizar({ id, tipo });
      }

      case "EVENTO": {
        const horaInicioEv = txt("hora_inicio");
        const horaFimEv = txt("hora_fim");
        const dataFimEvStr = dataCfg("data_fim");
        const diaInteiro =
          cfg.dia_inteiro !== undefined ? !!cfg.dia_inteiro : !horaInicioEv;
        const dataInicio = formatarTimestampISOBrasilia(
          dataCfg("data_inicio") || dataBaseStr,
          horaInicioEv || "09:00"
        );
        const { data, error } = await supabase
          .from("eventos_agenda")
          .insert({
            ...itemBase,
            titulo: etapa.titulo,
            descricao: observacoesItem,
            tipo: "evento",
            origem: "workflow",
            data_inicio: dataInicio,
            data_fim:
              dataFimEvStr || horaFimEv
                ? formatarTimestampISOBrasilia(
                    dataFimEvStr || dataCfg("data_inicio") || dataBaseStr,
                    horaFimEv || horaInicioEv || "09:00"
                  )
                : null,
            dia_inteiro: diaInteiro,
            local: txt("local"),
            modalidade: txt("modalidade"),
            ...recorrencia(),
            total_parcelas: null,
          } as any)

          .select("id")
          .single();
        if (error) throw error;
        if (todosResponsaveis.length) {
          await supabase
            .from("participantes_evento")
            .insert(todosResponsaveis.map((u) => ({ evento_id: data.id, usuario_id: u })));
        }
        const alertaMinutos = Number(cfg.alerta_minutos) || 0;
        if (alertaMinutos > 0) {
          const { error: alertaError } = await supabase
            .from("alertas_evento")
            .insert({ evento_id: data.id, minutos_antes: alertaMinutos });
          if (alertaError) throw alertaError;
        }
        return await finalizar({ id: data.id, tipo });
      }

      case "PARCELAMENTO": {
        const primeiraParcelaStr = dataCfg("dataVencimento") || dataBaseStr;
        const dataInicio = formatarTimestampISOBrasilia(
          primeiraParcelaStr,
          txt("hora_alerta") || "09:00"
        );
        const totalParcelas =
          parseInt(String(cfg.totalParcelas ?? "")) || (etapa as any).total_parcelas || 12;
        const intervalo =
          txt("intervalo") || (etapa as any).intervalo_parcelas || "mensal";
        const valorParcela = txt("valorPadrao")
          ? parseFloat(String(txt("valorPadrao")).replace(/\./g, "").replace(",", ".")) || null
          : null;
        const { data: evento, error } = await supabase
          .from("eventos_agenda")
          .insert({
            ...itemBase,
            titulo: etapa.titulo,
            descricao: etapa.descricao || `Parcelamento com ${totalParcelas} parcelas`,
            tipo: "parcelamento",
            origem: "workflow",
            data_inicio: dataInicio,
            dia_inteiro: true,
            total_parcelas: totalParcelas,
            valor_parcela: valorParcela,
            recorrente: true,
          } as any)
          .select("id")
          .single();
        if (error) throw error;
        if (todosResponsaveis.length) {
          await supabase
            .from("participantes_evento")
            .insert(todosResponsaveis.map((u) => ({ evento_id: evento.id, usuario_id: u })));
        }
        const baseParcelas = new Date(`${primeiraParcelaStr}T12:00:00`);
        const parcelas = Array.from({ length: totalParcelas }, (_, i) => ({
          evento_id: evento.id,
          numero: i + 1,
          data_vencimento: formatarDataISOBrasilia(
            intervalo === "semanal"
              ? addWeeks(baseParcelas, i)
              : intervalo === "quinzenal"
                ? addDays(baseParcelas, i * 15)
                : intervalo === "anual"
                  ? addYears(baseParcelas, i)
                  : addMonths(baseParcelas, i)
          ),
          valor: valorParcela,
          status: "pendente",
        }));
        await supabase.from("parcelas_evento").insert(parcelas as any);

        return await finalizar({ id: evento.id, tipo });
      }

      default:
        return null;
    }
  } catch (err: any) {
    console.error("Erro ao criar item de workflow:", err);
    throw err;
  }
}

async function buscarAudienciaPorTituloData(
  titulo: string,
  dataISO: string
): Promise<string | null> {
  const { data, error } = await supabase
    .from("audiencias_detectadas")
    .select("id")
    .eq("data_audiencia", dataISO)
    .ilike("titulo", titulo)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return data.id;
}

/* ------------------------------------------------------------------ */
/* Avanço automático de etapas                                        */
/* ------------------------------------------------------------------ */

/** Situações que indicam conclusão COM sucesso de um item. */
export const WORKFLOW_STATUS_SUCESSO = [
  "cumprido",
  "protocolado",
  "baixado",
  "verificado",
  "tratado",
];

/** Situações que indicam conclusão SEM sucesso (interrompe o ramo). */
export const WORKFLOW_STATUS_INSUCESSO = ["concluido_sem_sucesso", "cancelado"];

/** Junta as observações da etapa anterior às do início do fluxo, sem repetir. */
export function observacoesHerdadas(
  daAnterior: string | null | undefined,
  daExecucao: string | null | undefined
): string | null {
  return juntarObservacoesWorkflow(daAnterior, daExecucao);
}

async function buscarObservacoesItem(tipoRaw: WorkflowItemType | null, itemId: string | null): Promise<string | null> {
  if (!tipoRaw || !itemId) return null;
  const tipo = String(tipoRaw).toUpperCase();
  try {
    if (tipo === "TAREFA" || tipo === "PRAZO") {
      const { data } = await supabase.from("tarefas").select("observacoes").eq("id", itemId).maybeSingle();
      return (data as any)?.observacoes || null;
    }
    if (tipo === "AUDIENCIA") {
      const { data } = await (supabase as any).from("audiencias_detectadas").select("observacoes").eq("id", itemId).maybeSingle();
      return (data as any)?.observacoes || null;
    }
    if (tipo === "EVENTO" || tipo === "PARCELAMENTO") {
      const { data } = await (supabase as any).from("eventos_agenda").select("descricao").eq("id", itemId).maybeSingle();
      return (data as any)?.descricao || null;
    }
  } catch { /* sem observações */ }
  return null;
}

export async function buscarResponsavelItem(
  tipoRaw: WorkflowItemType | null,
  itemId: string | null
): Promise<string | null> {
  if (!tipoRaw || !itemId) return null;
  const tipo = String(tipoRaw).toUpperCase() as WorkflowItemType;
  try {
    switch (tipo) {
      case "PRAZO":
      case "TAREFA": {
        const { data } = await supabase
          .from("tarefas")
          .select("responsavel_id")
          .eq("id", itemId)
          .maybeSingle();
        return (data as any)?.responsavel_id || null;
      }
      case "AUDIENCIA": {
        const { data } = await supabase
          .from("audiencias_detectadas")
          .select("criado_por")
          .eq("id", itemId)
          .maybeSingle();
        return (data as any)?.criado_por || null;
      }
      case "EVENTO":
      case "PARCELAMENTO": {
        const { data } = await supabase
          .from("participantes_evento")
          .select("usuario_id")
          .eq("evento_id", itemId)
          .limit(1)
          .maybeSingle();
        return (data as any)?.usuario_id || null;
      }
      default:
        return null;
    }
  } catch {
    return null;
  }
}

/**
 * Conclui a etapa ativa de uma execução e materializa a próxima etapa elegível.
 * Retorna { concluido: true } quando não há mais etapas a materializar.
 */
export async function avancarExecucaoWorkflow(
  execucaoId: string,
  sucesso = true,
  etapaExecId?: string
): Promise<{ concluido: boolean }> {
  const { data: execucao, error: execError } = await supabase
    .from("workflow_execucoes")
    .select("*")
    .eq("id", execucaoId)
    .maybeSingle();
  if (execError || !execucao) throw execError || new Error("Execução não encontrada");

  const { data: etapasExec, error: etapasError } = await supabase
    .from("workflow_execucao_etapas")
    .select("*, etapa:workflow_etapas(*)")
    .eq("execucao_id", execucaoId)
    .order("ordem", { ascending: true });
  if (etapasError || !etapasExec) throw etapasError || new Error("Etapas não encontradas");

  const execucaoCast = execucao as any;
  const etapas = (etapasExec as any[]).map((e) => ({
    ...e,
    etapa: e.etapa as WorkflowEtapa,
  })) as WorkflowExecucaoEtapa[];

  const etapaConcluida = etapaExecId
    ? etapas.find((e) => e.id === etapaExecId && e.status === "materializada")
    : etapas.find((e) => e.status === "materializada");
  if (!etapaConcluida) throw new Error("Nenhuma etapa ativa para concluir");

  const ordemAtual = etapaConcluida.etapa?.ordem || 0;
  await supabase
    .from("workflow_execucao_etapas")
    .update({ status: "concluida", sucesso })
    .eq("id", etapaConcluida.id);
  etapaConcluida.status = "concluida" as any;
  etapaConcluida.sucesso = sucesso as any;

  const candidatas = etapas.filter(
    (e) => (e.etapa?.ordem || 0) > ordemAtual && e.status === "pendente"
  );

  const elegiveis: WorkflowExecucaoEtapa[] = [];
  for (const cand of candidatas) {
    const condicao = cand.etapa?.condicao || "sempre";
    if (condicao === "sucesso_anterior") {
      const refId = cand.etapa?.etapa_anterior_id;
      let ok: boolean;
      if (refId) {
        const ref = etapas.find((e) => e.etapa_id === refId);
        if (ref && ref.status !== "concluida" && ref.status !== "cancelada") continue; // ramo ainda não chegou lá
        ok = ref?.status === "concluida" && !!ref?.sucesso;
      } else {
        ok = !!etapaConcluida.sucesso;
      }
      if (!ok) {
        await supabase
          .from("workflow_execucao_etapas")
          .update({ status: "cancelada", sucesso: false })
          .eq("id", cand.id)
          .eq("status", "pendente");
        cand.status = "cancelada" as any;
        continue;
      }
      elegiveis.push(cand);
      // Etapa dependente: materializa apenas ela nesta rodada.
      break;
    }
    elegiveis.push(cand);
  }

  const criadas = await materializarEtapas(execucaoCast, elegiveis, etapaConcluida);
  return { concluido: await encerrarSeTerminou(execucaoId, criadas) };
}

/**
 * Só encerra a execução quando não sobra nenhuma etapa ativa (com item) nem
 * pendente. Antes, qualquer rodada sem próxima etapa encerrava o fluxo,
 * mesmo com outros ramos em aberto.
 */
async function encerrarSeTerminou(execucaoId: string, criadas: number): Promise<boolean> {
  if (criadas > 0) return false;
  const { data } = await supabase
    .from("workflow_execucao_etapas")
    .select("id, status, item_id")
    .eq("execucao_id", execucaoId)
    .in("status", ["pendente", "materializada"]);
  if ((data || []).length > 0) return false;
  await supabase
    .from("workflow_execucoes")
    .update({ status: "concluido" })
    .eq("id", execucaoId)
    .eq("status", "em_andamento");
  return true;
}

/**
 * Cria os itens das etapas elegíveis. Cada etapa é "reservada" antes
 * (pendente → materializada) para que duas telas abertas não criem a mesma
 * tarefa duas vezes; se a criação falhar, a etapa volta a pendente e é
 * retomada na próxima conferência.
 */
async function materializarEtapas(
  execucaoCast: any,
  elegiveis: WorkflowExecucaoEtapa[],
  etapaReferencia: WorkflowExecucaoEtapa | null
): Promise<number> {
  if (elegiveis.length === 0) return 0;
  const dataReferencia = new Date();
  const responsavelAnterior = etapaReferencia?.item_id
    ? await buscarResponsavelItem(etapaReferencia.item_tipo, etapaReferencia.item_id)
    : null;
  const observacoesAnteriores = etapaReferencia?.item_id
    ? await buscarObservacoesItem(etapaReferencia.item_tipo, etapaReferencia.item_id)
    : null;
  const { data: sessaoConclusao } = await supabase.auth.getUser();
  const concluidoPor = etapaReferencia ? sessaoConclusao?.user?.id ?? null : null;

  let criadas = 0;
  for (const proxima of elegiveis) {
    const { data: reservada } = await supabase
      .from("workflow_execucao_etapas")
      .update({ status: "materializada" })
      .eq("id", proxima.id)
      .eq("status", "pendente")
      .select("id");
    if (!reservada || reservada.length === 0) continue; // outra tela já criou

    try {
      const etapaEfetiva = mesclarEtapa(
        proxima.etapa as WorkflowEtapa,
        sobrescritaDaEtapa(execucaoCast, (proxima.etapa as WorkflowEtapa)?.id)
      );
      const responsavel = resolverResponsavelEtapa(etapaEfetiva, {
        responsavelAnterior,
        iniciadorId: execucaoCast.iniciado_por,
        concluidoPor,
      });

      const item = await criarItemWorkflow(
        execucaoCast as WorkflowExecucao,
        etapaEfetiva,
        dataReferencia,
        responsavel,
        execucaoCast.processo_id,
        execucaoCast.processo_numero,
        observacoesAnteriores
      );
      if (!item?.id) throw new Error("Item da etapa não foi criado");

      // Etapas seguintes herdam a mesma publicação de origem do workflow
      if (execucaoCast.publicacao_origem_id) {
        try {
          await vincularItemPublicacao(
            { id: item.id, tipo: String(item.tipo || (proxima.etapa as WorkflowEtapa).tipo_item || "tarefa") },
            { tipo: execucaoCast.publicacao_origem_tipo, id: execucaoCast.publicacao_origem_id },
          );
        } catch (e) {
          console.error("Falha ao vincular publicação ao item do workflow", e);
        }
      }

      const tp = (etapaEfetiva?.tipo_prazo || "dias_corridos") as
        | "dias_corridos"
        | "dias_uteis";
      const coordFer2 = (execucaoCast as any)?.coordenacao_id || null;
      try { await precarregarFeriados(coordFer2); } catch { /* sem feriados */ }
      const dataPrevista = etapaEfetiva?.dias_previsto
        ? formatarDataISOBrasilia(
            calcularDataOffset(dataReferencia, etapaEfetiva.dias_previsto, tp, coordFer2)
          )
        : formatarDataISOBrasilia(dataReferencia);
      const dataFatal = etapaEfetiva?.dias_fatal
        ? formatarDataISOBrasilia(
            calcularDataOffset(dataReferencia, etapaEfetiva.dias_fatal, tp, coordFer2)
          )
        : dataPrevista;

      const { error: updErr } = await supabase
        .from("workflow_execucao_etapas")
        .update({
          status: "materializada",
          item_id: item.id,
          item_tipo: item.tipo || etapaEfetiva.tipo_item,
          data_prevista_calculada: dataPrevista,
          data_fatal_calculada: dataFatal,
        })
        .eq("id", proxima.id);
      if (updErr) throw updErr;
      proxima.status = "materializada" as any;
      proxima.item_id = item.id as any;
      criadas++;
    } catch (err) {
      console.error("Falha ao criar etapa do workflow; será retomada", proxima.id, err);
      await supabase
        .from("workflow_execucao_etapas")
        .update({ status: "pendente" })
        .eq("id", proxima.id)
        .is("item_id", null);
    }
  }
  return criadas;
}

/**
 * Retoma execuções em andamento que ficaram sem nenhuma etapa ativa
 * (ex.: a criação da próxima etapa foi interrompida, ou fluxo migrado cuja
 * etapa aberta não tinha tarefa). Materializa a primeira etapa pendente
 * cujo pré-requisito já foi resolvido.
 */
export async function retomarExecucoesTravadas(): Promise<number> {
  const limite = new Date(Date.now() - 3 * 60 * 1000).toISOString();
  // Reservas interrompidas (sem item há mais de 3 min) voltam a pendente.
  await supabase
    .from("workflow_execucao_etapas")
    .update({ status: "pendente" })
    .eq("status", "materializada")
    .is("item_id", null)
    .lt("updated_at", limite);

  const ids: string[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase
      .from("workflow_execucoes")
      .select("id")
      .eq("status", "em_andamento")
      .range(de, de + 999);
    if (error || !data) break;
    ids.push(...data.map((d: any) => d.id));
    if (data.length < 1000) break;
  }

  let retomadas = 0;
  for (let i = 0; i < ids.length; i += 80) {
    const lote = ids.slice(i, i + 80);
    const { data: rows } = await supabase
      .from("workflow_execucao_etapas")
      .select("*, etapa:workflow_etapas(*)")
      .in("execucao_id", lote);
    const porExec = new Map<string, WorkflowExecucaoEtapa[]>();
    for (const r of (rows as any[]) || []) {
      const l = porExec.get(r.execucao_id) || [];
      l.push(r);
      porExec.set(r.execucao_id, l);
    }
    for (const [execId, etapas] of porExec) {
      if (etapas.some((e) => e.status === "materializada")) continue; // tem etapa ativa
      const pendentes = etapas
        .filter((e) => e.status === "pendente")
        .sort((a, b) => (a.etapa?.ordem || 0) - (b.etapa?.ordem || 0));
      if (pendentes.length === 0) {
        await encerrarSeTerminou(execId, 0);
        continue;
      }
      const resolvida = (e?: WorkflowExecucaoEtapa) =>
        !e || e.status === "concluida" || e.status === "cancelada";
      const elegivel = pendentes.find((p) => {
        const refId = p.etapa?.etapa_anterior_id;
        if (refId) return resolvida(etapas.find((e) => e.etapa_id === refId));
        return etapas
          .filter((e) => (e.etapa?.ordem || 0) < (p.etapa?.ordem || 0))
          .every((e) => resolvida(e));
      });
      if (!elegivel) continue;
      const refId = elegivel.etapa?.etapa_anterior_id;
      const referencia =
        (refId && etapas.find((e) => e.etapa_id === refId)) ||
        etapas
          .filter((e) => e.status === "concluida")
          .sort((a, b) => (b.etapa?.ordem || 0) - (a.etapa?.ordem || 0))[0] ||
        null;
      const { data: exec } = await supabase
        .from("workflow_execucoes")
        .select("*")
        .eq("id", execId)
        .maybeSingle();
      if (!exec) continue;
      try {
        retomadas += await materializarEtapas(exec, [elegivel], referencia);
      } catch (err) {
        console.error("Falha ao retomar workflow", execId, err);
      }
    }
  }
  return retomadas;
}

/** Lê em lote (até 200 IDs por consulta, por tipo) a situação dos itens de workflow. */
async function lerStatusItensEmLote(
  rows: { item_tipo: WorkflowItemType | null; item_id: string }[]
): Promise<Map<string, string>> {
  const grupos: Record<string, string[]> = { tarefas: [], audiencias_detectadas: [], eventos_agenda: [] };
  for (const r of rows) {
    const t = String(r.item_tipo || "TAREFA").toUpperCase();
    const tabela = t === "TAREFA" || t === "PRAZO" ? "tarefas" : t === "AUDIENCIA" ? "audiencias_detectadas" : "eventos_agenda";
    grupos[tabela].push(r.item_id);
  }
  const mapa = new Map<string, string>();
  for (const [tabela, ids] of Object.entries(grupos)) {
    const unicos = Array.from(new Set(ids));
    for (let i = 0; i < unicos.length; i += 200) {
      const { data } = await supabase
        .from(tabela as any)
        .select("id, status")
        .in("id", unicos.slice(i, i + 200));
      for (const d of (data as any[]) || []) if (d?.status) mapa.set(d.id, d.status);
    }
  }
  return mapa;
}

/** Lê a situação atual de um item criado por workflow. */
async function lerStatusItem(
  tipoRaw: WorkflowItemType | null,
  itemId: string
): Promise<string | null> {
  const tipo = String(tipoRaw || "TAREFA").toUpperCase();
  try {
    if (tipo === "TAREFA" || tipo === "PRAZO") {
      const { data } = await supabase
        .from("tarefas")
        .select("status")
        .eq("id", itemId)
        .maybeSingle();
      return (data as any)?.status || null;
    }
    if (tipo === "AUDIENCIA") {
      const { data } = await supabase
        .from("audiencias_detectadas")
        .select("status")
        .eq("id", itemId)
        .maybeSingle();
      return (data as any)?.status || null;
    }
    const { data } = await supabase
      .from("eventos_agenda")
      .select("status")
      .eq("id", itemId)
      .maybeSingle();
    return (data as any)?.status || null;
  } catch {
    return null;
  }
}

/**
 * Verifica os itens ativos de workflow: se o item já foi concluído
 * (com ou sem sucesso) na tela de tarefas/agenda, avança a execução.
 * Retorna quantas execuções avançaram.
 */
export async function sincronizarWorkflowsPorItens(): Promise<number> {
  const { data, error } = await supabase
    .from("workflow_execucao_etapas")
    .select("id, execucao_id, item_id, item_tipo, status")
    .eq("status", "materializada")
    .not("item_id", "is", null);
  if (error || !data) return 0;

  const statusPorId = await lerStatusItensEmLote(data as any[]);
  let avancadas = 0;
  for (const row of data as any[]) {
    const status = statusPorId.get(row.item_id) ?? null;
    if (!status) continue;
    const sucesso = WORKFLOW_STATUS_SUCESSO.includes(status);
    const insucesso = WORKFLOW_STATUS_INSUCESSO.includes(status);
    if (!sucesso && !insucesso) continue;
    try {
      await avancarExecucaoWorkflow(row.execucao_id, sucesso, row.id);
      avancadas++;
    } catch (err) {
      console.error("Falha ao avançar workflow", row.execucao_id, err);
    }
  }
  return avancadas;
}

/**
 * Avanço IMEDIATO: chamado logo após mudar a situação de um item.
 * Se o item pertencer a uma etapa ativa de workflow e a nova situação
 * for de conclusão (com ou sem sucesso), materializa a próxima etapa.
 * Best-effort: nunca lança erro para não quebrar o salvamento do item.
 */
export async function sincronizarWorkflowPorItem(
  itemId?: string | null,
  statusConhecido?: string | null
): Promise<boolean> {
  if (!itemId) return false;
  const id = String(itemId).split("::")[0];
  try {
    const { data, error } = await supabase
      .from("workflow_execucao_etapas")
      .select("id, execucao_id, item_id, item_tipo, status")
      .eq("status", "materializada")
      .eq("item_id", id)
      .maybeSingle();
    if (error || !data) return false;

    const row = data as any;
    const status =
      statusConhecido || (await lerStatusItem(row.item_tipo, row.item_id));
    if (!status) return false;
    const st = String(status).toLowerCase();
    const sucesso = WORKFLOW_STATUS_SUCESSO.includes(st);
    const insucesso = WORKFLOW_STATUS_INSUCESSO.includes(st);
    if (!sucesso && !insucesso) return false;

    await avancarExecucaoWorkflow(row.execucao_id, sucesso, row.id);
    return true;
  } catch (err) {
    console.error("Falha ao sincronizar workflow do item", itemId, err);
    return false;
  }
}

export function juntarObservacoesWorkflow(
  daEtapa: string | null | undefined,
  daExecucao: string | null | undefined
): string | null {
  const a = (daEtapa || "").trim();
  const b = (daExecucao || "").trim();
  if (!b) return a || null;
  if (!a) return b;
  if (a.includes(b)) return a;
  return `${b}\n\n${a}`;
}
