import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { CHAVES_ITENS_AGENDA } from "@/lib/invalidarItensAgenda";
import { buscarPessoasItens, idBaseItem } from "@/lib/pessoasItensExportacao";
import { eventoPaiDaParcela } from "@/lib/parcelasAgenda";

export type PessoasItem = { resp: string[]; env: string[] };

/** Fonte (tabela) de um item da agenda ou de uma linha já carregada. */
export function fonteDoItem(i: any): string | null {
  if (!i) return null;
  if (i._fonte) return i._fonte;
  const id = String(i.id ?? "");
  if (id.startsWith("audiencia-det-")) return "audiencias";
  // Parcela não tem pessoas próprias: usa as do cadastro principal (evento).
  if (eventoPaiDaParcela(i)) return "eventos";
  if (id.startsWith("parcela-") || id.startsWith("prazo-tst-")) return null;
  if (i.origem === "tarefa") return "tarefas";
  if (i.origem === "evento") return "eventos";
  return null;
}

/** ID usado para ler as pessoas: o do próprio item ou, na parcela, o do cadastro principal. */
export const idPessoasItem = (i: any) => eventoPaiDaParcela(i) ?? idBaseItem(i?.id);

export const chavePessoasItem = (i: any) => {
  const f = fonteDoItem(i);
  return f ? `${f}:${idPessoasItem(i)}` : "";
};

/**
 * Qualquer tela que salva uma atividade manda recarregar alguma lista de itens.
 * Os nomes de responsáveis/envolvidos recarregam junto, sem depender de cada
 * tela lembrar desta consulta (era a causa da troca demorar a aparecer).
 */
const GATILHOS_PESSOAS = new Set<string>([...CHAVES_ITENS_AGENDA, "minhas-responsabilidades"]);
const clientesAcompanhados = new WeakSet<QueryClient>();
function acompanharAlteracoesDeItens(qc: QueryClient) {
  if (clientesAcompanhados.has(qc)) return;
  clientesAcompanhados.add(qc);
  let espera: ReturnType<typeof setTimeout> | null = null;
  qc.getQueryCache().subscribe((ev: any) => {
    if (ev?.type !== "updated" || ev.action?.type !== "invalidate") return;
    if (!GATILHOS_PESSOAS.has(String(ev.query?.queryKey?.[0]))) return;
    if (espera) clearTimeout(espera);
    espera = setTimeout(() => {
      espera = null;
      void qc.invalidateQueries({ queryKey: ["pessoas-itens"], refetchType: "active" });
    }, 150);
  });
}

/** Responsáveis e envolvidos atuais de todos os itens visíveis, em lotes. */
export function usePessoasItens(itens: any[], fonteFixa?: string) {
  const lista = useMemo(() => {
    const s = new Set<string>();
    const out: { id: string; _fonte: string }[] = [];
    (itens ?? []).forEach((i) => {
      const f = fonteFixa ?? fonteDoItem(i);
      if (!f) return;
      const id = idPessoasItem(i);
      const k = `${f}:${id}`;
      if (!id || s.has(k)) return;
      s.add(k);
      out.push({ id, _fonte: f });
    });
    return out.sort((a, b) => (a._fonte + a.id).localeCompare(b._fonte + b.id));
  }, [itens, fonteFixa]);
  const qc = useQueryClient();
  useEffect(() => { acompanharAlteracoesDeItens(qc); }, [qc]);
  const chave = useMemo(() => lista.map((l) => `${l._fonte}:${l.id}`).join(","), [lista]);
  const q = useQuery({
    queryKey: ["pessoas-itens", chave],
    enabled: lista.length > 0,
    staleTime: 60_000,
    queryFn: () => buscarPessoasItens(lista),
  });
  return (i: any): PessoasItem | undefined => {
    const f = fonteFixa ?? fonteDoItem(i);
    return f ? q.data?.get(`${f}:${idPessoasItem(i)}`) : undefined;
  };
}
