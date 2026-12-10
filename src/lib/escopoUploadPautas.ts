import type { ModeloEquipe } from "./planilhaPautas";

/** A atualização por arquivo nunca remove linhas de outra equipe/coordenação ou do DJEN. */
export function escopoUploadPautas(query: { eq: (campo: string, valor: string) => any }, equipe: ModeloEquipe, coordenacao: string): any {
  return query.eq("planilha_equipe", equipe).eq("coordenacao_id", coordenacao).eq("origem", "planilha");
}
