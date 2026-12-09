import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { buscarPessoasItens, idBaseItem } from "@/lib/pessoasItensExportacao";

export type PessoasItem = { resp: string[]; env: string[] };

/** Fonte (tabela) de um item da agenda ou de uma linha já carregada. */
export function fonteDoItem(i: any): string | null {
  if (!i) return null;
  if (i._fonte) return i._fonte;
  const id = String(i.id ?? "");
  if (id.startsWith("audiencia-det-")) return "audiencias";
  if (id.startsWith("parcela-") || id.startsWith("prazo-tst-")) return null;
  if (i.origem === "tarefa") return "tarefas";
  if (i.origem === "evento") return "eventos";
  return null;
}

export const chavePessoasItem = (i: any) => {
  const f = fonteDoItem(i);
  return f ? `${f}:${idBaseItem(i.id)}` : "";
};

/** Responsáveis e envolvidos atuais de todos os itens visíveis, em lotes. */
export function usePessoasItens(itens: any[], fonteFixa?: string) {
  const lista = useMemo(() => {
    const s = new Set<string>();
    const out: { id: string; _fonte: string }[] = [];
    (itens ?? []).forEach((i) => {
      const f = fonteFixa ?? fonteDoItem(i);
      if (!f) return;
      const id = idBaseItem(i.id);
      const k = `${f}:${id}`;
      if (!id || s.has(k)) return;
      s.add(k);
      out.push({ id, _fonte: f });
    });
    return out.sort((a, b) => (a._fonte + a.id).localeCompare(b._fonte + b.id));
  }, [itens, fonteFixa]);
  const chave = useMemo(() => lista.map((l) => `${l._fonte}:${l.id}`).join(","), [lista]);
  const q = useQuery({
    queryKey: ["pessoas-itens", chave],
    enabled: lista.length > 0,
    staleTime: 60_000,
    queryFn: () => buscarPessoasItens(lista),
  });
  return (i: any): PessoasItem | undefined => {
    const f = fonteFixa ?? fonteDoItem(i);
    return f ? q.data?.get(`${f}:${idBaseItem(i.id)}`) : undefined;
  };
}
