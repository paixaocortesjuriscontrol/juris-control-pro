import type { QueryClient } from "@tanstack/react-query";

/** Máximo de lotes de indicadores consultados ao mesmo tempo por chamada. */
export const LOTES_SIMULTANEOS = 3;

/**
 * O resumo geral só é necessário no Calendário ou quando o filtro depende dele.
 * Lista, Kanban e Equipe já consultam os comentários dos itens que exibem.
 */
export function precisaResumoGeralComentarios(visao: string, filtroComentarios: string): boolean {
  return filtroComentarios !== "todas" || visao === "agenda";
}

/** Só espera uma consulta realmente em andamento; consulta desativada não bloqueia a Lista. */
export function deveAguardarResumoComentarios(filtroComentarios: string, carregando: boolean): boolean {
  return filtroComentarios !== "todas" && carregando;
}

/** Reuses completed batches while the agenda grows; prefix invalidation also refreshes batches. */
export async function consultarIndicadoresEmLotes<T>(
  queryClient: QueryClient,
  prefixo: string,
  escopo: readonly unknown[],
  ids: string[],
  tamanho: number,
  staleTime: number,
  consultar: (lote: string[]) => Promise<T[]>,
): Promise<T[]> {
  const lotes: string[][] = [];
  for (let i = 0; i < ids.length; i += tamanho) lotes.push(ids.slice(i, i + tamanho));
  // Poucos lotes por vez: disparar todos juntos ocupava o banco e travava as outras telas.
  const respostas: T[][] = new Array(lotes.length);
  let proximo = 0;
  const trabalhar = async () => {
    while (proximo < lotes.length) {
      const indice = proximo++;
      const lote = lotes[indice];
      respostas[indice] = await queryClient.fetchQuery({
        queryKey: [prefixo, "lote", ...escopo, lote],
        staleTime,
        queryFn: () => consultar(lote),
      });
    }
  };
  await Promise.all(Array.from({ length: Math.min(LOTES_SIMULTANEOS, lotes.length) }, trabalhar));
  return respostas.flat();
}