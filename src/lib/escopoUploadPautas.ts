import type { ModeloEquipe } from "./planilhaPautas";

/** A atualização por arquivo nunca remove linhas de outra equipe/coordenação ou do DJEN. */
/** Na planilha geral, cada arquivo é de um ano: só as semanas desses anos são substituídas. */
export function escopoUploadPautas(query: { eq: (campo: string, valor: string) => any }, equipe: ModeloEquipe, coordenacao: string, anos: number[] = []): any {
  let q = query.eq("planilha_equipe", equipe).eq("coordenacao_id", coordenacao).eq("origem", "planilha");
  if (equipe === "geral" && anos.length) q = q.gte("semana_inicio", `${Math.min(...anos) - 1}-12-25`).lte("semana_inicio", `${Math.max(...anos)}-12-31`)
    .or(anos.map((a) => `and(semana_inicio.gte.${a}-01-01,semana_inicio.lte.${a}-12-31)`).join(","));
  return q;
}
