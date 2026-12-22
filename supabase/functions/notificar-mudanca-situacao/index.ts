import { processarLembretesPersonalizados } from "../_shared/lembrete-personalizado.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { carregarConfigsUsuarios, resolverConfig } from "../_shared/config-notificacoes.ts";
import { botaoPainelAlertasHtml, linhaPainelAlertasTexto } from "../_shared/app-links.ts";
import { rotuloTipo } from "../_shared/rotulo-tipo-item.ts";
import { canalPermitido, eventoPermitido, recebeComoAutor } from "./regras.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const EMAIL_FROM = Deno.env.get("EMAIL_FROM") ?? "JurisControl <alertas@juriscontrol.adv.br>";

function labelEntidade(e: string): string {
  return { tarefa: "Tarefa", evento: "Evento", audiencia: "Audiência", parcela: "Parcela" }[e] ?? e;
}

// Rótulos amigáveis para TODAS as situações (inclui as novas)
const LABEL_SITUACAO: Record<string, string> = {
  criado: "Criado",
  a_confirmar: "A confirmar",
  pendente: "Pendente",
  em_execucao: "Em execução",
  revisao: "Revisão",
  verificado: "Verificado",
  cumprido: "Concluído com sucesso",
  concluido: "Concluído com sucesso",
  concluido_sem_sucesso: "Concluído sem sucesso",
  cancelado: "Cancelado",
  confirmado: "Confirmado",
  reagendado: "Reagendado",
  tratado: "Tratado",
  ignorado: "Ignorado",
  atrasado: "Atrasado",
};
function labelSituacao(s?: string | null): string {
  if (!s) return "-";
  return LABEL_SITUACAO[s] ?? String(s).replace(/_/g, " ");
}

function fmtBRT(iso?: string | null): string {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  } catch { return String(iso); }
}
function fmtData(iso?: string | null): string {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  } catch { return String(iso); }
}
import { montarAssunto } from "./assunto.ts";

function esc(s: any): string {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function buscarDetalhesEntidade(supabase: any, entidade: string, id: string): Promise<Record<string, string>> {
  const det: Record<string, string> = {};
  const numeroProcesso = async (processoId?: string | null): Promise<string | null> => {
    if (!processoId) return null;
    const { data } = await supabase.from("processos").select("numero").eq("id", processoId).maybeSingle();
    return data?.numero ?? null;
  };
  const resumo = (txt?: string | null): string | null => {
    const t = String(txt ?? "").trim();
    if (!t) return null;
    return t.length > 400 ? `${t.slice(0, 400)}…` : t;
  };
  // Evita repetir a mesma informação em "Título" e "Tipo"
  const norm = (v?: string | null) =>
    String(v ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const mesmoTexto = (a?: string | null, b?: string | null) => !!norm(a) && norm(a) === norm(b);
  // Reclamante / Reclamada(s) do processo — usado em TODOS os tipos de item
  const partesProcesso = async (
    processoId?: string | null,
    numero?: string | null,
  ): Promise<{ reclamante?: string; reclamada?: string }> => {
    try {
      let proc: any = null;
      if (processoId) {
        const { data } = await supabase.from("processos")
          .select("id, reclamante, reclamados, polo_ativo, polo_passivo")
          .eq("id", processoId).maybeSingle();
        proc = data;
      } else if (numero) {
        const { data } = await supabase.from("processos")
          .select("id, reclamante, reclamados, polo_ativo, polo_passivo")
          .eq("numero", numero).limit(1).maybeSingle();
        proc = data;
      }
      if (!proc) return {};
      let reclamante = String(proc.reclamante ?? proc.polo_ativo ?? "").trim();
      let reclamada = String(proc.reclamados ?? proc.polo_passivo ?? "").trim();
      if (!reclamante || !reclamada) {
        const { data: partes } = await supabase.from("processos_partes")
          .select("nome, polo").eq("processo_id", proc.id);
        const nomes = (polo: string) => (partes ?? [])
          .filter((p: any) => String(p.polo ?? "").toLowerCase().includes(polo) && p.nome)
          .map((p: any) => p.nome).join(", ");
        if (!reclamante) reclamante = nomes("ativo");
        if (!reclamada) reclamada = nomes("passivo");
      }
      return {
        ...(reclamante ? { reclamante } : {}),
        ...(reclamada ? { reclamada } : {}),
      };
    } catch { return {}; }
  };
  const aplicarPartes = (p: { reclamante?: string; reclamada?: string }) => {
    if (p.reclamante) det["Reclamante"] = p.reclamante;
    if (p.reclamada) det["Reclamada"] = p.reclamada;
  };
  try {
    if (entidade === "tarefa") {
      const { data } = await supabase.from("tarefas")
        .select("titulo, tipo_tarefa, tipo_registro, prioridade, status, data_vencimento, data_fatal, hora_fatal, processo_id, orgao_julgador, descricao, observacoes, partes_ativas, partes_passivas, identificador_projuris, link_local")
        .eq("id", id).maybeSingle();
      if (data) {
        det["__rotulo"] = rotuloTipo(data as any).nome;
        if (data.titulo) det["Título"] = data.titulo;
        if (data.tipo_tarefa && !mesmoTexto(data.tipo_tarefa, data.titulo)) det["Tipo"] = data.tipo_tarefa;
        if (data.prioridade) det["Prioridade"] = data.prioridade;
        if (data.data_vencimento) det["Vencimento"] = fmtData(data.data_vencimento);
        if (data.data_fatal) det["Data fatal"] = fmtData(data.data_fatal) + (data.hora_fatal ? ` ${String(data.hora_fatal).slice(0, 5)}` : "");
        if (data.orgao_julgador) det["Órgão"] = data.orgao_julgador;
        const numero = await numeroProcesso(data.processo_id);
        if (numero) det["Processo"] = numero;
        if (data.identificador_projuris) det["Identificador"] = data.identificador_projuris;
        const partes = await partesProcesso(data.processo_id, numero);
        det["Reclamante"] = partes.reclamante ?? String(data.partes_ativas ?? "").trim();
        det["Reclamada"] = partes.reclamada ?? String(data.partes_passivas ?? "").trim();
        if (!det["Reclamante"]) delete det["Reclamante"];
        if (!det["Reclamada"]) delete det["Reclamada"];
        if (data.link_local) det["Local / Link"] = data.link_local;
        const desc = resumo(data.descricao);
        if (desc) det["Descrição"] = desc;
        const obs = resumo(data.observacoes);
        if (obs) det["Observações"] = obs;
      }
    } else if (entidade === "audiencia") {
      const { data } = await supabase.from("audiencias_detectadas")
        .select("titulo, tipo_audiencia, modalidade, data_audiencia, hora, local_audiencia, forum, comarca, vara_camara, processo_numero, cliente, polo_ativo, terceirizado, observacoes")
        .eq("id", id).maybeSingle();
      if (data) {
        if (data.titulo) det["Título"] = data.titulo;
        if (data.tipo_audiencia && !mesmoTexto(data.tipo_audiencia, data.titulo)) det["Tipo"] = data.tipo_audiencia;
        if (data.modalidade) det["Modalidade"] = data.modalidade;
        if (data.data_audiencia) det["Data"] = fmtData(data.data_audiencia) + (data.hora ? ` ${data.hora}` : "");
        if (data.local_audiencia || data.forum) det["Local"] = data.local_audiencia || data.forum;
        if (data.vara_camara) det["Vara/Câmara"] = data.vara_camara;
        if (data.comarca) det["Comarca"] = data.comarca;
        if (data.processo_numero) det["Processo"] = data.processo_numero;
        const partesA = await partesProcesso(null, data.processo_numero);
        const recteA = partesA.reclamante ?? String(data.polo_ativo ?? "").trim();
        if (recteA) det["Reclamante"] = recteA;
        if (partesA.reclamada) det["Reclamada"] = partesA.reclamada;
        if (data.cliente) det["Cliente"] = data.cliente;
        if (data.terceirizado) det["Terceirizado"] = data.terceirizado;
        const obs = resumo(data.observacoes);
        if (obs) det["Observações"] = obs;
      }
    } else if (entidade === "evento") {
      const { data } = await supabase.from("eventos_agenda")
        .select("titulo, tipo, status, data_inicio, data_fim, local, descricao, processo_id")
        .eq("id", id).maybeSingle();
      if (data) {
        if (data.titulo) det["Título"] = data.titulo;
        if (data.tipo && !mesmoTexto(data.tipo, data.titulo)) det["Tipo"] = data.tipo;
        if (data.data_inicio) det["Início"] = fmtBRT(data.data_inicio);
        if (data.data_fim) det["Fim"] = fmtBRT(data.data_fim);
        if (data.local) det["Local"] = data.local;
        const numero = await numeroProcesso(data.processo_id);
        if (numero) det["Processo"] = numero;
        aplicarPartes(await partesProcesso(data.processo_id));
        const desc = resumo(data.descricao);
        if (desc) det["Descrição"] = desc;
      }
    } else if (entidade === "parcela") {
      const { data } = await supabase.from("parcelas_evento")
        .select("numero, data_vencimento, valor, evento_id, observacoes, status")
        .eq("id", id).maybeSingle();
      if (data) {
        if (data.numero != null) det["Parcela"] = String(data.numero);
        if (data.data_vencimento) det["Vencimento"] = fmtData(data.data_vencimento);
        if (data.valor != null) det["Valor"] = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(data.valor));
        if (data.evento_id) {
          const { data: ev } = await supabase.from("eventos_agenda")
            .select("titulo, processo_id").eq("id", data.evento_id).maybeSingle();
          if (ev?.titulo) det["Parcelamento"] = ev.titulo;
          const numero = await numeroProcesso(ev?.processo_id);
          if (numero) det["Processo"] = numero;
          aplicarPartes(await partesProcesso(ev?.processo_id));
        }
        const obs = resumo(data.observacoes);
        if (obs) det["Observações"] = obs;
      }
    }
  } catch (_e) { /* best-effort */ }
  try {
    const pessoas = await pessoasDoItem(supabase, entidade, id);
    if (pessoas.responsaveis || pessoas.envolvidos) {
      // Insere logo após as partes/processo, antes de descrição e observações
      const extra: Record<string, string> = {};
      if (pessoas.responsaveis) extra["Responsáveis"] = pessoas.responsaveis;
      if (pessoas.envolvidos) extra["Envolvidos"] = pessoas.envolvidos;
      const depois = new Set(["Descrição", "Observações", "Local / Link", "Cliente", "Terceirizado"]);
      const novo: Record<string, string> = {};
      let inserido = false;
      for (const [k, v] of Object.entries(det)) {
        if (!inserido && depois.has(k)) { Object.assign(novo, extra); inserido = true; }
        novo[k] = v;
      }
      if (!inserido) Object.assign(novo, extra);
      return novo;
    }
  } catch (_e) { /* best-effort */ }
  return det;
}

// Nomes dos responsáveis e envolvidos do item (para exibir no e-mail)
async function pessoasDoItem(supabase: any, entidade: string, id: string): Promise<{ responsaveis?: string; envolvidos?: string }> {
  let alvo = entidade;
  let alvoId = id;
  if (entidade === "parcela") {
    const { data } = await supabase.from("parcelas_evento").select("evento_id").eq("id", id).maybeSingle();
    if (!data?.evento_id) return {};
    alvo = "evento"; alvoId = data.evento_id;
  }
  const ids = async (tabela: string, col: string, colUser = "usuario_id"): Promise<string[]> => {
    const { data } = await supabase.from(tabela).select(colUser).eq(col, alvoId);
    return (data ?? []).map((r: any) => r[colUser]).filter(Boolean);
  };
  let resp: string[] = [];
  let env: string[] = [];
  if (alvo === "tarefa") {
    [resp, env] = await Promise.all([ids("tarefa_responsaveis", "tarefa_id"), ids("tarefa_envolvidos", "tarefa_id")]);
  } else if (alvo === "evento") {
    [resp, env] = await Promise.all([ids("evento_responsaveis", "evento_id"), ids("evento_envolvidos", "evento_id")]);
  } else if (alvo === "audiencia") {
    [resp, env] = await Promise.all([ids("audiencias_advogados", "audiencia_id", "advogado_id"), ids("audiencia_envolvidos", "audiencia_id")]);
  } else return {};
  const todos = Array.from(new Set([...resp, ...env]));
  if (todos.length === 0) return {};
  const { data: perfis } = await supabase.from("profiles").select("id, nome, email").in("id", todos);
  const nome = new Map<string, string>((perfis ?? []).map((p: any) => [p.id, p.nome || p.email || ""]));
  const lista = (arr: string[]) => Array.from(new Set(arr)).map((u) => nome.get(u)).filter(Boolean).sort((a, b) => a!.localeCompare(b!, "pt-BR")).join(", ");
  const r = lista(resp);
  const e = lista(env.filter((u) => !resp.includes(u)));
  return { ...(r ? { responsaveis: r } : {}), ...(e ? { envolvidos: e } : {}) };
}

function dentroDaJanela(inicio: number, fim: number): boolean {
  const brtMs = Date.now() - 3 * 60 * 60 * 1000;
  const h = new Date(brtMs).getUTCHours();
  if (inicio <= fim) return h >= inicio && h < fim;
  return h >= inicio || h < fim; // janela cruza meia-noite
}

async function enviarEmail(to: string, subject: string, texto: string, html?: string): Promise<{ ok: boolean; erro?: string }> {
  if (!RESEND_API_KEY) return { ok: false, erro: "RESEND_API_KEY não configurada" };
  const finalHtml = html ?? `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111;white-space:pre-wrap">${esc(texto)}</div>`;
  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, html: finalHtml, text: texto }),
  });
  if (!resp.ok) return { ok: false, erro: `resend ${resp.status}: ${(await resp.text()).slice(0, 200)}` };
  await resp.json().catch(() => null);
  return { ok: true };
}

async function enviarWhatsApp(supabase: any, telefone: string, mensagem: string) {
  const { data, error } = await supabase.functions.invoke("enviar-whatsapp-zapi", {
    body: { telefones: [telefone], mensagem, tipo: "lembrete" },
  });
  if (error) return { ok: false, erro: String(error.message ?? error) };
  return { ok: true, data };
}

import { eventoConsolidavel, planejarConsolidacao } from "./consolidar.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);

  try {
    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    if (!token) return new Response(JSON.stringify({ error: "Autenticação necessária" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const cronToken = req.headers.get("x-cron-token") ?? "";
    let cronOk = false;
    if (cronToken) {
      const { data: t } = await supabase.from("pje_direto_cron_token").select("token").eq("token", cronToken).maybeSingle();
      cronOk = !!t;
    }
    if (token !== SERVICE_ROLE && !cronOk) {
      const { data: usuario, error: erroAuth } = await supabase.auth.getUser(token);
      if (erroAuth || !usuario.user) return new Response(JSON.stringify({ error: "Sessão inválida" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const { data: role } = await supabase.from("user_roles").select("id").eq("user_id", usuario.user.id).eq("role", "admin").maybeSingle();
      if (!role) return new Response(JSON.stringify({ error: "Acesso restrito" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const body = await req.json().catch(() => ({}));
    const limit = Number(body.limit ?? 25);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) return new Response(JSON.stringify({ error: "Limite inválido" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const lembretes = await processarLembretesPersonalizados(supabase,
      (destino, titulo, texto) => enviarEmail(destino, titulo, texto),
      (destino, _titulo, texto) => enviarWhatsApp(supabase, destino, texto)).catch((e) => ({ erro: String(e?.message ?? e) }));

    const { data: pendentes, error } = await supabase
      .from("notificacoes_fila")
      .select("*")
      .eq("processado", false)
      .lt("tentativas", 5)
      .order("created_at", { ascending: true })
      .limit(limit);
    if (error) throw error;

    // Completa o lote com os demais registros pendentes dos mesmos itens, para
    // que cadastro/baixa (vários registros no mesmo segundo) saiam em um aviso só.
    let lote: any[] = pendentes ?? [];
    const idsItens = [...new Set(lote.map((i) => i.entidade_id).filter(Boolean))];
    if (idsItens.length > 0) {
      const { data: irmaos } = await supabase
        .from("notificacoes_fila")
        .select("*")
        .eq("processado", false)
        .lt("tentativas", 5)
        .in("entidade_id", idsItens)
        .order("created_at", { ascending: true })
        .limit(300);
      const vistos = new Set(lote.map((i) => i.id));
      for (const r of irmaos ?? []) if (!vistos.has(r.id)) { vistos.add(r.id); lote.push(r); }
    }
    const plano = planejarConsolidacao(lote, labelSituacao);
    lote = plano.ordenados;
    // "<canal>|<entidade>|<id do item>|<destino>" de quem já recebeu aviso deste item neste lote
    const jaAvisados = new Set<string>();

    let enviados = 0;
    const erros: string[] = [];

    for (const item of lote) {
      try {
        let responsaveis: string[] = item.responsaveis ?? [];
        let isMencao = item.tipo_evento === "mencao";
        const isCobranca = item.tipo_evento === "cobranca";
        const isInclusao = item.tipo_evento === "participante_incluido";
        const isAlteracao = item.tipo_evento === "alteracao";
        const isComentario = item.tipo_evento === "comentario" || isMencao || isCobranca;

        if (isComentario && !isMencao && !isCobranca && item.coordenacao_id) {
          const { data: cfgC } = await supabase
            .from("config_alertas_coordenacao")
            .select("tipos_alerta")
            .eq("coordenacao_id", item.coordenacao_id)
            .maybeSingle();
          const tipos: string[] = (cfgC?.tipos_alerta ?? []) as string[];
          // "Comentários" é padrão: só ignora se existir config e o tipo tiver sido desmarcado
          if (cfgC && Array.isArray(tipos) && !tipos.includes("comentario")) {
            // Comentários desligados na coordenação: quem foi @mencionado ainda recebe.
            const mencionados = await buscarMencionados(supabase, item.entidade, (item.contexto as any)?.comentario_id);
            if (mencionados.length > 0) {
              responsaveis = mencionados;
              isMencao = true;
            }
          }
          if (cfgC && Array.isArray(tipos) && !tipos.includes("comentario") && !isMencao) {
            await supabase.from("notificacoes_fila")
              .update({ processado: true, processado_em: new Date().toISOString() })
              .eq("id", item.id);
            continue;
          }
        }

        // Regra "Qualquer alteração realizada": se a coordenação tiver esta opção
        // marcada, os coordenadores são ADICIONADOS aos responsáveis/envolvidos
        // (nunca substituem — os responsáveis continuam recebendo).
        // Inclusão como responsável/envolvido: só a pessoa incluída recebe
        // (os demais já recebem o aviso de alteração do item).
        if (isInclusao) {
          const incluido = (item.contexto as any)?.usuario_id;
          responsaveis = incluido ? [incluido] : [];
        }

        if (!isComentario && !isInclusao && item.coordenacao_id) {
          const { data: cfgCoord } = await supabase
            .from("config_alertas_coordenacao")
            .select("tipos_alerta")
            .eq("coordenacao_id", item.coordenacao_id)
            .maybeSingle();
          const tipos: string[] = (cfgCoord?.tipos_alerta ?? []) as string[];
          if (Array.isArray(tipos) && tipos.includes("qualquer_alteracao")) {
            const coordSet = new Set<string>(responsaveis);
            // 1) coordenador titular da coordenação
            const { data: coordRow } = await supabase
              .from("coordenacoes")
              .select("coordenador_id")
              .eq("id", item.coordenacao_id)
              .maybeSingle();
            if (coordRow?.coordenador_id) coordSet.add(coordRow.coordenador_id);
            // 2) membros da coordenação com role 'coordenador'
            const { data: membros } = await supabase
              .from("membros_coordenacao")
              .select("usuario_id")
              .eq("coordenacao_id", item.coordenacao_id);
            const memberIds = (membros ?? []).map((m: any) => m.usuario_id).filter(Boolean);
            if (memberIds.length > 0) {
              const { data: roles } = await supabase
                .from("user_roles")
                .select("user_id, role")
                .in("role", ["coordenador", "assistente_coordenador"])
                .in("user_id", memberIds);
              for (const r of roles ?? []) coordSet.add((r as any).user_id);
            }
            responsaveis = Array.from(coordSet).filter(Boolean);
          }
        }

        if (responsaveis.length === 0) {
          await supabase.from("notificacoes_fila").update({ processado: true, processado_em: new Date().toISOString() }).eq("id", item.id);
          continue;
        }

        // Perfis + configs
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, nome, email, telefone")
          .in("id", responsaveis);
        // Preferências por coordenação do item (cai na padrão do usuário)
        const cfgsUsuarios = await carregarConfigsUsuarios(supabase, responsaveis);
        const DESLIGADO = {
          canal_in_app: false, canal_email: false, canal_whatsapp: false,
          evento_mudanca_situacao: false, evento_comentario: false,
        };
        const cfgMap = new Map<string, any>();
        for (const uid of responsaveis) {
          const r = resolverConfig(cfgsUsuarios, uid, item.coordenacao_id);
          if (r === null) cfgMap.set(uid, DESLIGADO);
          else if (r) cfgMap.set(uid, r);
        }

        // Ator (quem alterou)
        const ctx = (item.contexto ?? {}) as Record<string, any>;
        const atorId: string | null = ctx.alterado_por ?? null;
        let atorNome = "Sistema";
        let atorEmail: string | null = null;
        if (atorId) {
          const { data: ator } = await supabase.from("profiles").select("nome, email").eq("id", atorId).maybeSingle();
          if (ator) { atorNome = ator.nome ?? ator.email ?? "Usuário"; atorEmail = ator.email ?? null; }
        }
        responsaveis = responsaveis.filter((uid) => recebeComoAutor(cfgMap.get(uid), uid, atorId));
        // Reenvio pontual: só para quem não tem preferência salva (os demais já receberam)
        if (ctx.reenviar_somente_sem_config === true) {
          responsaveis = responsaveis.filter((uid) => !cfgsUsuarios.has(uid));
        }
        if (responsaveis.length === 0) {
          await supabase.from("notificacoes_fila").update({ processado: true, processado_em: new Date().toISOString() }).eq("id", item.id);
          continue;
        }
        const quandoIso = ctx.alterado_em ?? item.created_at;
        const quando = fmtBRT(quandoIso);

        // Coordenação (nome)
        let coordNome: string | null = null;
        if (item.coordenacao_id) {
          const { data: c } = await supabase.from("coordenacoes").select("nome").eq("id", item.coordenacao_id).maybeSingle();
          coordNome = c?.nome ?? null;
        }

        // Quantas coordenações cada destinatário tem (membro ou coordenador titular)
        const qtdCoordPorUsuario = new Map<string, number>();
        if (coordNome) {
          const sets = new Map<string, Set<string>>();
          const add = (u: string, c: string) => {
            if (!u || !c) return;
            if (!sets.has(u)) sets.set(u, new Set());
            sets.get(u)?.add(c);
          };
          const { data: mems } = await supabase.from("membros_coordenacao")
            .select("usuario_id, coordenacao_id").in("usuario_id", responsaveis);
          for (const m of mems ?? []) add((m as any).usuario_id, (m as any).coordenacao_id);
          const { data: tits } = await supabase.from("coordenacoes")
            .select("id, coordenador_id").in("coordenador_id", responsaveis);
          for (const t of tits ?? []) add((t as any).coordenador_id, (t as any).id);
          for (const [u, s] of sets) qtdCoordPorUsuario.set(u, s.size);
        }

        // Detalhes específicos da entidade
        const detalhes = await buscarDetalhesEntidade(supabase, item.entidade, item.entidade_id);
        const rotEnt = detalhes["__rotulo"] ?? labelEntidade(item.entidade);
        delete detalhes["__rotulo"];

        const tituloItem = item.titulo ?? rotEnt;
        const conteudoComentario: string = String(ctx.conteudo ?? "");
        const assuntoBase = isMencao
          ? `[${rotEnt}] Você foi mencionado — ${tituloItem}`
          : isCobranca
          ? `[${rotEnt}] Cobrança — ${tituloItem}`
          : isInclusao
          ? `[${rotEnt}] Inclusão de responsável ou envolvido — ${tituloItem}`
          : isAlteracao
          ? `[${rotEnt}] Item alterado — ${tituloItem}`
          : isComentario
          ? `[${rotEnt}] Novo comentário — ${tituloItem}`
          : `[${rotEnt}] ${tituloItem} — ${labelSituacao(item.status_anterior)} → ${labelSituacao(item.status_novo)}`;
        // Sempre a coordenação da atividade e o número do processo, para não
        // misturar no Gmail atividades diferentes com o mesmo título.
        const assunto = montarAssunto(assuntoBase, coordNome, detalhes["Processo"] ?? null);

        const linhas: string[] = isComentario ? [
          `${rotEnt}: ${tituloItem}`,
          ``,
          isMencao
            ? `Você foi mencionado por: ${atorNome}${atorEmail ? ` <${atorEmail}>` : ""}`
            : `${isCobranca ? "Cobrança" : "Novo comentário"} de: ${atorNome}${atorEmail ? ` <${atorEmail}>` : ""}`,
          `Data/hora: ${quando} (BRT)`,
          ``,
          `"${conteudoComentario}"`,
        ] : isInclusao || isAlteracao ? [
          `${rotEnt}: ${tituloItem}`,
          isInclusao ? "Responsável ou envolvido incluído no item." : "Dados do item alterados.",
          `Alterado por: ${atorNome}`,
          `Data/hora: ${quando} (BRT)`,
          ...(Array.isArray(ctx.campos) ? [`Campos alterados: ${ctx.campos.join(", ")}`] : []),
        ] : [
          `${rotEnt}: ${tituloItem}`,
          ``,
          `Situação anterior: ${labelSituacao(item.status_anterior)}`,
          `Nova situação: ${labelSituacao(item.status_novo)}`,
          `Alterado por: ${atorNome}${atorEmail ? ` <${atorEmail}>` : ""}`,
          `Data/hora: ${quando} (BRT)`,
        ];
        const outrasAtualizacoes = plano.resumos.get(item.id) ?? [];
        if (coordNome) linhas.push(`Coordenação: ${coordNome}`);
        for (const [k, v] of Object.entries(detalhes)) linhas.push(`${k}: ${v}`);
        if (outrasAtualizacoes.length) linhas.push(``, `Também nesta atualização:`, ...outrasAtualizacoes.map((l) => `- ${l}`));
        linhas.push(``, linhaPainelAlertasTexto(item.entidade_id));
        const corpo = linhas.join("\n");

        // HTML rico
        const rows: string[] = (isComentario ? [
          [isMencao ? "Mencionado por" : isCobranca ? "Cobrança de" : "Comentário de", esc(atorNome) + (atorEmail ? ` <span style="color:#666">&lt;${esc(atorEmail)}&gt;</span>` : "")] as [string, string],
          ["Data/hora", `${esc(quando)} <span style="color:#666">(BRT)</span>`] as [string, string],
          ["Comentário", `<div style="white-space:pre-wrap"><strong>${esc(conteudoComentario)}</strong></div>`] as [string, string],
          ...(coordNome ? [["Coordenação", esc(coordNome)] as [string, string]] : []),
          ...Object.entries(detalhes).map(([k, v]) => [esc(k), esc(v)] as [string, string]),
        ] : isInclusao || isAlteracao ? [
          ["Alteração", isInclusao ? "Inclusão de responsável ou envolvido" : "Dados do item alterados"],
          ["Alterado por", esc(atorNome)],
          ["Data/hora", esc(quando) + " (BRT)"],
          ...(coordNome ? [["Coordenação", esc(coordNome)]] : []),
          ...Object.entries(detalhes).map(([k, v]) => [esc(k), esc(v)]),
        ] : [
          ["Situação anterior", esc(labelSituacao(item.status_anterior))],
          ["Nova situação", `<strong>${esc(labelSituacao(item.status_novo))}</strong>`],
          ["Alterado por", esc(atorNome) + (atorEmail ? ` <span style="color:#666">&lt;${esc(atorEmail)}&gt;</span>` : "")],
          ["Data/hora", `${esc(quando)} <span style="color:#666">(BRT)</span>`],
          ...(coordNome ? [["Coordenação", esc(coordNome)] as [string, string]] : []),
          ...Object.entries(detalhes).map(([k, v]) => [esc(k), esc(v)] as [string, string]),
        ]).map(([k, v]) => `<tr><td style="padding:6px 12px;color:#666;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:6px 12px;color:#111">${v}</td></tr>`).join("");

        const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#111;max-width:640px">
  <div style="padding:16px 20px;background:#0f172a;color:#fff;border-radius:8px 8px 0 0">
    <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;opacity:0.8">${esc(rotEnt)} · ${isMencao ? "você foi mencionado" : isCobranca ? "cobrança" : isInclusao ? "participante incluído" : isAlteracao ? "item alterado" : isComentario ? "novo comentário" : "situação alterada"}</div>
    <div style="font-size:18px;font-weight:600;margin-top:4px">${esc(tituloItem)}</div>
  </div>
  <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 8px 8px">
    ${rows}${outrasAtualizacoes.length ? `<tr><td style="padding:6px 12px;color:#666;white-space:nowrap;vertical-align:top">Também nesta atualização</td><td style="padding:6px 12px;color:#111">${outrasAtualizacoes.map((l) => `<div style="white-space:pre-wrap">${esc(l)}</div>`).join("")}</td></tr>` : ""}
  </table>
  ${botaoPainelAlertasHtml(item.entidade_id)}
</div>`;

        // In-app: cria notificação para cada responsável
        const notifRows = responsaveis.map((uid) => {
          const cfg = cfgMap.get(uid);
          if (!canalPermitido(cfg, "in_app", item.tipo_evento, ctx.criacao === true)) return null;
          return {
            usuario_id: uid,
            // A tabela `notificacoes` só aceita: info | warning | success | djen
            tipo: "info",
            titulo: assunto,
            mensagem: corpo,
            lida: false,
            link: `/painel-controle?item=${item.entidade_id}`,
            dados: {
              evento: item.tipo_evento,
              entidade: item.entidade,
              entidade_id: item.entidade_id,
              ...(isComentario ? { conteudo: conteudoComentario } : {}),
              status_anterior: item.status_anterior,
              status_novo: item.status_novo,
              alterado_por: atorId,
              alterado_por_nome: atorNome,
              alterado_em: quandoIso,
              detalhes,
            },
          };
        }).filter(Boolean);
        if (notifRows.length > 0) {
          const { error: erroAviso } = await supabase.from("notificacoes").insert(notifRows as any);
          if (erroAviso) throw erroAviso;
        }

        for (const p of profiles ?? []) {
          const cfg: any = cfgMap.get(p.id) ?? {
            canal_email: true, canal_whatsapp: true, evento_mudanca_situacao: true, evento_comentario: true,
            janela_hora_inicio: 8, janela_hora_fim: 20,
          };
          if (!eventoPermitido(cfg, item.tipo_evento, ctx.criacao === true)) continue;
          if (!dentroDaJanela(cfg.janela_hora_inicio, cfg.janela_hora_fim)) continue;

          // Um aviso por item e por pessoa em cada lote: se o registro principal do
          // item já avisou esta pessoa, os demais registros não repetem o envio.
          const consolidavel = !isMencao && eventoConsolidavel(item.tipo_evento);
          const chaveEmail = `email|${item.entidade}|${item.entidade_id}|${p.email}`;
          const chaveZap = `whatsapp|${item.entidade}|${item.entidade_id}|${p.telefone}`;

          if (canalPermitido(cfg, "email", item.tipo_evento, ctx.criacao === true) && p.email && !(consolidavel && jaAvisados.has(chaveEmail))) {
            const r = await enviarEmail(p.email, assunto, corpo, html);
            // Menção e cobrança não contam como aviso do item: os demais eventos saem à parte.
            if (r.ok && item.entidade_id && consolidavel) jaAvisados.add(chaveEmail);
            await supabase.from("historico_alertas_enviados").insert({
              tipo_alerta: item.tipo_evento, canal: "email", destinatario: p.email,
              coordenacao_id: item.coordenacao_id ?? null,
              conteudo: corpo, referencia_id: item.entidade_id, status: r.ok ? "enviado" : "erro", erro: r.erro,
            });
          }
          if (canalPermitido(cfg, "whatsapp", item.tipo_evento, ctx.criacao === true) && p.telefone && !(consolidavel && jaAvisados.has(chaveZap))) {
            const r = await enviarWhatsApp(supabase, p.telefone, corpo);
            if (r.ok && item.entidade_id && consolidavel) jaAvisados.add(chaveZap);
            await supabase.from("historico_alertas_enviados").insert({
              tipo_alerta: item.tipo_evento, canal: "whatsapp", destinatario: p.telefone,
              coordenacao_id: item.coordenacao_id ?? null,
              conteudo: corpo, referencia_id: item.entidade_id, status: r.ok ? "enviado" : "erro", erro: r.erro,
            });
          }
        }

        await supabase.from("notificacoes_fila").update({
          processado: true, processado_em: new Date().toISOString(),
        }).eq("id", item.id);
        enviados++;
      } catch (e: any) {
        erros.push(`${item.id}: ${e?.message ?? e}`);
        await supabase.from("notificacoes_fila").update({
          tentativas: (item.tentativas ?? 0) + 1, ultimo_erro: String(e?.message ?? e),
        }).eq("id", item.id);
      }
    }

    return new Response(JSON.stringify({ ok: true, processados: enviados, lembretes, erros }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ ok: false, error: String(e?.message ?? e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

const TABELA_COMENTARIOS: Record<string, string> = {
  tarefa: "comentarios_tarefas", evento: "comentarios_eventos", audiencia: "comentarios_audiencias",
};
async function buscarMencionados(supabase: any, entidade: string, comentarioId: string | undefined): Promise<string[]> {
  const tabela = TABELA_COMENTARIOS[entidade];
  if (!tabela || !comentarioId) return [];
  const { data } = await supabase.from(tabela).select("mencionados").eq("id", comentarioId).maybeSingle();
  return ((data?.mencionados ?? []) as string[]).filter(Boolean);
}
