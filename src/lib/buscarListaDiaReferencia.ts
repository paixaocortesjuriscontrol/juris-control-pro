import { supabase } from "@/integrations/supabase/client";
import { fetchAgendaPage, type AgendaUnificadaFilters, type ItemAgendaUnificado } from "@/hooks/useAgendaUnificada";
import { proximaPaginaAgenda } from "@/lib/agendaPaginacao";
import { chaveItemDiaReferencia, itemCaiNoDia, REFERENCIAS_DIA_INDIVIDUAIS, type ReferenciaDiaLista } from "@/lib/atividadesDaAgenda";
import { agruparDiasEmJanelas, janelaBrtDoDia } from "@/lib/listaDiaReferencia";
import { diaBrt } from "@/utils/date";

const LIMITE_LINHAS = 3000;
const PAGINAS_POR_JANELA = 30;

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
): Promise<{ dias: string[]; cortou: boolean }> {
  if (referencia === "todas") {
    const resultados = await Promise.all(
      REFERENCIAS_DIA_INDIVIDUAIS.map((r) => diasNaAgenda(r, dia, criadoPor)),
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

  const tarefas = await lerPaginado(() => {
    let q: any = supabase.from("tarefas").select("data_vencimento,data_fatal,created_at").order("id");
    if (referencia === "base") q = q.eq("data_base", dia);
    else if (referencia === "fatal") q = q.eq("data_fatal", dia);
    else q = q.gte("created_at", inicioIso).lt("created_at", fimIso);
    if (criadoPor) q = q.eq("criado_por", criadoPor);
    return q;
  });
  cortou ||= tarefas.cortou;
  for (const t of tarefas.linhas) dias.push(String(t.data_vencimento ?? t.data_fatal ?? diaBrt(t.created_at)).slice(0, 10));

  if (referencia === "cadastro") {
    const eventos = await lerPaginado(() => {
      let q: any = supabase.from("eventos_agenda").select("data_inicio").order("id")
        .gte("created_at", inicioIso).lt("created_at", fimIso);
      if (criadoPor) q = q.eq("criado_por", criadoPor);
      return q;
    });
    const audiencias = await lerPaginado(() => {
      let q: any = supabase.from("audiencias_detectadas").select("data_audiencia").order("id")
        .gte("created_at", inicioIso).lt("created_at", fimIso);
      if (criadoPor) q = q.eq("criado_por", criadoPor);
      return q;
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
}): Promise<{ itens: ItemAgendaUnificado[]; parcial: boolean }> {
  if (!p.userId) return { itens: [], parcial: false };
  const { dias, cortou } = await diasNaAgenda(p.referencia, p.dia, p.somenteCriadoPor);
  let parcial = cortou;
  const vistos = new Set<string>();
  const itens: ItemAgendaUnificado[] = [];
  for (const janela of agruparDiasEmJanelas(dias)) {
    const filtros: AgendaUnificadaFilters = {
      ...p.filtros,
      dataInicio: new Date(`${janela.inicio}T00:00:00`),
      dataFim: new Date(`${janela.fim}T23:59:59`),
    };
    delete (filtros as any).enabled;
    delete (filtros as any).persistir;
    let pagina = 0;
    for (; pagina < PAGINAS_POR_JANELA; pagina++) {
      const linhas = await fetchAgendaPage(filtros, pagina, p.userId);
      for (const it of linhas) {
        if (!itemCaiNoDia(it, p.dia, false, p.referencia)) continue;
        if (p.somenteCriadoPor && String((it as any).criado_por ?? "") !== p.somenteCriadoPor) continue;
        // Fora da data limite, uma série recorrente conta como um registro só.
        const chave = chaveItemDiaReferencia(it, p.referencia);
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        itens.push(it);
      }
      if (proximaPaginaAgenda(linhas as any, pagina + 1) === undefined) break;
    }
    if (pagina >= PAGINAS_POR_JANELA) parcial = true;
  }
  return { itens, parcial };
}
