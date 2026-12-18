import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corpoRequisicaoJudit, numeroConsultavel, relacionadosSuperiores } from "../_shared/judit-instancias.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  extrairCamposDoJuditRaw,
  extrairPartesDoJuditRaw,
  extrairStepsDoJuditRaw,
} from "../_shared/juditRawCampos.ts";
import { coordenacaoDoUsuario } from "../_shared/coordenacao-usuario.ts";
import { resolverPartesEmail, escaparHtml } from "./partesEmail.ts";
import { itemDoResultado } from "./saneamento.ts";
import {
  classificarFalha,
  decidirConsulta,
  deveCederRodada,
  estaAtrasado,
  limiteDiasUteis,
  tentativasAposConsulta,
} from "./fila.ts";
import { geminiChatCompletionsFetch, mensagemErroIa } from "../_shared/gemini-openai-compat.ts";
import {
  iaValeNoProcesso,
  deveResumirEvento,
  interpretarResposta,
  montarMensagemUsuario,
  prefixoAviso,
  MAX_EVENTOS_POR_CHAMADA,
  PROMPT_SISTEMA,
  type EventoParaResumo,
  type ResumoEvento,
} from "./resumoIa.ts";

const IA_TEMPO_LIMITE_MS = 25_000;

/**
 * Pede à IA o resumo das movimentações novas. Nunca lança: em falha devolve
 * `erro` e o chamador deixa os eventos pendentes, sem afetar gravação e avisos.
 */
async function resumirEventos(
  eventos: EventoParaResumo[],
  authHeader: string | null,
): Promise<{ resumos: ResumoEvento[]; modelo: string | null; erro: string | null }> {
  try {
    const chamada = geminiChatCompletionsFetch({
      _ai_usage: { edgeFunction: "judit-acompanhamento-especial", authHeader, origem: "acompanhamento-especial-resumo" },
      messages: [
        { role: "system", content: PROMPT_SISTEMA },
        { role: "user", content: montarMensagemUsuario(eventos) },
      ],
      max_tokens: 4000,
      temperature: 0.1,
      response_format: { type: "json_object" },
    });
    const resp = await Promise.race([
      chamada,
      new Promise<null>((r) => setTimeout(() => r(null), IA_TEMPO_LIMITE_MS)),
    ]);
    if (!resp) return { resumos: [], modelo: null, erro: "A IA não respondeu a tempo." };
    if (!resp.ok) return { resumos: [], modelo: null, erro: await mensagemErroIa(resp) };
    const dados = await resp.json();
    const texto = dados?.choices?.[0]?.message?.content ?? "";
    const resumos = interpretarResposta(texto, eventos);
    return {
      resumos,
      modelo: typeof dados?.model === "string" ? dados.model : "gemini-flash-latest",
      erro: resumos.length === 0 ? "A IA devolveu uma resposta sem resumos válidos." : null,
    };
  } catch (e) {
    return { resumos: [], modelo: null, erro: (e as Error)?.message ?? String(e) };
  }
}

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const EMAIL_FROM = Deno.env.get("EMAIL_FROM") ?? "JurisControl <alertas@juriscontrol.adv.br>";

/** Envia e-mail via Resend. Nunca lança — retorna status para o histórico. */
async function enviarEmailResend(to: string, subject: string, html: string) {
  if (!RESEND_API_KEY) return { ok: false, erro: "RESEND_API_KEY não configurada" };
  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, html }),
    });
    if (!resp.ok) return { ok: false, erro: `resend ${resp.status}: ${await resp.text()}` };
    await resp.json().catch(() => null);
    return { ok: true as const, erro: null };
  } catch (e) {
    return { ok: false, erro: String((e as Error)?.message ?? e) };
  }
}

// Campos do formulário "Visão Geral" que a Judit consegue preencher.
// Regra: NUNCA sobrescrever valor já preenchido pelo advogado — só grava
// quando o campo está vazio. Divergências são registradas para aviso no painel.
const CAMPOS_SINCRONIZAVEIS = [
  "tribunal", "orgao_julgador", "classe", "natureza", "assunto", "materia",
  "comarca", "vara", "uf", "instancia", "justica", "esfera", "area", "sistema",
  "data_distribuicao", "data_citacao", "data_recebimento", "valor_causa",
  "polo_ativo", "polo_passivo", "reclamante", "reclamados",
  "terceiro_envolvido", "pedidos", "fase", "segredo_justica",
] as const;

const vazio = (v: any) =>
  v === null || v === undefined || (typeof v === "string" && v.trim() === "");

const comparavel = (v: any) => {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  return String(v).trim().toLowerCase().replace(/\s+/g, " ");
};

/**
 * Aplica no processo o MESMO efeito do botão Judit da tela Processos e Casos:
 *  - `processos`: só preenche campos vazios (jamais sobrescreve o advogado)
 *  - `processos_partes` (aba Partes): sempre regravada a partir da Judit
 *  - `movimentacoes` (aba Andamentos): insere novos, com dedup data+descrição
 *  - `consultas_judit` (aba Análise Judit): já gravada pelo fluxo principal
 * Divergências (campo preenchido pelo advogado ≠ valor da Judit) são
 * registradas em `acompanhamento_especial_divergencias`.
 */
async function sincronizarProcessoComJudit(
  supabase: any,
  processoId: string,
  cnj: string,
  payloadJudit: any,
  execucaoId: string | null,
) {
  const resumo = { campos_preenchidos: 0, partes: 0, andamentos: 0, divergencias: 0, campos_divergentes: [] as string[] };
  const wrapper = { _judit_raw: { cache_lookup: payloadJudit?.response_data || payloadJudit, crawler: null } };

  // ── 1. Campos do formulário ───────────────────────────────────────────────
  const campos = extrairCamposDoJuditRaw(wrapper);
  const { data: atual } = await supabase
    .from("processos")
    .select(`id, judit_campos, ${CAMPOS_SINCRONIZAVEIS.join(", ")}`)
    .eq("id", processoId)
    .maybeSingle();

  if (atual) {
    const update: Record<string, any> = {};
    const jaJudit = new Set<string>(
      Array.isArray(atual.judit_campos) ? atual.judit_campos.map(String) : [],
    );
    const divergencias: any[] = [];

    for (const campo of CAMPOS_SINCRONIZAVEIS) {
      const valorJudit = (campos as any)[campo];
      if (vazio(valorJudit)) continue;
      const valorAtual = (atual as any)[campo];
      if (vazio(valorAtual)) {
        update[campo] = valorJudit;
        jaJudit.add(campo);
        continue;
      }
      // Campo já preenchido — se o valor era da própria Judit, atualiza;
      // se foi digitado pelo advogado, preserva e registra a divergência.
      if (comparavel(valorAtual) === comparavel(valorJudit)) continue;
      if (jaJudit.has(campo)) {
        update[campo] = valorJudit;
        continue;
      }
      divergencias.push({
        processo_id: processoId,
        processo_numero: cnj,
        campo,
        valor_atual: String(valorAtual).slice(0, 500),
        valor_judit: String(valorJudit).slice(0, 500),
        execucao_id: execucaoId,
      });
    }

    if (Object.keys(update).length > 0) {
      update.judit_campos = Array.from(jaJudit);
      const { error: upErr } = await supabase.from("processos").update(update).eq("id", processoId);
      if (!upErr) resumo.campos_preenchidos = Object.keys(update).length - 1;
      else console.warn("[acomp-especial] update processos:", upErr.message);
    }

    if (divergencias.length > 0) {
      // Substitui as divergências pendentes do mesmo campo (mantém 1 por campo)
      for (const d of divergencias) {
        await supabase
          .from("acompanhamento_especial_divergencias")
          .delete()
          .eq("processo_id", processoId)
          .eq("campo", d.campo)
          .is("resolvido_em", null);
      }
      const { error: divErr } = await supabase
        .from("acompanhamento_especial_divergencias")
        .insert(divergencias);
      if (!divErr) {
        resumo.divergencias = divergencias.length;
        resumo.campos_divergentes = divergencias.map((d) => String(d.campo));
      }
      else console.warn("[acomp-especial] divergencias:", divErr.message);
    }
  }

  // ── 2. Partes + advogados (aba Partes) — sempre atualizada ────────────────
  try {
    const partes = extrairPartesDoJuditRaw(wrapper);
    if (partes.length > 0) {
      await supabase
        .from("processos_partes")
        .delete()
        .eq("processo_id", processoId)
        .eq("fonte", "judit");
      const rows = partes.map((p: any) => ({
        processo_id: processoId,
        nome: p.nome,
        documento: p.documento,
        tipo_pessoa: p.tipo_pessoa,
        polo: p.polo,
        lado_efetivo: p.lado_efetivo,
        is_advogado: p.is_advogado,
        fonte: "judit",
        raw: { ...(p.raw || {}), advogado_de: p.advogado_de, oab: p.oab },
      }));
      for (let i = 0; i < rows.length; i += 200) {
        await supabase.from("processos_partes").insert(rows.slice(i, i + 200));
      }
      resumo.partes = rows.length;
      const advogados = partes
        .filter((p: any) => p.is_advogado && p.nome)
        .map((p: any) => ({
          nome: p.nome,
          documento: p.documento || null,
          oab: p.oab || null,
          advogado_de: p.advogado_de || null,
          polo: p.polo || null,
          fonte: "judit",
        }));
      if (advogados.length > 0) {
        await supabase
          .from("processos")
          .update({ advogados_identificados: advogados })
          .eq("id", processoId);
      }
    }
  } catch (e) {
    console.warn("[acomp-especial] partes:", (e as Error).message);
  }

  // ── 3. Andamentos (aba Andamentos) — sempre atualizada, com dedup ─────────
  try {
    const steps = extrairStepsDoJuditRaw(wrapper);
    if (steps.length > 0) {
      const { data: existentes } = await supabase
        .from("movimentacoes")
        .select("data_movimentacao, descricao")
        .eq("processo_id", processoId)
        .limit(5000);
      const jaTem = new Set(
        ((existentes as any[]) || []).map(
          (m) => `${String(m.data_movimentacao || "").substring(0, 10)}|${String(m.descricao || "").trim()}`,
        ),
      );
      const rows = steps
        .filter((s: any) => !jaTem.has(`${s.data}|${s.descricao}`))
        .map((s: any) => ({
          processo_id: processoId,
          data_movimentacao: `${s.data}T12:00:00.000Z`,
          descricao: s.descricao,
          tipo: null,
          fonte: "judit",
          codigo: s.codigo != null ? String(s.codigo) : null,
          raw: s.raw ?? null,
        }));
      for (let i = 0; i < rows.length; i += 200) {
        await supabase.from("movimentacoes").insert(rows.slice(i, i + 200));
      }
      resumo.andamentos = rows.length;
    }
  } catch (e) {
    console.warn("[acomp-especial] andamentos:", (e as Error).message);
  }

  return resumo;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// ── Fallback de crawler Judit ───────────────────────────────────────────────
// O endpoint de cache (`GET /lawsuits/{cnj}`) devolve vazio (ou LAWSUIT_NOT_FOUND)
// quando a Judit ainda não tem o processo indexado. Nesses casos criamos uma
// requisição de crawler e aguardamos o resultado, senão o acompanhamento nunca
// enxerga movimentação nova e o usuário nunca é avisado.
const JUDIT_REQUESTS_URL = "https://requests.prod.judit.io/requests";
const JUDIT_RESPONSES_URL = "https://requests.prod.judit.io/responses";
const CRAWLER_POLL_TIMEOUT_MS = 15_000;
const CRAWLER_POLL_INTERVAL_MS = 3_000;
// Limite de números em tribunal superior consultados por processo a cada verificação.
const MAX_NUMEROS_SUPERIORES = 3;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function temDadosUteis(rd: any) {
  if (!rd || typeof rd !== "object") return false;
  // Movimentações são o objetivo do acompanhamento: se o cache voltou sem
  // steps, tratamos como "sem dados úteis" para forçar o crawler.
  return !!rd.steps?.length;
}

async function juditCrawler(
  apiKey: string,
  cnj: string,
  withAttachments: boolean,
  tribunaisSuperiores = false,
): Promise<any | null> {
  try {
    const r = await fetch(JUDIT_REQUESTS_URL, {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(corpoRequisicaoJudit(cnj, 0, withAttachments, tribunaisSuperiores)),
    });
    if (!r.ok) {
      console.warn(`[acomp-especial] POST /requests ${r.status}: ${await r.text()}`);
      return null;
    }
    const requestId = (await r.json())?.request_id;
    if (!requestId) return null;

    // A busca complementar nos tribunais superiores demora mais para concluir.
    const deadline = Date.now() + CRAWLER_POLL_TIMEOUT_MS + (tribunaisSuperiores ? 10_000 : 0);
    let melhor: any = null;
    let todas: any[] = [];
    let brutas: any[] = [];
    while (Date.now() < deadline) {
      await sleep(CRAWLER_POLL_INTERVAL_MS);
      const url = new URL(JUDIT_RESPONSES_URL);
      url.searchParams.set("request_id", String(requestId));
      url.searchParams.set("page_size", "50");
      const rr = await fetch(url.toString(), { headers: { "api-key": apiKey } });
      if (!rr.ok) { await rr.text(); continue; }
      const data = await rr.json();
      brutas = (data?.page_data || data?.data || []).map((it: any) => it?.response_data).filter(Boolean);
      const candidatos: any[] = brutas.filter(temDadosUteis);
      if (candidatos.length) todas = [...candidatos];
      candidatos.sort((a, b) => (b?.steps?.length || 0) - (a?.steps?.length || 0));
      if (candidatos[0]) melhor = candidatos[0];
      if (data?.request_status === "completed" || data?.request_status === "cancelled") break;
    }
    return melhor
      ? {
          response_data: melhor,
          _origem: "crawler",
          // Só preenchidos para uso da verificação com tribunais superiores.
          _todas: todas,
          _relacionados: relacionadosSuperiores(brutas, cnj),
        }
      : null;
  } catch (e) {
    console.warn("[acomp-especial] crawler falhou:", (e as Error).message);
    return null;
  }
}

/** Notifica no sino um conjunto de usuários (dedup automático). */
async function notificarUsuarios(
  supabase: any,
  userIds: string[],
  payload: { titulo: string; mensagem: string; tipo: string; link: string; dados?: any },
) {
  const unicos = Array.from(new Set(userIds.filter(Boolean)));
  if (unicos.length === 0) return;
  // A tabela só aceita estes tipos; qualquer outro faria o aviso ser recusado e perdido.
  const tipo = ["info", "warning", "success", "djen"].includes(payload.tipo) ? payload.tipo : "warning";
  const { error } = await supabase.from("notificacoes").insert(
    unicos.map((usuario_id) => ({
      usuario_id,
      titulo: payload.titulo,
      mensagem: payload.mensagem,
      tipo,
      lida: false,
      link: payload.link,
      dados: { origem: "acompanhamento_especial", ...(payload.dados ?? {}) },
    })),
  );
  if (error) console.error("[acompanhamento-especial] falha ao gravar notificação:", error.message);
}

/** E-mails únicos configurados nas coordenações do processo (substituem o envio por pessoa). */
async function emailsUnicosDoProcesso(supabase: any, processoId: string): Promise<{ email: string; coordenacao_id: string }[]> {
  const coordIds = new Set<string>();
  const { data: proc } = await supabase.from("processos").select("coordenacao_id").eq("id", processoId).maybeSingle();
  if ((proc as any)?.coordenacao_id) coordIds.add((proc as any).coordenacao_id);
  const { data: extras } = await supabase.from("processos_coordenacoes_responsaveis").select("coordenacao_id").eq("processo_id", processoId);
  (extras ?? []).forEach((c: any) => c.coordenacao_id && coordIds.add(c.coordenacao_id));
  if (coordIds.size === 0) return [];
  const { data: cfgs } = await supabase.from("config_acompanhamento_especial").select("coordenacao_id, email_unico").in("coordenacao_id", Array.from(coordIds));
  const vistos = new Set<string>();
  const out: { email: string; coordenacao_id: string }[] = [];
  (cfgs ?? []).forEach((c: any) => {
    const e = String(c.email_unico ?? "").trim().toLowerCase();
    if (e && !vistos.has(e)) { vistos.add(e); out.push({ email: e, coordenacao_id: c.coordenacao_id }); }
  });
  return out;
}

/**
 * Destinatários do processo: responsáveis ativos + coordenador titular e
 * coordenadores/assistentes membros da(s) coordenação(ões) responsável(is).
 * Coordenadores desmarcados na configuração da coordenação ficam de fora.
 */
async function destinatariosDoProcesso(supabase: any, processoId: string) {
  const ids = new Set<string>();

  const { data: resps } = await supabase
    .from("processos_responsaveis")
    .select("usuario_id")
    .eq("processo_id", processoId)
    .eq("ativo", true);
  (resps ?? []).forEach((r: any) => r.usuario_id && ids.add(r.usuario_id));

  const coordIds = new Set<string>();
  const { data: proc } = await supabase
    .from("processos")
    .select("coordenacao_id")
    .eq("id", processoId)
    .maybeSingle();
  if ((proc as any)?.coordenacao_id) coordIds.add((proc as any).coordenacao_id);
  const { data: extras } = await supabase
    .from("processos_coordenacoes_responsaveis")
    .select("coordenacao_id")
    .eq("processo_id", processoId);
  (extras ?? []).forEach((c: any) => c.coordenacao_id && coordIds.add(c.coordenacao_id));

  if (coordIds.size > 0) {
    // Coordenações que escolheram destinatários próprios: só essas pessoas recebem.
    const { data: cfgs } = await supabase
      .from("config_acompanhamento_especial")
      .select("coordenacao_id, destinatarios_ids, coordenadores_excluidos_ids")
      .in("coordenacao_id", Array.from(coordIds));
    const escolhidos = (cfgs ?? []).filter((c: any) => Array.isArray(c.destinatarios_ids) && c.destinatarios_ids.length > 0);
    if (escolhidos.length > 0) {
      const escolhidosIds = new Set<string>();
      escolhidos.forEach((c: any) => {
        coordIds.delete(c.coordenacao_id);
        const ex = new Set<string>((c.coordenadores_excluidos_ids ?? []).filter(Boolean));
        c.destinatarios_ids.forEach((u: string) => {
          if (!ex.has(u)) escolhidosIds.add(u);
        });
      });
      // Coordenação com lista definida: substitui responsáveis/coordenadores padrão.
      if (coordIds.size === 0) return Array.from(escolhidosIds);
      escolhidosIds.forEach((u) => ids.add(u));
    }
  }
  if (coordIds.size > 0) {
    const lista = Array.from(coordIds);
    const { data: coords } = await supabase
      .from("coordenacoes")
      .select("id, coordenador_id")
      .in("id", lista);

    // Coordenadores desmarcados por cada coordenação: não recebem por ela.
    const { data: cfgsExcluidos } = await supabase
      .from("config_acompanhamento_especial")
      .select("coordenacao_id, coordenadores_excluidos_ids")
      .in("coordenacao_id", lista);
    const excluidosPorCoord = new Map<string, Set<string>>();
    (cfgsExcluidos ?? []).forEach((c: any) =>
      excluidosPorCoord.set(
        c.coordenacao_id,
        new Set<string>((c.coordenadores_excluidos_ids ?? []).filter(Boolean)),
      ),
    );
    const excluido = (coordId: string, uid: string) =>
      excluidosPorCoord.get(coordId)?.has(uid) === true;

    (coords ?? []).forEach((c: any) => {
      if (c.coordenador_id && !excluido(c.id, c.coordenador_id)) ids.add(c.coordenador_id);
    });

    const { data: membros } = await supabase
      .from("membros_coordenacao")
      .select("coordenacao_id, usuario_id")
      .in("coordenacao_id", lista);
    const membroIds = Array.from(
      new Set((membros ?? []).map((m: any) => m.usuario_id).filter(Boolean)),
    );
    const coordenadoresComCargo = new Set<string>();
    if (membroIds.length > 0) {
      const { data: roles } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .in("user_id", membroIds)
        .in("role", ["coordenador", "assistente_coordenador"]);
      (roles ?? []).forEach((r: any) => coordenadoresComCargo.add(r.user_id));
    }
    (membros ?? []).forEach((m: any) => {
      if (coordenadoresComCargo.has(m.usuario_id) && !excluido(m.coordenacao_id, m.usuario_id)) {
        ids.add(m.usuario_id);
      }
    });
  }

  return Array.from(ids);
}

/**
 * Job de Acompanhamento Especial — roda em horários fixos BRT (10h/14h/18h),
 * disparados por 3 cron jobs distintos que enviam `slot` no body:
 *  - slot 10 → processa freq >= 1
 *  - slot 14 → processa freq >= 3
 *  - slot 18 → processa freq >= 2
 * (freq máximo permitido = 3)
 *
 * Novidade = step ainda não registrado em `acompanhamento_especial_eventos`
 * (dedup pelo unique processo_id + step_id), independente da data — assim
 * andamentos retroativos também são avisados.
 * Para cada novo step encontrado grava em `acompanhamento_especial_eventos`,
 * cria notificação no sino e envia email + WhatsApp aos responsáveis ativos.
 */
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const headers = { ...corsHeaders, "Content-Type": "application/json" };

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const juditApiKey = Deno.env.get("JUDIT_API_KEY");
  // E-mail desativado nesta rotina (reclamações de spam de divergências Judit).

  if (!juditApiKey) {
    return new Response(JSON.stringify({ error: "JUDIT_API_KEY não configurada" }), {
      status: 500,
      headers,
    });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  });

  // slot BRT (10 | 14 | 18) + processo_id forçado (uso manual via UI / debug)
  let forcedProcessoId: string | null = null;
  let forcedProcessoIds: string[] | null = null;
  let slot: number | null = null;
  // true quando o agendamento principal informou o período (10/14/18); a repescagem não informa
  let slotExplicito = false;
  let invocadoPor: string | null = null;
  let disparo = "automatico";
  let background = false;
  // Saneamento da carteira: leitura pontual pedida por uma pessoa, em lotes pequenos.
  let saneamento = false;
  // Registro do saneamento (cabeçalho) em que cada processo consultado é gravado.
  let saneamentoId: string | null = null;
  let pedidosSaneamento: string[] = [];
  // Resumo de movimentações já gravadas, por pedido expresso de quem está logado (sem consulta à Judit).
  let resumirEventosIds: string[] | null = null;
  let gravarResumo = false;
  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    forcedProcessoId = body?.processo_id ?? null;
    forcedProcessoIds = Array.isArray(body?.processo_ids) && body.processo_ids.length > 0
      ? body.processo_ids.map((x: any) => String(x))
      : null;
    slot = typeof body?.slot === "number" ? body.slot : null;
    slotExplicito = slot !== null;
    // slot: "auto" (ou ausente) => deriva do horário BRT atual, permitindo que
    // um cron de repescagem rode a cada poucos minutos e vá avançando a fila.
    if (slot === null) {
      const horaBrt = new Date(Date.now() - 3 * 60 * 60 * 1000).getUTCHours();
      slot = horaBrt >= 18 ? 18 : horaBrt >= 14 ? 14 : 10;
    }
    invocadoPor = body?.invocado_por ?? null;
    if (body?.manual || body?.disparo === "manual" || invocadoPor) disparo = "manual";
    background = body?.background === true;
    saneamento = body?.saneamento === true;
    saneamentoId = typeof body?.saneamento_id === "string" && /^[0-9a-f-]{36}$/i.test(body.saneamento_id) ? body.saneamento_id : null;
    resumirEventosIds = Array.isArray(body?.resumir_eventos) && body.resumir_eventos.length > 0
      ? body.resumir_eventos.map((x: any) => String(x)).slice(0, MAX_EVENTOS_POR_CHAMADA)
      : null;
    gravarResumo = body?.gravar === true;
  } catch (_) {
    /* ignore */
  }

  if (resumirEventosIds) {
    const authz = req.headers.get("authorization") ?? "";
    const comoUsuario = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
      global: { headers: { Authorization: authz } },
      auth: { persistSession: false },
    });
    const { data: quem } = await comoUsuario.auth.getUser();
    if (!quem?.user) {
      return new Response(JSON.stringify({ error: "Entre no sistema para pedir o resumo." }), { status: 401, headers });
    }
    // Leitura com o acesso da própria pessoa: só entram movimentações que ela enxerga.
    const { data: evs } = await comoUsuario
      .from("acompanhamento_especial_eventos")
      .select("id, step_date, conteudo")
      .in("id", resumirEventosIds);
    const lista: EventoParaResumo[] = ((evs as any[]) ?? []).map((e) => ({
      id: e.id, data: e.step_date, conteudo: String(e.conteudo ?? ""),
    }));
    if (lista.length === 0) {
      return new Response(JSON.stringify({ error: "Nenhuma movimentação acessível foi informada." }), { status: 403, headers });
    }
    const r = await resumirEventos(lista, authz);
    if (gravarResumo) {
      const agoraIa = new Date().toISOString();
      for (const item of r.resumos) {
        await supabase
          .from("acompanhamento_especial_eventos")
          .update({
            ia_categoria: item.categoria, ia_resumo: item.resumo, ia_confianca: item.confianca,
            ia_origem: item.origem, ia_modelo: r.modelo, ia_processado_em: agoraIa, ia_erro: null, ia_pendente: false,
          } as any)
          .eq("id", item.id);
      }
    }
    return new Response(JSON.stringify({ ok: !r.erro, gravado: gravarResumo, modelo: r.modelo, erro: r.erro, resumos: r.resumos }), { headers });
  }

  // Saneamento só para quem está logado e só nos processos que essa pessoa enxerga.
  if (saneamento) {
    const authz = req.headers.get("authorization") ?? "";
    const comoUsuario = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
      global: { headers: { Authorization: authz } },
      auth: { persistSession: false },
    });
    const { data: quem } = await comoUsuario.auth.getUser();
    if (!quem?.user) {
      return new Response(JSON.stringify({ error: "Entre no sistema para fazer o saneamento." }), { status: 401, headers });
    }
    const pedidos = [...new Set([...(forcedProcessoIds ?? []), ...(forcedProcessoId ? [forcedProcessoId] : [])])].slice(0, 4);
    const { data: visiveis } = pedidos.length
      ? await comoUsuario.from("processos").select("id").in("id", pedidos)
      : { data: [] as any[] };
    const permitidos = ((visiveis as any[]) ?? []).map((v) => String(v.id));
    if (permitidos.length === 0) {
      return new Response(JSON.stringify({ error: "Nenhum processo acessível foi informado." }), { status: 403, headers });
    }
    if (saneamentoId) {
      // Só grava em saneamento que a pessoa enxerga e só nos processos que fazem parte dele.
      const { data: cab } = await comoUsuario.from("saneamentos_carteira").select("id").eq("id", saneamentoId).maybeSingle();
      if (!cab) {
        return new Response(JSON.stringify({ error: "Saneamento não encontrado para o seu acesso." }), { status: 403, headers });
      }
      const { data: itens } = await supabase
        .from("saneamentos_carteira_itens").select("processo_id, situacao")
        .eq("saneamento_id", saneamentoId).in("processo_id", pedidos);
      const doSaneamento = new Set(((itens as any[]) ?? []).map((i) => String(i.processo_id)));
      // Só entra o que ainda não foi consultado: processo já consultado neste saneamento nunca é pago de novo.
      const aConsultar = new Set(
        ((itens as any[]) ?? []).filter((i) => i.situacao === "nao_consultado").map((i) => String(i.processo_id)),
      );
      if (!permitidos.some((id) => doSaneamento.has(id))) {
        return new Response(JSON.stringify({ error: "Os processos informados não fazem parte deste saneamento." }), { status: 403, headers });
      }
      const dentro = permitidos.filter((id) => aConsultar.has(id));
      if (dentro.length === 0) {
        return new Response(JSON.stringify({ error: "Estes processos já foram consultados neste saneamento." }), { status: 409, headers });
      }
      // Só os processos que a pessoa enxerga são gravados; os demais ficam como estavam.
      pedidosSaneamento = dentro;
      permitidos.length = 0;
      permitidos.push(...dentro);
      await supabase.from("saneamentos_carteira")
        .update({ status: "em_andamento", finalizado_em: null, updated_at: new Date().toISOString() } as any)
        .eq("id", saneamentoId);
    }
    forcedProcessoId = null;
    forcedProcessoIds = permitidos;
    invocadoPor = quem.user.id;
    disparo = "manual";
    background = false;
  }
  // IA pessoal só quando uma pessoa aciona; rotinas automáticas usam sempre a do escritório.
  const authHeaderIa = disparo === "manual" ? req.headers.get("authorization") : null;
  const saida: { resultados: any[] } = { resultados: [] };

  // ── Libera execuções travadas (> 30 min em "executando") ──
  try {
    await supabase
      .from("execucoes_acompanhamento_especial")
      .update({
        status: "erro",
        finalizado_em: new Date().toISOString(),
        erro: "Execução interrompida (>5min em executando) — encerrada automaticamente",
      })
      .eq("status", "executando")
      .lt("iniciado_em", new Date(Date.now() - 5 * 60 * 1000).toISOString());
  } catch (e) {
    console.warn("[acomp-especial] falha ao liberar execuções travadas:", (e as Error).message);
  }

  // ── Uma rodada automática por vez ──
  // Os dois agendamentos (principal e continuação) já começaram no mesmo
  // segundo e consultaram os mesmos processos em dobro.
  try {
    const rodadaAutomatica = disparo !== "manual" && !forcedProcessoId && !forcedProcessoIds;
    if (rodadaAutomatica) {
      const { data: emAndamento } = await supabase
        .from("execucoes_acompanhamento_especial")
        .select("iniciado_em")
        .eq("status", "executando")
        .eq("disparo", "automatico");
      const ceder = deveCederRodada({
        automatico: true,
        outrasEmExecucao: ((emAndamento as any[]) ?? []).map((r) => r.iniciado_em),
        agora: new Date(),
      });
      if (ceder) {
        const agoraIso = new Date().toISOString();
        await supabase.from("execucoes_acompanhamento_especial").insert({
          slot,
          disparo,
          status: "concluido",
          iniciado_em: agoraIso,
          finalizado_em: agoraIso,
          duracao_ms: 0,
          total_processos: 0,
          total_novos_eventos: 0,
          total_erros: 0,
          detalhes: { pulada: "rodada-em-andamento" },
        });
        return new Response(JSON.stringify({ ok: true, slot, pulada: "rodada-em-andamento" }), { headers });
      }
    }
  } catch (e) {
    console.warn("[acomp-especial] trava de rodada simultânea:", (e as Error).message);
  }

  // ── Registra início da execução ──
  const iniciadoEm = new Date();
  const { data: execRow } = await supabase
    .from("execucoes_acompanhamento_especial")
    .insert({
      slot,
      disparo,
      status: "executando",
      iniciado_em: iniciadoEm.toISOString(),
      invocado_por: invocadoPor,
    })
    .select("id")
    .maybeSingle();
  const execId: string | null = execRow?.id ?? null;

  // Determina qual freq mínima roda neste slot
  const minFreqBySlot: Record<number, number> = { 10: 1, 14: 3, 18: 2 };
  const minFreqRequired = slot && minFreqBySlot[slot] ? minFreqBySlot[slot] : 1;

  // ── Trabalho pesado roda em BACKGROUND ───────────────────────────────────
  // Motivo: quem invoca (cron via pg_net, UI ou curl) fecha a conexão antes do
  // fim; quando isso acontece o runtime encerra a invocação no meio e a
  // execução ficava presa em "executando". Com waitUntil respondemos na hora e
  // o processamento continua até o fim.
  const job = (async () => {
  // ── Selecionar processos ──
  let query = supabase
    .from("processos")
    .select(
      "id, numero, coordenacao_id, polo_ativo, polo_passivo, reclamante, reclamados, acompanhamento_freq_diaria, acompanhamento_com_anexos, acompanhamento_tribunais_superiores, numeros_tribunais_superiores, acompanhamento_ultima_checagem_em, acompanhamento_ultimo_step_date, acompanhamento_ativado_em, acompanhamento_ultima_tentativa_em, acompanhamento_tentativas_dia, acompanhamento_ultima_falha, acompanhamento_ia"
    )
    .eq("acompanhamento_especial", true)
    // Fila por espera: quem está há mais tempo sem tentativa vai primeiro, para
    // nenhum processo ficar preso atrás de outro que falha ou se repete.
    .order("acompanhamento_ultima_tentativa_em", { ascending: true, nullsFirst: true })
    .order("acompanhamento_ultima_checagem_em", { ascending: true, nullsFirst: true })
    .order("id", { ascending: true });
  if (forcedProcessoId) query = query.eq("id", forcedProcessoId);
  if (forcedProcessoIds) query = query.in("id", forcedProcessoIds);

  const { data: processos, error: procErr } = await query;
  if (procErr) {
    if (execId) {
      await supabase
        .from("execucoes_acompanhamento_especial")
        .update({
          status: "erro",
          finalizado_em: new Date().toISOString(),
          duracao_ms: Date.now() - iniciadoEm.getTime(),
          erro: procErr.message,
        })
        .eq("id", execId);
    }
    return;
  }

  const resultados: any[] = [];
  // Configuração por coordenação: janela de dias que gera aviso e se
  // retroativos devem ou não notificar. Movimentações antigas (fora da
  // janela) são gravadas em silêncio para consulta na tela Monitoramento.
  const configPorCoordenacao = new Map<string, { dias: number; notificarRetro: boolean }>();
  try {
    const { data: configs } = await supabase
      .from("config_acompanhamento_especial")
      .select("coordenacao_id, dias_janela_aviso, notificar_retroativos");
    for (const c of ((configs as any[]) || [])) {
      configPorCoordenacao.set(c.coordenacao_id, {
        dias: Math.max(1, Number(c.dias_janela_aviso) || 7),
        notificarRetro: !!c.notificar_retroativos,
      });
    }
  } catch (e) {
    console.warn("[acomp-especial] config não carregada:", (e as Error).message);
  }
  const CONFIG_PADRAO = { dias: 7, notificarRetro: false };
  // Resumo com IA: a coordenação liga para todos os processos ou deixa a escolha em cada um.
  const modoIaPorCoordenacao = new Map<string, string>();
  try {
    const { data: modos } = await supabase.from("coordenacoes").select("id, acompanhamento_ia_modo");
    for (const c of ((modos as any[]) || [])) modoIaPorCoordenacao.set(c.id, c.acompanhamento_ia_modo);
  } catch (e) {
    console.warn("[acomp-especial] forma de uso da IA não carregada:", (e as Error).message);
  }
  // Data BRT (YYYY-MM-DD) para guard anti-duplicidade no mesmo slot/dia
  const nowBrt = new Date(Date.now() - 3 * 60 * 60 * 1000);
  const dataBrtStr = nowBrt.toISOString().slice(0, 10);

  // Processa 1 processo — usado pelo pool de concorrência abaixo.
  async function processarProcesso(p: any): Promise<any> {
    {
      const freq = Math.max(1, Math.min(3, p.acompanhamento_freq_diaria ?? 1));

      const automatico = disparo !== "manual" && !forcedProcessoId && !forcedProcessoIds;

      // Regra da fila (fila.ts): uma consulta por período, "sem dados" uma vez
      // por dia, falha passageira até 3 vezes com 1 hora de intervalo.
      const decisao = decidirConsulta({
        automatico,
        freq: p.acompanhamento_freq_diaria,
        slot,
        agora: new Date(),
        ultimaChecagem: p.acompanhamento_ultima_checagem_em,
        ultimaTentativa: p.acompanhamento_ultima_tentativa_em,
        tentativasDia: p.acompanhamento_tentativas_dia,
        ultimaFalha: p.acompanhamento_ultima_falha,
        ultimoStep: p.acompanhamento_ultimo_step_date,
        ativadoEm: p.acompanhamento_ativado_em,
      });
      if (!decisao.consultar) {
        return { processo_id: p.id, skipped: decisao.motivo };
      }

      const cnj = (p.numero || "").trim();
      if (!cnj) {
        return { processo_id: p.id, skipped: "sem-cnj" };
      }

      // Saneamento: duas pessoas pedindo o mesmo processo ao mesmo tempo não
      // geram duas consultas — quem chega depois aproveita a que está em curso.
      if (saneamento) {
        const limite = new Date(Date.now() - 90_000).toISOString();
        const { data: reserva } = await supabase
          .from("processos")
          .update({ acompanhamento_ultima_tentativa_em: new Date().toISOString() } as any)
          .eq("id", p.id)
          .or(`acompanhamento_ultima_tentativa_em.is.null,acompanhamento_ultima_tentativa_em.lt.${limite}`)
          .select("id");
        if (!reserva?.length) {
          return { processo_id: p.id, numero: cnj, skipped: "consulta-em-andamento" };
        }
      }

      // ── Chamar Judit ──
      // Busca nova no tribunal primeiro (cache_ttl 0): a cópia guardada da Judit
      // ficava semanas sem atualizar e nenhuma novidade era detectada.
      let payload: any = null;
      let erro: string | null = null;
      let statusHttp = 0;
      const inicioReq = Date.now();
      const comAnexosProc = !!p.acompanhamento_com_anexos;
      let origemDado = "crawler";
      // Tribunais superiores: opção por processo, desligada por padrão. Quando o
      // número no tribunal superior já é conhecido, ele é consultado direto e a
      // busca complementar (30% a mais) deixa de ser pedida.
      const querSuperiores = !!p.acompanhamento_tribunais_superiores;
      const numerosSuperiores: any[] = Array.isArray(p.numeros_tribunais_superiores)
        ? p.numeros_tribunais_superiores.filter((n: any) => n?.numero)
        : [];
      const pedirBuscaSuperior = querSuperiores && numerosSuperiores.length === 0;
      const viaCrawler = await juditCrawler(juditApiKey!, cnj, comAnexosProc, pedirBuscaSuperior);
      if (viaCrawler) {
        payload = viaCrawler;
        statusHttp = 200;
      } else {
        // Fallback: cópia guardada da Judit
        origemDado = "cache";
        const ctl = new AbortController();
        const to = setTimeout(() => ctl.abort(), 12_000);
        try {
          const r = await fetch(
            `https://lawsuits.production.judit.io/lawsuits/${encodeURIComponent(cnj)}${
              comAnexosProc ? "?with_attachments=true" : ""
            }`,
            { headers: { "api-key": juditApiKey!, "Content-Type": "application/json" }, signal: ctl.signal }
          );
          statusHttp = r.status;
          if (r.ok) payload = await r.json();
          else erro = await r.text();
        } catch (e: any) {
          erro = e?.name === "AbortError" ? "timeout" : e?.message ?? "erro";
        } finally {
          clearTimeout(to);
        }
        if (!payload || !temDadosUteis(payload.response_data || payload)) {
          payload = null;
          if (!erro) erro = "sem dados na Judit (busca nova e cópia vazias)";
        }
      }

      // Resumo compacto do payload: gravar o JSON completo (~73KB por processo,
      // duas vezes) estourava o limite de CPU da Edge Function.
      const rdResumo = payload?.response_data || payload || null;
      const resumoPayload = rdResumo
        ? {
            tribunal: rdResumo.tribunal_acronym || rdResumo.tribunal || rdResumo.court || null,
            instancia: rdResumo.instance || rdResumo.instancia || null,
            steps: Array.isArray(rdResumo.steps) ? rdResumo.steps.length : 0,
            ultimo_step: Array.isArray(rdResumo.steps)
              ? rdResumo.steps.reduce((m: string | null, s: any) => {
                  const d = s?.step_date || s?.date || null;
                  return d && (!m || d > m) ? d : m;
                }, null)
              : null,
            origem_dado: origemDado,
            consultado_em: new Date().toISOString(),
          }
        : null;

      await supabase.from("consultas_judit").insert({
        processo_id: p.id,
        requisitada_em: new Date().toISOString(),
        status_http: statusHttp,
        payload_resposta: resumoPayload,
        erro,
      });

      // Log unificado em judit_logs para aparecer na tela Consumo Judit.
      // Resolve o dono do processo em profiles quando existir (via dono do
      // registro em dados_benner). Fallback: user_email = "cron".
      try {
        let userEmail: string | null = "cron";
        try {
          const { data: dbRow } = await supabase
            .from("dados_benner")
            .select("user_id")
            .eq("processo", cnj)
            .limit(1)
            .maybeSingle();
          const donoId = (dbRow as any)?.user_id ?? null;
          if (donoId) {
            const { data: prof } = await supabase
              .from("profiles")
              .select("email")
              .eq("id", donoId)
              .maybeSingle();
            if ((prof as any)?.email) userEmail = (prof as any).email;
          }
        } catch (_) { /* resolve best-effort */ }

        const logStatus =
          erro ? "erro_api" : (payload ? "sucesso" : "erro_api");
        await supabase.from("judit_logs").insert({
          processo_numero: cnj,
          tribunal: null,
          request_payload: {
            numero_processo: cnj,
            with_attachments: comAnexosProc,
            slot,
            origem: "acompanhamento-especial",
            origem_dado: origemDado,
            tribunais_superiores: pedirBuscaSuperior && origemDado === "crawler",
          },
          raw_response: resumoPayload,
          status: logStatus,
          error_message: erro,
          created_by: null,
          origem: "acompanhamento-especial",
          tipo_cobranca: comAnexosProc ? "com_anexos" : "sem_anexos",
          user_email: userEmail,
          duracao_ms: Date.now() - inicioReq,
        } as any);
      } catch (logErr) {
        console.warn("[acomp-especial] falha ao gravar judit_logs:", (logErr as Error).message);
      }

      const agoraTentativa = new Date();
      const tentativasHoje = tentativasAposConsulta(
        p.acompanhamento_ultima_tentativa_em,
        p.acompanhamento_tentativas_dia,
        agoraTentativa,
      );

      if (erro || !payload) {
        // Registra a tentativa para o processo sair do começo da fila: "sem dados"
        // só volta no próximo dia; falha passageira (ex.: franquia esgotada e
        // liberada depois) volta após 1 hora, no máximo 3 vezes no dia.
        const falha = classificarFalha(erro);
        const { error: tentErr } = await supabase
          .from("processos")
          .update({
            acompanhamento_ultima_tentativa_em: agoraTentativa.toISOString(),
            acompanhamento_tentativas_dia: tentativasHoje,
            acompanhamento_ultima_falha: falha,
          })
          .eq("id", p.id);
        if (tentErr) console.error("[acomp-especial] falha ao registrar tentativa:", tentErr.message);
        return { processo_id: p.id, numero: cnj, erro: erro ?? "sem resposta", falha };
      }

      const rd = payload.response_data || payload;
      let steps: any[] = rd.steps || payload.steps || [];
      const tribunal = rd.tribunal_acronym || rd.tribunal || rd.court || null;
      const instancia = rd.instance || rd.instancia || null;

      // ── Tribunais superiores ──────────────────────────────────────────────
      // Junta os andamentos das outras instâncias devolvidas e, quando a Judit
      // só informou o número no tribunal superior, consulta esse número (outra
      // cobrança, autorizada pelo escritório) e guarda-o no processo.
      if (querSuperiores) {
        try {
          const marcar = (lista: any[], t: any, i: any) =>
            (lista || []).map((s: any) => ({ ...s, _tribunal: t ?? null, _instancia: i ?? null }));
          const extras: any[] = [];
          for (const outra of (payload._todas || []) as any[]) {
            if (outra === rd) continue;
            extras.push(...marcar(outra.steps, outra.tribunal_acronym, outra.instance));
          }
          const conhecidos = new Map<string, any>(
            numerosSuperiores.map((n: any) => [String(n.numero).replace(/\D/g, ""), { ...n }]),
          );
          for (const rel of (payload._relacionados || []) as any[]) {
            const dig = String(rel.numero).replace(/\D/g, "");
            if (conhecidos.has(dig) || conhecidos.size >= MAX_NUMEROS_SUPERIORES) continue;
            conhecidos.set(dig, {
              numero: rel.numero,
              tribunal: rel.tribunal,
              instancia: rel.instancia,
              descoberto_em: new Date().toISOString(),
            });
          }
          const lista = Array.from(conhecidos.values());
          for (const n of lista) {
            if (!numeroConsultavel(n.numero)) continue;
            const inicioRel = Date.now();
            const resp = await juditCrawler(juditApiKey!, n.numero, false, false);
            const rdRel = resp?.response_data || null;
            if (rdRel) {
              n.tribunal = rdRel.tribunal_acronym || n.tribunal || null;
              n.instancia = rdRel.instance || n.instancia || null;
              extras.push(...marcar(rdRel.steps, n.tribunal, n.instancia));
            }
            await supabase.from("judit_logs").insert({
              processo_numero: n.numero,
              tribunal: n.tribunal || null,
              request_payload: {
                numero_processo: n.numero,
                with_attachments: false,
                slot,
                origem: "acompanhamento-especial",
                origem_dado: "crawler",
                relacionado_de: cnj,
                processo_relacionado_superior: true,
              },
              raw_response: rdRel
                ? { tribunal: n.tribunal, instancia: n.instancia, steps: (rdRel.steps || []).length, relacionado_de: cnj }
                : null,
              status: rdRel ? "sucesso" : "erro_api",
              error_message: rdRel ? null : "sem dados na Judit para o número do tribunal superior",
              created_by: null,
              origem: "acompanhamento-especial",
              tipo_cobranca: "sem_anexos",
              user_email: "cron",
              duracao_ms: Date.now() - inicioRel,
            } as any);
          }
          if (lista.length !== numerosSuperiores.length || JSON.stringify(lista) !== JSON.stringify(numerosSuperiores)) {
            await supabase.from("processos").update({ numeros_tribunais_superiores: lista } as any).eq("id", p.id);
          }
          // Com a opção ligada, todo andamento leva o seu tribunal nos avisos.
          steps = [...marcar(steps, tribunal, instancia), ...extras];
        } catch (e) {
          console.warn("[acomp-especial] tribunais superiores falhou:", (e as Error).message);
        }
      }

      // Grava tudo como se o botão Judit tivesse sido clicado (sem sobrescrever
      // o que o advogado digitou) e detecta divergências para aviso no painel.
      let sync: any = null;
      try {
        sync = await sincronizarProcessoComJudit(supabase, p.id, cnj, payload, execId);
      } catch (e) {
        console.warn("[acomp-especial] sync judit falhou:", (e as Error).message);
      }

      const ultimoConhecido = p.acompanhamento_ultimo_step_date
        ? new Date(p.acompanhamento_ultimo_step_date).getTime()
        : 0;

      // ── Baseline e janela de aviso ──────────────────────────────────────
      // 1) Baseline: se o processo ainda NÃO possui eventos gravados, a
      //    primeira carga registra todo o histórico da Judit em silêncio.
      // 2) Janela: só avisa movimentações com data dentro dos últimos N dias
      //    (configurável por coordenação) e nunca anteriores à ativação do
      //    Acompanhamento Especial. Fora disso o evento é gravado como
      //    retroativo, já lido, sem e-mail/WhatsApp/notificação.
      const { count: eventosExistentes } = await supabase
        .from("acompanhamento_especial_eventos")
        .select("id", { count: "exact", head: true })
        .eq("processo_id", p.id);
      const primeiraCarga = !eventosExistentes;

      const cfg = configPorCoordenacao.get(p.coordenacao_id) || CONFIG_PADRAO;
      const limiteJanela = Date.now() - cfg.dias * 24 * 60 * 60 * 1000;
      const ativadoEm = p.acompanhamento_ativado_em
        ? new Date(p.acompanhamento_ativado_em).getTime()
        : 0;
      const limiteAviso = Math.max(limiteJanela, ativadoEm);

      let maiorStepDate = ultimoConhecido;
      let novos = 0;
      const novosResumo: { id?: string; data: string; conteudo: string; retroativo: boolean }[] = [];
      const idsParaEmail: string[] = [];
      const usaIa = iaValeNoProcesso(modoIaPorCoordenacao.get(p.coordenacao_id), p.acompanhamento_ia);
      const eventosIa: EventoParaResumo[] = [];
      const resumoPorId = new Map<string, { categoria: string | null; resumo: string | null }>();
      const categorias: Record<string, number> = {};
      let iaErro: string | null = null;

      for (const step of steps) {
        const dataStr = step.step_date || step.date || step.movement_date;
        if (!dataStr) continue;
        const dt = new Date(dataStr).getTime();
        if (!Number.isFinite(dt)) continue;
        if (dt > maiorStepDate) maiorStepDate = dt;

        // Novidade é definida pela IDENTIDADE do step (step_id), não pela data:
        // tribunais publicam andamentos retroativos que ficariam invisíveis.
        const stepId =
          step.step_id || step.id || `${dataStr}-${(step.content || step.title || "").slice(0, 40)}`;
        const conteudo =
          step.content || step.title || step.description || JSON.stringify(step).slice(0, 500);
        const anexosCount = Array.isArray(step.attachments)
          ? step.attachments.length
          : Array.isArray(step.documents)
          ? step.documents.length
          : 0;

        const retroativo = dt < limiteAviso;
        const silencioso = primeiraCarga || (retroativo && !cfg.notificarRetro);

        const { data: evento, error: evErr } = await supabase
          .from("acompanhamento_especial_eventos")
          .insert({
            processo_id: p.id,
            step_id: String(stepId),
            step_date: new Date(dataStr).toISOString(),
            conteudo: typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo),
            instancia: step._instancia ?? instancia,
            tribunal: step._tribunal ?? tribunal,
            anexos_count: anexosCount,
            retroativo,
            lido_em: silencioso ? new Date().toISOString() : null,
            // Já nasce pendente: se a rodada for interrompida durante a IA, a próxima refaz o resumo.
            ...(deveResumirEvento(usaIa, silencioso, retroativo) ? { ia_pendente: true } : {}),
          })
          .select("id")
          .maybeSingle();

        if (evErr) {
          // possivelmente unique violation — ignora
          continue;
        }

        // Baseline (primeira carga) ou movimentação antiga: grava sem avisar
        if (silencioso) continue;

        novos++;
        const conteudoStr = typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo);
        if (evento?.id && deveResumirEvento(usaIa, silencioso, retroativo)) eventosIa.push({ id: evento.id, data: new Date(dataStr).toISOString(), conteudo: conteudoStr });
        novosResumo.push({
          id: evento?.id,
          data: dataStr,
          conteudo: `${step._tribunal ? `[${step._tribunal}] ` : ""}${conteudoStr.slice(0, 500)}`,
          retroativo,
        });
        if (evento?.id) idsParaEmail.push(evento.id);

        // Notificar responsáveis do processo + coordenadores da coordenação
        await notificarUsuarios(supabase, await destinatariosDoProcesso(supabase, p.id), {
          titulo: `Novidade${retroativo ? " (retroativa)" : ""} em ${cnj}${step._tribunal ? ` (${step._tribunal})` : ""}`,
          mensagem: conteudoStr.slice(0, 280),
          tipo: "info",
          link: `/processos/${p.id}`,
          dados: {
            processo_id: p.id,
            evento_id: evento?.id ?? null,
            step_date: dataStr,
            retroativo,
          },
        });

        await supabase
          .from("acompanhamento_especial_eventos")
          .update({ notificou_em: new Date().toISOString() })
          .eq("id", evento!.id);
      }

      // Recupera movimentações já avisadas no sino cujo e-mail não saiu
      // (ex.: rodada anterior interrompida antes do envio).
      const { data: pendentesEmail } = await supabase
        .from("acompanhamento_especial_eventos")
        .select("id, step_date, conteudo, retroativo, tribunal, ia_categoria, ia_resumo")
        .eq("processo_id", p.id)
        .not("notificou_em", "is", null)
        .is("email_enviado_em", null)
        .order("step_date", { ascending: true })
        .limit(50);
      for (const pe of (pendentesEmail ?? []) as any[]) {
        if (idsParaEmail.includes(pe.id)) continue;
        idsParaEmail.push(pe.id);
        novos++;
        if (pe.ia_resumo) resumoPorId.set(pe.id, { categoria: pe.ia_categoria, resumo: pe.ia_resumo });
        novosResumo.push({
          id: pe.id,
          data: pe.step_date,
          conteudo: `${querSuperiores && pe.tribunal ? `[${pe.tribunal}] ` : ""}${String(pe.conteudo ?? "").slice(0, 500)}`,
          retroativo: !!pe.retroativo,
        });
      }

      // ── Resumo com IA (só onde a coordenação ou o processo ligou) ──
      // Falha da IA não desfaz nada: o evento já está gravado, o aviso sai com
      // o texto original e o resumo fica pendente para a próxima verificação.
      if (usaIa) {
        try {
          const { data: pendentesIa } = await supabase
            .from("acompanhamento_especial_eventos")
            .select("id, step_date, conteudo")
            .eq("processo_id", p.id)
            .eq("ia_pendente", true)
            .order("step_date", { ascending: false })
            .limit(MAX_EVENTOS_POR_CHAMADA);
          for (const pi of (pendentesIa ?? []) as any[]) {
            if (!eventosIa.some((e) => e.id === pi.id)) {
              eventosIa.push({ id: pi.id, data: pi.step_date, conteudo: String(pi.conteudo ?? "") });
            }
          }
          const lote = eventosIa.slice(0, MAX_EVENTOS_POR_CHAMADA);
          if (lote.length > 0) {
            const r = await resumirEventos(lote, authHeaderIa);
            const agoraIa = new Date().toISOString();
            const feitos = new Set<string>();
            for (const item of r.resumos) {
              feitos.add(item.id);
              resumoPorId.set(item.id, { categoria: item.categoria, resumo: item.resumo });
              categorias[item.categoria] = (categorias[item.categoria] ?? 0) + 1;
              await supabase
                .from("acompanhamento_especial_eventos")
                .update({
                  ia_categoria: item.categoria,
                  ia_resumo: item.resumo,
                  ia_confianca: item.confianca,
                  ia_origem: item.origem,
                  ia_modelo: r.modelo,
                  ia_processado_em: agoraIa,
                  ia_erro: null,
                  ia_pendente: false,
                } as any)
                .eq("id", item.id);
            }
            const faltantes = eventosIa.map((e) => e.id).filter((id) => !feitos.has(id));
            if (faltantes.length > 0) {
              iaErro = r.erro ?? "Resumo não devolvido pela IA.";
              await supabase
                .from("acompanhamento_especial_eventos")
                .update({ ia_pendente: true, ia_erro: iaErro.slice(0, 500), ia_processado_em: agoraIa } as any)
                .in("id", faltantes);
            }
          }
        } catch (e) {
          iaErro = (e as Error)?.message ?? String(e);
          console.error("[acomp-especial] resumo com IA falhou:", iaErro);
        }
      }
      // Categoria e resumo entram no mesmo aviso, antes do texto original.
      for (const n of novosResumo) {
        const ri = n.id ? resumoPorId.get(n.id) : undefined;
        const prefixo = prefixoAviso(ri?.categoria, ri?.resumo);
        if (prefixo) n.conteudo = `${prefixo} — Texto original: ${n.conteudo}`;
      }

      // Envio consolidado (1 email + 1 WhatsApp por processo, listando todos os novos)
      if (novos > 0 && novosResumo.length > 0) {
        try {
          const userIds = await destinatariosDoProcesso(supabase, p.id);
          const emailsUnicos = await emailsUnicosDoProcesso(supabase, p.id);
          if (userIds.length > 0 || emailsUnicos.length > 0) {
            const { data: profs } = await supabase
              .from("profiles")
              .select("id, nome, email, telefone")
              .in("id", userIds.length > 0 ? userIds : ["00000000-0000-0000-0000-000000000000"]);

            const linhasTxt = novosResumo
              .map(
                (n) =>
                  `• ${new Date(n.data).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}${n.retroativo ? " (retroativo)" : ""} — ${n.conteudo}`
              )
              .join("\n");
            const linhasHtml = novosResumo
              .map(
                (n) =>
                  `<li><strong>${new Date(n.data).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</strong>${n.retroativo ? ' <em style="color:#b45309">(retroativo)</em>' : ""} — ${n.conteudo.replace(/</g, "&lt;")}</li>`
              )
              .join("");

            // E-mail consolidado — SOMENTE para novas movimentações
            // (divergências de campos nunca geram e-mail).
            const partesEmail = resolverPartesEmail(p, extrairPartesDoJuditRaw({ response_data: rd }));
            const assunto = `Juris Control - ${cnj}${partesEmail.resumo ? ` - ${partesEmail.resumo}` : ""} - ${novos} nova(s) movimentação(ões) encontrada(s)`;
            const partesHtml = [
              partesEmail.ativo ? `<p><strong>Polo ativo:</strong> ${escaparHtml(partesEmail.ativo)}</p>` : "",
              partesEmail.passivo ? `<p><strong>Polo passivo:</strong> ${escaparHtml(partesEmail.passivo)}</p>` : "",
            ].join("");
            const linkProcesso = `https://juriscontrol.adv.br/processos/${p.id}`;
            const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111">
              <p><strong>Acompanhamento Especial</strong></p>
              <p>Processo <strong>${cnj}</strong> — ${novos} nova(s) movimentação(ões) encontrada(s):</p>
              ${partesHtml}
              <ul>${linhasHtml}</ul>
              <p><a href="${linkProcesso}" style="color:#2563EB">Abrir o processo no JurisControl</a></p>
            </div>`;

            let emailOk = false;
            for (const eu of emailsUnicos) {
              const r = await enviarEmailResend(eu.email, assunto, html);
              if (r.ok) emailOk = true;
              await supabase.from("historico_alertas_enviados").insert({
                tipo_alerta: "acompanhamento_especial",
                canal: "email",
                destinatario: eu.email,
                coordenacao_id: eu.coordenacao_id,
                conteudo: `${assunto}\n\n${linhasTxt}`,
                status: r.ok ? "enviado" : "erro",
                erro: r.erro,
              });
            }
            for (const prof of (emailsUnicos.length > 0 ? [] : (profs ?? [])) as any[]) {
              if (!prof?.email) continue;
              const r = await enviarEmailResend(prof.email, assunto, html);
              if (r.ok) emailOk = true;
              const coordenacaoId = await coordenacaoDoUsuario(supabase, prof.id);
              await supabase.from("historico_alertas_enviados").insert({
                tipo_alerta: "acompanhamento_especial",
                canal: "email",
                destinatario: prof.email,
                coordenacao_id: coordenacaoId,
                conteudo: `${assunto}\n\n${linhasTxt}`,
                status: r.ok ? "enviado" : "erro",
                erro: r.erro,
              });
            }

            if (emailOk && idsParaEmail.length > 0) {
              await supabase
                .from("acompanhamento_especial_eventos")
                .update({ email_enviado_em: new Date().toISOString() })
                .in("id", idsParaEmail);
            }

            // WhatsApp via Z-API
            const telefones = (profs ?? []).map((p: any) => p.telefone).filter(Boolean);
            if (telefones.length > 0) {
              await supabase.functions
                .invoke("enviar-whatsapp-zapi", {
                  body: {
                    telefones,
                    mensagem: [
                      `📌 *Acompanhamento Especial*`,
                      `Processo: *${cnj}*`,
                      (tribunal || (p as any).tribunal) ? `Tribunal: ${tribunal || (p as any).tribunal}` : "",
                      partesEmail.ativo ? `Polo ativo: ${partesEmail.ativo}` : "",
                      partesEmail.passivo ? `Polo passivo: ${partesEmail.passivo}` : "",
                      `${novos} nova(s) movimentação(ões):`,
                    ].filter(Boolean).join("\n") + `\n\n${linhasTxt}`,
                    tipo: "evento",
                  },
                })
                .catch((e) => console.error("[acomp-especial] erro whatsapp:", e));
            }
          }
        } catch (notifyErr) {
          console.error("[acomp-especial] erro notificação email/whatsapp:", notifyErr);
        }
      }

      await supabase
        .from("processos")
        .update({
          acompanhamento_ultima_checagem_em: new Date().toISOString(),
          acompanhamento_ultima_tentativa_em: new Date().toISOString(),
          acompanhamento_tentativas_dia: tentativasHoje,
          acompanhamento_ultima_falha: null,
          acompanhamento_ultimo_step_date:
            maiorStepDate > 0 ? new Date(maiorStepDate).toISOString() : null,
        })
        .eq("id", p.id);

      return {
        processo_id: p.id, numero: cnj, novos, total_steps: steps.length, sync,
        ...(usaIa ? { ia: { categorias, erro: iaErro } } : {}),
      };
    }
  }

  // ── Pool de concorrência + orçamento de tempo ────────────────────────────
  // Edge Functions têm limite de tempo de execução: 28 processos em série
  // (até 20s de cache + 25s de crawler cada) estouravam o limite e a execução
  // ficava presa em "executando". Agora rodam em paralelo (5 por vez) e, se o
  // orçamento acabar, o restante é retomado numa nova invocação encadeada.
  const CONCORRENCIA = 4;
  // Orçamento curto: o runtime encerra a invocação por volta de 90s, então cada
  // invocação processa um lote e encadeia o restante numa nova invocação.
  const BUDGET_MS = 20_000;
  // Limite de processos EFETIVAMENTE consultados por invocação: o runtime das
  // Edge Functions corta por "CPU Time exceeded" ao parsear muitos payloads
  // grandes da Judit. O restante é encadeado em novas invocações.
  const MAX_CONSULTAS_POR_INVOCACAO = 4;
  // Sem auto-invocação: o cron de repescagem (a cada 3 min, 10h–19h BRT)
  // retoma os processos restantes, o que é muito mais confiável do que
  // encadear invocações que o runtime pode encerrar no meio.
  let consultados = 0;
  const fila = [...(processos ?? [])];
  const adiados: string[] = [];

  async function worker() {
    while (fila.length > 0) {
      const p = fila.shift();
      if (!p) break;
      if (
        consultados >= MAX_CONSULTAS_POR_INVOCACAO ||
        Date.now() - iniciadoEm.getTime() > BUDGET_MS
      ) {
        adiados.push(p.id);
        resultados.push({ processo_id: p.id, skipped: "adiado-tempo" });
        continue;
      }
      try {
        const r = await processarProcesso(p);
        if (r) {
          resultados.push(r);
          if (!r.skipped) consultados++;
        }
      } catch (e: any) {
        resultados.push({ processo_id: p.id, erro: e?.message ?? String(e) });
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(CONCORRENCIA, Math.max(1, fila.length)) }, () => worker())
  );

  if (adiados.length > 0) {
    console.log(
      `[acomp-especial] ${adiados.length} processo(s) adiados — serão retomados pelo cron de repescagem`
    );
  }

  // ── Divergências (Judit × formulário): SEM aviso ──────────────────────────
  // Continuam registradas em `acompanhamento_especial_divergencias` para
  // consulta na tela do processo / Painel de Controle, mas não geram
  // notificação no sino nem e-mail. Aviso ocorre apenas para NOVAS
  // movimentações encontradas pela Judit.

  // ── Aviso de execução com falhas (silêncio ≠ "nada aconteceu") ────────────
  try {
    const comErro = resultados.filter((r: any) => r?.erro);
    if (comErro.length > 0) {
      const { data: admins } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");
      const adminIds = (admins ?? []).map((a: any) => a.user_id).filter(Boolean);
      const envolvidos = new Set<string>(adminIds);
      for (const r of comErro) {
        (await destinatariosDoProcesso(supabase, r.processo_id)).forEach((id) => envolvidos.add(id));
      }
      await notificarUsuarios(supabase, Array.from(envolvidos), {
        titulo: "Acompanhamento Especial: processos sem retorno da Judit",
        mensagem: `${comErro.length} processo(s) não retornaram dados nesta execução (slot ${slot ?? "manual"}).`,
        tipo: "warning",
        link: "/painel-controle",
        dados: { execucao_id: execId, processos_com_erro: comErro.length },
      });
    }
  } catch (e) {
    console.error("[acomp-especial] aviso de falhas:", (e as Error).message);
  }

  // ── Aviso diário de atrasados (só na rodada principal das 18h) ────────────
  // Processo marcado sem verificação com resposta há mais de 4 dias úteis
  // (processo parado é consultado a cada 2 dias úteis; 2 seria alarme falso).
  try {
    if (slotExplicito && slot === 18 && disparo !== "manual" && !forcedProcessoId && !forcedProcessoIds) {
      const limite = limiteDiasUteis(new Date(), 4);
      const verificadosAgora = new Set(
        resultados.filter((r: any) => r && !r.erro && !r.skipped).map((r: any) => r.processo_id),
      );
      const atrasados = ((processos as any[]) ?? []).filter(
        (p) => !verificadosAgora.has(p.id) && estaAtrasado(p, limite),
      );
      if (atrasados.length > 0) {
        const { data: admins } = await supabase.from("user_roles").select("user_id").eq("role", "admin");
        const adminIds = (admins ?? []).map((a: any) => a.user_id).filter(Boolean);
        const amostra = atrasados.slice(0, 15).map((p) => p.numero).filter(Boolean).join(", ");
        const resto = atrasados.length > 15 ? ` e mais ${atrasados.length - 15}` : "";
        await notificarUsuarios(supabase, adminIds, {
          titulo: "Acompanhamento Especial: processos sem verificação",
          mensagem: `${atrasados.length} processo(s) marcados estão há mais de 4 dias úteis sem verificação: ${amostra}${resto}.`,
          tipo: "warning",
          link: "/painel-controle",
          dados: {
            execucao_id: execId,
            atrasados: atrasados.length,
            processos_ids: atrasados.slice(0, 100).map((p) => p.id),
          },
        });
      }
    }
  } catch (e) {
    console.error("[acomp-especial] aviso de atrasados:", (e as Error).message);
  }

  // ── Saneamento: grava o resultado de cada processo no registro do saneamento ──
  if (saneamento && saneamentoId) {
    try {
      const porId = new Map<string, any>(resultados.map((r: any) => [String(r?.processo_id), r]));
      const agoraItem = new Date().toISOString();
      for (const pid of pedidosSaneamento) {
        const item = itemDoResultado(porId.get(pid));
        // Quem não foi consultado continua pendente (sem data); só resultado de consulta fecha o item.
        const naoFechou = item.situacao === "nao_consultado";
        let gravacao = supabase
          .from("saneamentos_carteira_itens")
          .update({ ...item, execucao_id: execId, ...(naoFechou ? {} : { consultado_em: agoraItem }) } as any)
          .eq("saneamento_id", saneamentoId).eq("processo_id", pid);
        // "Já em consulta"/"não consultado" nunca apagam um resultado gravado por outra pessoa no mesmo instante.
        if (naoFechou || item.situacao === "ja_em_consulta") gravacao = gravacao.eq("situacao", "nao_consultado");
        const { error: itemErr } = await gravacao;
        if (itemErr) console.error("[acomp-especial] saneamento item:", itemErr.message);
      }
      const { error: recErr } = await supabase.rpc("recalcular_saneamento_carteira", { _id: saneamentoId });
      if (recErr) console.error("[acomp-especial] saneamento totais:", recErr.message);
    } catch (e) {
      console.error("[acomp-especial] gravação do saneamento:", (e as Error).message);
    }
  }

  // ── Finaliza log de execução ──
  if (execId) {
    const totalNovos = resultados.reduce(
      (acc: number, r: any) => acc + (typeof r?.novos === "number" ? r.novos : 0),
      0
    );
    const totalErros = resultados.filter((r: any) => r?.erro).length;
    const finalizadoEm = new Date();
    const categoriasRodada: Record<string, number> = {};
    for (const r of resultados as any[]) {
      for (const [k, v] of Object.entries(r?.ia?.categorias ?? {})) {
        categoriasRodada[k] = (categoriasRodada[k] ?? 0) + Number(v || 0);
      }
    }
    saida.resultados = resultados.map((r: any) => ({
      processo_id: r?.processo_id, numero: r?.numero ?? null, novos: r?.novos ?? null,
      skipped: r?.skipped ?? null, erro: r?.erro ?? null, falha: r?.falha ?? null, ia: r?.ia ?? null,
      // O que a Judit devolveu de fato: quantos andamentos o processo tem e o que
      // a sincronização fez no cadastro. Sem isso a tela só mostra zeros.
      total_steps: r?.total_steps ?? null, sync: r?.sync ?? null,
    }));
    await supabase
      .from("execucoes_acompanhamento_especial")
      .update({
        status: "concluido",
        finalizado_em: finalizadoEm.toISOString(),
        duracao_ms: finalizadoEm.getTime() - iniciadoEm.getTime(),
        total_processos: resultados.length,
        total_novos_eventos: totalNovos,
        total_erros: totalErros,
        detalhes: {
          resultados,
          pulados_parados: resultados.filter((r: any) => r?.skipped === "parado-espacado").length,
          ...(saneamento ? { tipo: "saneamento" } : {}),
          ...(Object.keys(categoriasRodada).length ? { categorias_ia: categoriasRodada } : {}),
        },
      })
      .eq("id", execId);
  }
  })();

  const resposta = () =>
    new Response(JSON.stringify({
      ok: true, slot, execucao_id: execId, background: true,
      ...(saneamento ? { resultados: saida.resultados } : {}),
    }), {
      headers,
    });

  // Execução em background só quando pedida explicitamente: no runtime das Edge
  // Functions o trabalho em background é encerrado cedo, então por padrão
  // processamos de forma síncrona (lotes curtos, ~30s) e o chamador (cron com
  // timeout de 60s) aguarda o fim.
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (background && rt?.waitUntil) {
    rt.waitUntil(
      job.catch(async (e: any) => {
        console.error("[acomp-especial] job falhou:", e?.message ?? e);
        if (execId) {
          await supabase
            .from("execucoes_acompanhamento_especial")
            .update({
              status: "erro",
              finalizado_em: new Date().toISOString(),
              duracao_ms: Date.now() - iniciadoEm.getTime(),
              erro: String(e?.message ?? e),
            })
            .eq("id", execId);
        }
      })
    );
    return resposta();
  }

  await job;
  return resposta();
});