/** Saneamento da carteira: leitura do que o servidor gravou (regras da tela). */

export type SituacaoItemSaneamento =
  | "com_novidade" | "sem_novidade" | "sem_dados" | "falha" | "ja_em_consulta" | "nao_consultado";

export type ItemSaneamento = {
  id: string;
  saneamento_id: string;
  processo_id: string | null;
  numero: string | null;
  partes: string | null;
  situacao: SituacaoItemSaneamento;
  motivo: string | null;
  erro: string | null;
  movimentacoes_vistas: number;
  movimentacoes_novas: number;
  partes_atualizadas: number;
  andamentos_registrados: number;
  campos_preenchidos: number;
  divergencias: number;
  campos_divergentes: string[] | null;
  categorias_ia: Record<string, number> | null;
  resumo_ia_pendente: boolean;
  consultado_em: string | null;
};

export type Saneamento = {
  id: string;
  coordenacao_id: string;
  iniciado_por: string | null;
  iniciado_em: string;
  finalizado_em: string | null;
  status: string;
  updated_at: string;
  total_processos: number;
  consultados: number;
  com_novidade: number;
  movimentacoes_vistas: number;
  movimentacoes_novas: number;
  sem_dados: number;
  falhas: number;
  ja_em_consulta: number;
  nao_consultados: number;
  divergencias: number;
  partes_atualizadas: number;
  andamentos_registrados: number;
  campos_preenchidos: number;
};

export const ROTULO_SITUACAO_ITEM: Record<SituacaoItemSaneamento, string> = {
  com_novidade: "Com novidade",
  sem_novidade: "Sem novidade",
  sem_dados: "Sem dados",
  falha: "Falha",
  ja_em_consulta: "Já em consulta",
  nao_consultado: "Não consultado",
};

/** Nomes dos campos do cadastro, como aparecem na ficha do processo. */
export const ROTULO_CAMPO_PROCESSO: Record<string, string> = {
  tribunal: "Tribunal", orgao_julgador: "Órgão julgador", classe: "Classe", natureza: "Natureza",
  assunto: "Assunto", materia: "Matéria", comarca: "Comarca", vara: "Vara/Câmara", uf: "UF",
  instancia: "Instância", justica: "Justiça", esfera: "Esfera", area: "Área", sistema: "Sistema",
  data_distribuicao: "Data de distribuição", data_citacao: "Data de citação",
  data_recebimento: "Data de recebimento", valor_causa: "Valor da causa", polo_ativo: "Polo ativo",
  polo_passivo: "Polo passivo", reclamante: "Reclamante", reclamados: "Reclamado(s)",
  terceiro_envolvido: "Terceiro envolvido", pedidos: "Pedidos", fase: "Fase",
  segredo_justica: "Segredo de justiça",
};

export function nomesCamposDivergentes(campos: string[] | null | undefined): string[] {
  return (campos ?? []).map((c) => ROTULO_CAMPO_PROCESSO[c] ?? c.replace(/_/g, " "));
}

export type SituacaoSaneamento = "em_andamento" | "interrompido" | "concluido" | "concluido_com_falhas";

export const ROTULO_SITUACAO_SANEAMENTO: Record<SituacaoSaneamento, string> = {
  em_andamento: "Em andamento",
  interrompido: "Interrompido",
  concluido: "Concluído",
  concluido_com_falhas: "Concluído com falhas",
};

/** Sem gravação nova há mais que isso, o saneamento "em andamento" parou (tela fechada, queda de internet). */
export const MINUTOS_SEM_GRAVAR = 3;

export function situacaoSaneamento(
  s: Pick<Saneamento, "status" | "updated_at" | "falhas" | "sem_dados">,
  agora: Date = new Date(),
): SituacaoSaneamento {
  if (s.status === "interrompido") return "interrompido";
  if (s.status === "em_andamento") {
    const parado = agora.getTime() - new Date(s.updated_at).getTime() > MINUTOS_SEM_GRAVAR * 60_000;
    return parado ? "interrompido" : "em_andamento";
  }
  return s.falhas > 0 ? "concluido_com_falhas" : "concluido";
}

/** Só o que ainda não foi consultado volta à fila, e só quando alguém manda continuar. */
export function idsParaContinuar(itens: Pick<ItemSaneamento, "situacao" | "processo_id">[]): string[] {
  return itens.filter((i) => i.situacao === "nao_consultado" && !!i.processo_id).map((i) => i.processo_id as string);
}

const MOTIVOS: Record<string, string> = {
  "sem-cnj": "Processo sem número cadastrado",
  "adiado-tempo": "Não coube no tempo da rodada",
  "consulta-em-andamento": "Consultado há instantes por outra pessoa ou pela rotina",
};

/** Frase curta do que aconteceu com o processo, para a tela e a planilha. */
export function resultadoDoItem(i: ItemSaneamento): string {
  if (i.situacao === "nao_consultado") return i.motivo ? MOTIVOS[i.motivo] ?? "Não consultado" : "Aguardando consulta";
  if (i.situacao === "ja_em_consulta") return MOTIVOS["consulta-em-andamento"];
  if (i.situacao === "sem_dados") return i.erro || "A Judit não devolveu dados deste processo";
  if (i.situacao === "falha") return i.erro || "A consulta falhou";
  const partes: string[] = [
    i.movimentacoes_novas > 0
      ? `${i.movimentacoes_novas} movimentação(ões) nova(s) de ${i.movimentacoes_vistas}`
      : `${i.movimentacoes_vistas} movimentação(ões), nenhuma nova`,
  ];
  if (i.partes_atualizadas > 0) partes.push(`${i.partes_atualizadas} parte(s) atualizadas`);
  if (i.andamentos_registrados > 0) partes.push(`${i.andamentos_registrados} andamento(s) registrados`);
  if (i.campos_preenchidos > 0) partes.push(`${i.campos_preenchidos} campo(s) vazio(s) preenchidos`);
  if (i.resumo_ia_pendente) partes.push("resumo com IA pendente");
  return partes.join(" · ");
}

export function dataHoraBrasilia(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const data = d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const hora = d.toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
  return `${data} ${hora}`;
}
