import { carregarConfigsUsuarios, resolverConfig } from "./config-notificacoes.ts";
import { dataBRT, encerrado, chaveLembrete, referenciasLembrete, calcularLembrete, lembretesDoItem } from "./lembrete-personalizado-regras.ts";
import { linhaPainelAlertasTexto } from "./app-links.ts";

type Enviar = (destino: string, titulo: string, texto: string) => Promise<{ok: boolean; erro?: string}>;
export async function processarLembretesPersonalizados(sb: any, enviarEmail: Enviar, enviarWhats: Enviar, agora = new Date()) {
  const hoje = dataBRT(agora.toISOString());
  const hora = Number(new Intl.DateTimeFormat("en-GB", {timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23"}).format(agora));
  if (hora < 7 || hora > 22) return {enviados: 0, falhas: 0};
  const {data: configs, error: erroConfig} = await sb.from("config_envio_alertas_tarefas").select("*").eq("ativo",true);
  if (erroConfig) throw erroConfig;
  let enviados = 0, falhas = 0;
  const normalizar = (s: string) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  const calendarios = new Map<string, {proprios: Set<string>; nacionais: boolean; anos: Map<number, Set<string>>}>();
  for (const tabela of ["tarefas", "audiencias_detectadas", "eventos_agenda"]) {
    const origem = tabela === "tarefas" ? "tarefa" : tabela === "audiencias_detectadas" ? "audiencia" : "evento";
    const joins = origem === "tarefa" ? "tarefa_responsaveis(usuario_id),tarefa_envolvidos(usuario_id)" : origem === "audiencia" ? "audiencias_advogados(advogado_id),audiencia_envolvidos(usuario_id)" : "evento_responsaveis(usuario_id),evento_envolvidos(usuario_id),participantes_evento(usuario_id)";
    for (let pagina = 0; ; pagina++) {
      const {data: itens, error} = await sb.from(tabela).select(`*,${joins},processo:processos(numero,coordenacao_id)`).not("lembrete_dias","is",null).order("id").range(pagina*200,pagina*200+199);
      if (error) throw error;
      for (const item of itens || []) {
        if (encerrado(item.status)) continue;
        const coord = item.coordenacao_id || item.processo?.coordenacao_id;
        const tipo = origem === "tarefa" ? normalizar(item.tipo_tarefa || "TAREFA") : origem === "audiencia" ? "AUDIENCIA" : "EVENTO";
        const cfgs = (configs || []).filter((c: any) => c.coordenacao_id === coord && (normalizar(c.tipo_tarefa) === tipo || tipo === "EVENTO" && c.tipo_tarefa === "OUTROS"));
        if (!cfgs.some((c: any) => c.canal_email || c.canal_whatsapp)) continue;
        if (!calendarios.has(coord)) {
          const {data: feriados, error: ef} = await sb.from("feriados_coordenacao").select("data").eq("coordenacao_id",coord);
          if (ef) throw ef;
          const {data: c,error: ee} = await sb.from("coordenacoes").select("usar_feriados_nacionais").eq("id",coord).single();
          if (ee) throw ee;
          calendarios.set(coord,{proprios: new Set((feriados||[]).map((f:any)=>f.data)),nacionais:c.usar_feriados_nacionais,anos:new Map()});
        }
        for (const lembrete of lembretesDoItem(item)) {
        const calendario = calendarios.get(coord)!;
        const inicioAno = Number(hoje.slice(0,4));
        if (calendario.nacionais) for (let ano=inicioAno-1;ano<=inicioAno+Math.ceil(lembrete.dias*8/365)+2;ano++) {
          if (calendario.anos.has(ano)) continue;
          const {data: datas,error: en} = await sb.rpc("_lembrete_feriados_nacionais",{ano});
          if (en) throw en;
          calendario.anos.set(ano,new Set(datas||[]));
        }
        const feriado = (d: string) => calendario.proprios.has(d) || calendario.nacionais && !!calendario.anos.get(Number(d.slice(0,4)))?.has(d);
        for (const ref of referenciasLembrete({...item, lembrete_dias: lembrete.dias},tabela,hoje,feriado)) {
          if (calcularLembrete(ref.referencia,lembrete.dias,lembrete.uteis,feriado) !== hoje) continue;
          const {data: prevista, error: ep} = await sb.rpc("calcular_data_lembrete", {p_data: ref.referencia,p_dias:lembrete.dias,p_uteis:lembrete.uteis,p_coordenacao:coord});
          if (ep) throw ep;
          if (prevista !== hoje) continue;
          if (item.recorrente) {
            const {data: ocorrencias, error: eo} = await sb.from("ocorrencias_recorrentes_status").select("status").eq("origem",origem).eq("item_id",item.id).eq("data_ocorrencia",ref.ocorrencia);
            if (eo) throw eo;
            if ((ocorrencias || []).some((o: any) => encerrado(o.status) || o.status === "reagendado")) continue;
          }
          const ids = new Set<string>([item.criado_por,item.responsavel_id, ...(item.tarefa_responsaveis||[]).map((x:any)=>x.usuario_id),...(item.tarefa_envolvidos||[]).map((x:any)=>x.usuario_id),...(item.audiencias_advogados||[]).map((x:any)=>x.advogado_id),...(item.audiencia_envolvidos||[]).map((x:any)=>x.usuario_id),...(item.evento_responsaveis||[]).map((x:any)=>x.usuario_id),...(item.evento_envolvidos||[]).map((x:any)=>x.usuario_id),...(item.participantes_evento||[]).map((x:any)=>x.usuario_id)].filter(Boolean));
          const {data: membros,error: em} = await sb.from("membros_coordenacao").select("usuario_id,cargo").eq("coordenacao_id",coord);
          if (em) throw em;
          for (const c of cfgs) for (const id of c.destinatarios_ids || []) if ((membros||[]).some((m:any)=>m.usuario_id===id && ["coordenador","coordenador_geral","admin"].includes(m.cargo))) ids.add(id);
          if (!ids.size) continue;
          const {data: pessoas,error: epe} = await sb.from("profiles").select("id,email,telefone").in("id",[...ids]);
          if (epe) throw epe;
          const prefs = await carregarConfigsUsuarios(sb,[...ids]);
          const titulo = `Lembrete — ${item.titulo || item.tipo_audiencia || "Audiência"}`;
          const texto = `${titulo}\nData da atividade: ${ref.referencia.split("-").reverse().join("/")}\nAntecedência: ${lembrete.dias} dias ${lembrete.uteis ? "úteis (feriados da coordenação)" : "corridos"}${item.processo?.numero || item.processo_numero ? `\nProcesso: ${item.processo?.numero || item.processo_numero}` : ""}\n\n${linhaPainelAlertasTexto(item.id)}`;
          for (const p of pessoas || []) {
            const pref = resolverConfig(prefs,p.id,coord);
            if (pref === null || pref?.ativo === false) continue;
            if (hora < Number(pref?.janela_hora_inicio ?? 8) || hora >= Number(pref?.janela_hora_fim ?? 20)) continue;
            for (const canal of ["email","whatsapp"]) {
              const destino = canal === "email" ? p.email : p.telefone;
              if (!destino || pref?.[`canal_${canal}`] === false || !cfgs.some((c:any)=>c[`canal_${canal}`])) continue;
              const chave = chaveLembrete(origem,item.id,ref.referencia,lembrete.dias,lembrete.uteis,canal,destino);
              // Claim before calling a provider; a concurrent runner cannot send twice.
              const {data: claim,error: ec} = await sb.from("historico_alertas_enviados").insert({coordenacao_id:coord,tipo_alerta:"lembrete_personalizado",canal,destinatario:destino,conteudo:texto,referencia_id:item.id,chave_lembrete:chave,status:"pendente",itens_referencias:[{id:item.id,titulo:item.titulo,origem}]}).select("id").single();
              if (ec?.code === "23505") continue;
              if (ec) throw ec;
              let r: {ok:boolean;erro?:string};
              try { r = await (canal === "email" ? enviarEmail : enviarWhats)(destino,titulo,texto); } catch (e) { r={ok:false,erro:String(e)}; }
              const {error: eh} = await sb.from("historico_alertas_enviados").update({status:r.ok?"enviado":"falha",erro:r.erro || null}).eq("id",claim.id);
              if (eh) throw eh;
              if (r.ok) enviados++; else falhas++;
            }
          }
        }
      }
      }
      if (!itens || itens.length < 200) break;
    }
  }
  return {enviados,falhas};
}
