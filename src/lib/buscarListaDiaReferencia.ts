import { supabase } from "@/integrations/supabase/client";
import { fetchAgendaPage, type AgendaUnificadaFilters, type ItemAgendaUnificado } from "@/hooks/useAgendaUnificada";
import { proximaPaginaAgenda } from "@/lib/agendaPaginacao";
import { chaveItemDiaReferencia, itemCaiNoDia, REFERENCIAS_DIA_INDIVIDUAIS, type ReferenciaDiaLista } from "@/lib/atividadesDaAgenda";
import { agruparDiasEmJanelas, coordenacoesDaDescoberta, diasForaDoIntervalo, janelaBrtDoDia } from "@/lib/listaDiaReferencia";
import { leiturasAgendaEmParalelo } from "@/lib/agendaConcorrencia";
import { diaBrt } from "@/utils/date";

const LIMITE_LINHAS = 3000;
const PAGINAS_POR_JANELA = 30;
const MAX_JANELAS = 16;
const JANELAS_SIMULTANEAS = 3;

/** Recortes que a descoberta dos dias já pode aplicar no banco. */
export interface RecorteDescoberta {
  /** Coordenações do escopo "escritório": tarefas e audiências pertencem a elas pela própria coluna. */
  coordenacaoIds?: string[];
  /** Só atividades sem processo vinculado. */
  semProcesso?: boolean;
}

/** Lê uma tabela em páginas de 1000, até o limite. */
async function lerPaginado(montar: () => any): Promise<{ linhas: any[]; cortou: boolean }> {
  const linhas: any[] = [];
  for (let de = 0; de < LIMITE_LINHAS; de += 1000) {
    const { data, error } = await montar().range(de, de + 999);
    if (error) throw error;
    linhas.push(...(data ?? []));
    if ((data?.length ?? 0) < 1000) return { linhas, cortou: false };
  }
  return { linhas, cortou: true };
}

/** Dias da agenda em que estão as atividades da data-base, fatal ou cadastro escolhidos. */
async function diasNaAgenda(
  referencia: ReferenciaDiaLista,
  dia: string,
  criadoPor?: string,
  recorte: RecorteDescoberta = {},
): Promise<{ dias: string[]; cortou: boolean }> {
  if (referencia === "todas") {
    const resultados = await Promise.all(
      REFERENCIAS_DIA_INDIVIDUAIS.map((r) => diasNaAgenda(r, dia, criadoPor, recorte)),
    );
    return {
      dias: [...new Set(resultados.flatMap((r) => r.dias))],
      cortou: resultados.some((r) => r.cortou),
    };
  }
  if (referencia === "limite") return { dias: [dia], cortou: false };
  const { inicioIso, fimIso } = janelaBrtDoDia(dia);
  const dias: string[] = [];
  let cortou = false;
  const coords = recorte.coordenacaoIds?.length ? recorte.coordenacaoIds : null;
  // Sem vínculo de processo é condição necessária de "Sem processo"; a regra
  // completa (número gravado) continua sendo conferida no item lido.
  const recortar = (q: any, porCoordenacao: boolean) => {
    if (recorte.semProcesso) q = q.is("processo_id", null);
    if (porCoordenacao && coords) q = q.in("coordenacao_id", coords);
    return q;
  };

  const tarefas = await lerPaginado(() => {
    let q: any = supabase.from("tarefas").select("data_vencimento,data_fatal,created_at").order("id");
    if (referencia === "base") q = q.eq("data_base", dia);
    else if (referencia === "fatal") q = q.eq("data_fatal", dia);
    else q = q.gte("created_at", inicioIso).lt("created_at", fimIso);
    if (criadoPor) q = q.eq("criado_por", criadoPor);
    return recortar(q, true);
  });
  cortou ||= tarefas.cortou;
  for (const t of tarefas.linhas) dias.push(String(t.data_vencimento ?? t.data_fatal ?? diaBrt(t.created_at)).slice(0, 10));

  if (referencia === "cadastro") {
    const eventos = await lerPaginado(() => {
      let q: any = supabase.from("eventos_agenda").select("data_inicio").order("id")
        .gte("created_at", inicioIso).lt("created_at", fimIso);
      if (criadoPor) q = q.eq("criado_por", criadoPor);
      // Eventos entram na agenda também pela coordenação do processo: sem recorte por coordenação.
      return recortar(q, false);
    });
    const audiencias = await lerPaginado(() => {
      let q: any = supabase.from("audiencias_detectadas").select("data_audiencia").order("id")
        .gte("created_at", inicioIso).lt("created_at", fimIso);
      if (criadoPor) q = q.eq("criado_por", criadoPor);
      return recortar(q, true);
    });
    cortou ||= eventos.cortou || audiencias.cortou;
    for (const e of eventos.linhas) if (e.data_inicio) dias.push(diaBrt(e.data_inicio));
    for (const a of audiencias.linhas) if (a.data_audiencia) dias.push(diaBrt(a.data_audiencia));
  }
  return { dias, cortou };
}

/**
 * Atividades do dia escolhido pela referência (limite, fatal, data-base ou cadastro),
 * no mesmo escopo e com as mesmas permissões da agenda. `parcial` avisa quando o
 * volume passou do limite e a lista pode não estar completa.
 */
export async function buscarItensDoDiaPorReferencia(p: {
  referencia: ReferenciaDiaLista;
  dia: string;
  filtros: AgendaUnificadaFilters;
  userId: string | undefined;
  somenteCriadoPor?: string;
  /** Liga o recorte "Sem processo" já na descoberta dos dias. */
  semProcesso?: boolean;
  /** Intervalo que a tela já tem carregado com o mesmo escopo: esses dias não são lidos de novo. */
  jaCarregado?: { inicio: string; fim: string } | null;
}): Promise<{ itens: ItemAgendaUnificado[]; parcial: boolean }> {
  if (!p.userId) return { itens: [], parcial: false };
  const { dias, cortou } = await diasNaAgenda(p.referencia, p.dia, p.somenteCriadoPor, {
    coordenacaoIds: coordenacoesDaDescoberta(p.filtros, p.userId),
    semProcesso: p.semProcesso,
  });
  let parcial = cortou;
  const janelas = agruparDiasEmJanelas(diasForaDoIntervalo(dias, p.jaCarregado), MAX_JANELAS);
  const lidas = await leiturasAgendaEmParalelo(
    janelas.map((janela) => async () => {
      const filtros: AgendaUnificadaFilters = {
        ...p.filtros,
        dataInicio: new Date(`${janela.inicio}T00:00:00`),
        dataFim: new Date(`${janela.fim}T23:59:59`),
      };
      delete (filtros as any).enabled;
      delete (filtros as any).persistir;
      const achados: ItemAgendaUnificado[] = [];
      let pagina = 0;
      for (; pagina < PAGINAS_POR_JANELA; pagina++) {
        const linhas = await fetchAgendaPage(filtros, pagina, p.userId);
        for (const it of linhas) {
          if (!itemCaiNoDia(it, p.dia, false, p.referencia)) continue;
          if (p.somenteCriadoPor && String((it as any).criado_por ?? "") !== p.somenteCriadoPor) continue;
          achados.push(it);
        }
        if (proximaPaginaAgenda(linhas as any, pagina + 1) === undefined) break;
      }
      return { achados, cheia: pagina >= PAGINAS_POR_JANELA };
    }),
    JANELAS_SIMULTANEAS,
  );
  const vistos = new Set<string>();
  const itens: ItemAgendaUnificado[] = [];
  for (const { achados, cheia } of lidas) {
    if (cheia) parcial = true;
    for (const it of achados) {
      // Fora da data limite, uma série recorrente conta como um registro só.
      const chave = chaveItemDiaReferencia(it, p.referencia);
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      itens.push(it);
    }
  }
  return { itens, parcial };
}
