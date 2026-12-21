import { supabase } from "@/integrations/supabase/client";
import { fetchAgendaPage, type AgendaUnificadaFilters, type ItemAgendaUnificado } from "@/hooks/useAgendaUnificada";
import { proximaPaginaAgenda } from "@/lib/agendaPaginacao";
import { agruparDiasEmJanelas } from "@/lib/listaDiaReferencia";
import { itemCasaNumeroBusca, padroesNumeroNoTexto } from "@/lib/numerosBuscaItem";
import { diaBrt } from "@/utils/date";

const PAGINAS_POR_JANELA = 30;

/**
 * Atividades SEM processo ligado que trazem o número no título, na descrição ou
 * nas observações. Descobre em que dias elas estão na agenda e lê só esses dias
 * por `fetchAgendaPage`, para valer o mesmo escopo e as mesmas permissões.
 */
export async function buscarItensSemProcessoPorNumero(p: {
  digitos: string;
  filtros: AgendaUnificadaFilters;
  userId: string | undefined;
}): Promise<ItemAgendaUnificado[]> {
  const padroes = padroesNumeroNoTexto(p.digitos);
  if (!p.userId || padroes.length === 0) return [];
  const condicoes = padroes.flatMap((t) =>
    ["titulo", "descricao", "observacoes"].map((campo) => `${campo}.ilike."*${t}*"`),
  );
  const { data, error } = await supabase
    .from("tarefas")
    .select("data_vencimento,data_fatal,created_at")
    .is("processo_id", null)
    .or(condicoes.join(","))
    .limit(200);
  if (error) throw error;
  const dias = (data ?? []).map((t: any) =>
    String(t.data_vencimento ?? t.data_fatal ?? diaBrt(t.created_at)).slice(0, 10),
  );

  const vistos = new Set<string>();
  const itens: ItemAgendaUnificado[] = [];
  for (const janela of agruparDiasEmJanelas(dias)) {
    const filtros: any = {
      ...p.filtros,
      dataInicio: new Date(`${janela.inicio}T00:00:00`),
      dataFim: new Date(`${janela.fim}T23:59:59`),
    };
    delete filtros.enabled;
    delete filtros.persistir;
    delete filtros.processoIds;
    delete filtros.processoNumeroDigits;
    for (let pagina = 0; pagina < PAGINAS_POR_JANELA; pagina++) {
      const linhas = await fetchAgendaPage(filtros, pagina, p.userId);
      for (const it of linhas) {
        if ((it as any).processo_id || (it as any).processo?.id) continue;
        if (!itemCasaNumeroBusca(it, p.digitos)) continue;
        const chave = `${it.origem}:${it.id}`;
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        itens.push(it);
      }
      if (proximaPaginaAgenda(linhas as any, pagina + 1) === undefined) break;
    }
  }
  return itens;
}
