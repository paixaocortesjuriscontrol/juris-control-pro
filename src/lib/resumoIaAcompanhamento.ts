/** Resumo das movimentações com IA no Acompanhamento Especial (regras da tela). */

export type ModoIaAcompanhamento = "por_processo" | "todos";

export const CATEGORIAS_MOVIMENTACAO = [
  "decisao", "intimacao", "transito_em_julgado", "baixa", "prazo", "outra",
] as const;
export type CategoriaMovimentacao = (typeof CATEGORIAS_MOVIMENTACAO)[number];

export const ROTULO_CATEGORIA_MOVIMENTACAO: Record<CategoriaMovimentacao, string> = {
  decisao: "Decisão",
  intimacao: "Intimação",
  transito_em_julgado: "Trânsito em julgado",
  baixa: "Baixa",
  prazo: "Prazo",
  outra: "Outra",
};

export function rotuloCategoria(categoria: string | null | undefined): string | null {
  return (ROTULO_CATEGORIA_MOVIMENTACAO as Record<string, string>)[String(categoria ?? "")] ?? null;
}

/** A IA vale quando a coordenação ligou para todos ou quando o processo foi escolhido. */
export function iaValeNoProcesso(modo: string | null | undefined, opcaoProcesso: unknown): boolean {
  return modo === "todos" || opcaoProcesso === true;
}

/** Na forma "todos" a opção do processo fica travada: quem decide é a coordenação. */
export function opcaoProcessoTravada(modo: string | null | undefined): boolean {
  return modo === "todos";
}

export type ResultadoSaneamento = {
  processo_id?: string;
  numero?: string | null;
  novos?: number | null;
  skipped?: string | null;
  erro?: string | null;
  falha?: string | null;
  ia?: { categorias?: Record<string, number>; erro?: string | null } | null;
  /** Andamentos que a Judit devolveu para este processo (novos ou já conhecidos). */
  total_steps?: number | null;
  /** Efeito da sincronização no cadastro: partes, andamentos, campos e divergências. */
  sync?: {
    campos_preenchidos?: number | null;
    partes?: number | null;
    andamentos?: number | null;
    divergencias?: number | null;
  } | null;
};

export type RelatorioSaneamento = {
  consultados: number;
  comNovidade: number;
  novidades: number;
  semDados: number;
  falhas: number;
  aproveitados: number;
  naoConsultados: number;
  categorias: Record<string, number>;
  resumosPendentes: number;
  /** Total de andamentos que a Judit mostrou, novos ou já conhecidos. */
  movimentacoesVistas: number;
  /** Campos do cadastro que divergem do que a Judit encontrou. */
  divergencias: number;
  partesAtualizadas: number;
  andamentosSincronizados: number;
  camposPreenchidos: number;
};

/** Soma o que cada lote devolveu no relatório final da rodada. */
export function montarRelatorioSaneamento(resultados: ResultadoSaneamento[]): RelatorioSaneamento {
  const rel: RelatorioSaneamento = {
    consultados: 0, comNovidade: 0, novidades: 0, semDados: 0, falhas: 0, aproveitados: 0, naoConsultados: 0,
    categorias: {}, resumosPendentes: 0,
    movimentacoesVistas: 0, divergencias: 0, partesAtualizadas: 0, andamentosSincronizados: 0, camposPreenchidos: 0,
  };
  for (const r of resultados) {
    if (r.skipped) {
      // Só "consulta-em-andamento" foi de fato consultado por outra pessoa; o resto não foi consultado.
      if (r.skipped === "consulta-em-andamento") rel.aproveitados++; else rel.naoConsultados++;
      continue;
    }
    if (r.erro) {
      if (r.falha === "sem_dados") rel.semDados++; else rel.falhas++;
      continue;
    }
    rel.consultados++;
    // A Judit respondeu: conta o que ela mostrou, mesmo quando nada era novidade.
    rel.movimentacoesVistas += Number(r.total_steps ?? 0);
    rel.divergencias += Number(r.sync?.divergencias ?? 0);
    rel.partesAtualizadas += Number(r.sync?.partes ?? 0);
    rel.andamentosSincronizados += Number(r.sync?.andamentos ?? 0);
    rel.camposPreenchidos += Number(r.sync?.campos_preenchidos ?? 0);
    const n = Number(r.novos ?? 0);
    if (n > 0) { rel.comNovidade++; rel.novidades += n; }
    for (const [k, v] of Object.entries(r.ia?.categorias ?? {})) {
      rel.categorias[k] = (rel.categorias[k] ?? 0) + Number(v || 0);
    }
    if (r.ia?.erro) rel.resumosPendentes++;
  }
  return rel;
}

/** Lotes pequenos: o servidor consulta no máximo 4 processos por chamada. */
export const TAMANHO_LOTE_SANEAMENTO = 4;

export function dividirEmLotes<T>(itens: T[], tamanho = TAMANHO_LOTE_SANEAMENTO): T[][] {
  const lotes: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) lotes.push(itens.slice(i, i + tamanho));
  return lotes;
}
