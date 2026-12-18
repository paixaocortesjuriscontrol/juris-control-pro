/** Saneamento da carteira: como cada resposta da rotina vira a linha gravada do processo. */

export type SituacaoItemSaneamento =
  | "com_novidade" | "sem_novidade" | "sem_dados" | "falha" | "ja_em_consulta" | "nao_consultado";

export type ItemSaneamentoGravado = {
  situacao: SituacaoItemSaneamento;
  motivo: string | null;
  erro: string | null;
  movimentacoes_vistas: number;
  movimentacoes_novas: number;
  partes_atualizadas: number;
  andamentos_registrados: number;
  campos_preenchidos: number;
  divergencias: number;
  campos_divergentes: string[];
  categorias_ia: Record<string, number> | null;
  resumo_ia_pendente: boolean;
};

const num = (v: unknown) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/** Resultado de um processo → o que fica gravado. Processo sem resposta entra como falha. */
// deno-lint-ignore no-explicit-any
export function itemDoResultado(r: any): ItemSaneamentoGravado {
  const base: ItemSaneamentoGravado = {
    situacao: "falha", motivo: null, erro: null,
    movimentacoes_vistas: 0, movimentacoes_novas: 0, partes_atualizadas: 0, andamentos_registrados: 0,
    campos_preenchidos: 0, divergencias: 0, campos_divergentes: [], categorias_ia: null, resumo_ia_pendente: false,
  };
  if (!r) return { ...base, erro: "Processo fora do Acompanhamento Especial ou sem acesso" };
  // Sem número não há o que consultar: é falha definitiva, não pendência para "Continuar".
  if (r.skipped === "sem-cnj") return { ...base, motivo: "sem-cnj", erro: "Processo sem número cadastrado" };
  if (r.skipped) {
    // Só "consulta-em-andamento" foi consultado por outra pessoa; os demais não foram consultados.
    return {
      ...base,
      situacao: r.skipped === "consulta-em-andamento" ? "ja_em_consulta" : "nao_consultado",
      motivo: String(r.skipped),
    };
  }
  if (r.erro) {
    return { ...base, situacao: r.falha === "sem_dados" ? "sem_dados" : "falha", erro: String(r.erro).slice(0, 500) };
  }
  const novos = num(r.novos);
  const campos = Array.isArray(r.sync?.campos_divergentes) ? r.sync.campos_divergentes.map(String) : [];
  const categorias = r.ia?.categorias && Object.keys(r.ia.categorias).length ? r.ia.categorias : null;
  return {
    ...base,
    situacao: novos > 0 ? "com_novidade" : "sem_novidade",
    movimentacoes_vistas: num(r.total_steps),
    movimentacoes_novas: novos,
    partes_atualizadas: num(r.sync?.partes),
    andamentos_registrados: num(r.sync?.andamentos),
    campos_preenchidos: num(r.sync?.campos_preenchidos),
    divergencias: Math.max(num(r.sync?.divergencias), campos.length),
    campos_divergentes: campos,
    categorias_ia: categorias,
    resumo_ia_pendente: !!r.ia?.erro,
  };
}
