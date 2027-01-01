// Regras de verde/vermelho/cinza do botão "Teste geral" da Administração.
// A rotina do servidor só devolve os fatos; aqui eles viram conferências legíveis.

export type SituacaoConferencia = "ok" | "falhou" | "nao_conferido";

export interface Conferencia {
  chave: string;
  titulo: string;
  situacao: SituacaoConferencia;
  detalhe: string;
}

export interface BuscaFato {
  status: string;
  quando: string;
  finalizada: boolean;
  erro: string | null;
}

export interface FatosTesteGeral {
  conferido_em: string;
  documentos: Array<{ rotulo: string; abriu: boolean | null; motivo: string | null }>;
  status_endereco_publico: number | null;
  status_modelo_importacao: number | null;
  cadastro_aberto_no_supabase: boolean | null;
  banco: {
    cron: { total: number; falhas: number; rotinas_com_falha: string[] };
    conta_nova_inativa: boolean;
    conta_nova_sem_perfil: boolean;
    avisos_parados: number;
    lembretes_parados: number;
  } | null;
  buscas: { djen: BuscaFato | null; kurier: BuscaFato | null; dejt: BuscaFato | null };
}

const HORA = 60 * 60 * 1000;
/** Busca em andamento há mais que isso é tratada como travada. */
export const LIMITE_BUSCA_TRAVADA_MS = 3 * HORA;
/** Cobre fim de semana prolongado; acima disso a busca é dada como parada. */
export const LIMITE_BUSCA_SEM_RODAR_MS = 5 * 24 * HORA;

const STATUS_FALHA = new Set(["falhou", "erro", "failed"]);

export function dataHoraBrasilia(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "data desconhecida";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(d).replace(",", "");
}

export function avaliarBusca(chave: string, titulo: string, fato: BuscaFato | null, agora: number): Conferencia {
  if (!fato) return { chave, titulo, situacao: "nao_conferido", detalhe: "Nenhuma execução encontrada." };
  const quando = dataHoraBrasilia(fato.quando);
  const idade = agora - Date.parse(fato.quando);
  if (STATUS_FALHA.has(fato.status)) {
    return { chave, titulo, situacao: "falhou", detalhe: `A última execução (${quando}) falhou${fato.erro ? `: ${fato.erro.slice(0, 200)}` : "."}` };
  }
  if (!fato.finalizada && fato.status !== "cancelado" && idade > LIMITE_BUSCA_TRAVADA_MS) {
    return { chave, titulo, situacao: "falhou", detalhe: `Execução iniciada em ${quando} ainda não terminou.` };
  }
  if (idade > LIMITE_BUSCA_SEM_RODAR_MS) {
    return { chave, titulo, situacao: "falhou", detalhe: `Não roda desde ${quando}.` };
  }
  const rotulo = fato.status === "concluido_parcial" ? "concluída em parte" : fato.finalizada ? "concluída" : "em andamento";
  return { chave, titulo, situacao: "ok", detalhe: `Última execução ${rotulo} em ${quando}.` };
}

export function avaliarTesteGeral(f: FatosTesteGeral, agora: number = Date.now()): Conferencia[] {
  const lista: Conferencia[] = [];

  lista.push({ chave: "login", titulo: "Login e perfil", situacao: "ok", detalhe: "Sessão válida e perfil de administrador reconhecido." });

  const comArquivo = f.documentos.filter((d) => d.abriu !== null);
  const falhas = f.documentos.filter((d) => d.abriu === false);
  lista.push(
    falhas.length > 0
      ? { chave: "documentos", titulo: "Documentos", situacao: "falhou", detalhe: falhas.map((d) => `${d.rotulo}: ${d.motivo ?? "não abriu"}`).join("; ") }
      : comArquivo.length === 0
        ? { chave: "documentos", titulo: "Documentos", situacao: "nao_conferido", detalhe: "Nenhum arquivo de amostra encontrado." }
        : { chave: "documentos", titulo: "Documentos", situacao: "ok", detalhe: `Abriram por link temporário: ${comArquivo.map((d) => d.rotulo.toLowerCase()).join(", ")}.` },
  );

  lista.push(
    f.status_endereco_publico === null
      ? { chave: "pastas", titulo: "Pastas fechadas", situacao: "nao_conferido", detalhe: "Não foi possível testar o endereço público." }
      : f.status_endereco_publico >= 200 && f.status_endereco_publico < 300
        ? { chave: "pastas", titulo: "Pastas fechadas", situacao: "falhou", detalhe: "Um documento de processo abriu por endereço público, sem login." }
        : { chave: "pastas", titulo: "Pastas fechadas", situacao: "ok", detalhe: "Documento de processo não abre por endereço público." },
  );

  lista.push(
    f.status_modelo_importacao === null
      ? { chave: "modelo", titulo: "Modelo de importação", situacao: "nao_conferido", detalhe: "Sem resposta ao abrir o modelo." }
      : f.status_modelo_importacao === 200 || f.status_modelo_importacao === 206
        ? { chave: "modelo", titulo: "Modelo de importação", situacao: "ok", detalhe: "A planilha modelo continua abrindo." }
        : { chave: "modelo", titulo: "Modelo de importação", situacao: "falhou", detalhe: "A planilha modelo de importação não abriu." },
  );

  if (!f.banco) {
    for (const [chave, titulo] of [["cadastro", "Cadastro"], ["avisos", "Avisos"], ["rotinas", "Rotinas agendadas"]] as const) {
      lista.push({ chave, titulo, situacao: "nao_conferido", detalhe: "Não foi possível ler o banco." });
    }
  } else {
    const b = f.banco;
    const cadastroOk = b.conta_nova_inativa && b.conta_nova_sem_perfil;
    const aviso = f.cadastro_aberto_no_supabase === true ? " O cadastro ainda está ligado no Supabase (Allow new users to sign up)." : "";
    lista.push({
      chave: "cadastro", titulo: "Cadastro",
      situacao: cadastroOk ? "ok" : "falhou",
      detalhe: (cadastroOk
        ? "Conta criada fora da Administração nasce inativa e sem perfil."
        : !b.conta_nova_sem_perfil ? "Conta nova está recebendo perfil automaticamente." : "Conta nova está nascendo ativa.") + aviso,
    });

    const partes: string[] = [];
    if (b.avisos_parados > 0) partes.push(`${b.avisos_parados} aviso(s) na fila há mais de 1 hora`);
    if (b.lembretes_parados > 0) partes.push(`${b.lembretes_parados} lembrete(s) de audiência sem envio nas últimas 24 horas`);
    lista.push({
      chave: "avisos", titulo: "Avisos",
      situacao: partes.length ? "falhou" : "ok",
      detalhe: partes.length ? `${partes.join("; ")}.` : "Nenhum aviso ou lembrete parado.",
    });

    lista.push(
      b.cron.total === 0
        ? { chave: "rotinas", titulo: "Rotinas agendadas", situacao: "falhou", detalhe: "Nenhuma rotina agendada rodou nas últimas 24 horas." }
        : b.cron.falhas > 0
          ? { chave: "rotinas", titulo: "Rotinas agendadas", situacao: "falhou", detalhe: `${b.cron.falhas} falha(s) nas últimas 24 horas: ${b.cron.rotinas_com_falha.join(", ")}.` }
          : { chave: "rotinas", titulo: "Rotinas agendadas", situacao: "ok", detalhe: `${b.cron.total} execuções nas últimas 24 horas, nenhuma com falha.` },
    );
  }

  lista.push(avaliarBusca("djen", "DJEN Servidor", f.buscas.djen, agora));
  lista.push(avaliarBusca("kurier", "Kurier", f.buscas.kurier, agora));
  lista.push(avaliarBusca("dejt", "DEJT / Pautas", f.buscas.dejt, agora));
  return lista;
}

export function resumoTesteGeral(lista: Conferencia[]): { ok: number; falhou: number; naoConferido: number } {
  return {
    ok: lista.filter((c) => c.situacao === "ok").length,
    falhou: lista.filter((c) => c.situacao === "falhou").length,
    naoConferido: lista.filter((c) => c.situacao === "nao_conferido").length,
  };
}
