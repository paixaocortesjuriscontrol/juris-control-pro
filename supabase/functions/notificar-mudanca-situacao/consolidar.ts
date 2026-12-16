// Um cadastro ou uma baixa gera vários registros na fila no mesmo instante
// (situação, alteração de dados, comentário, inclusão de pessoas). Para a pessoa
// não receber um e-mail por registro, o lote é organizado por item: o registro
// principal é processado primeiro e leva um resumo dos demais; os demais só
// enviam e-mail/WhatsApp a quem ainda não recebeu nada daquele item no lote.

export interface ItemFila {
  id: string;
  tipo_evento: string;
  entidade: string;
  entidade_id: string | null;
  status_anterior?: string | null;
  status_novo?: string | null;
  contexto?: Record<string, unknown> | null;
  created_at: string;
}

/** Menção e cobrança são avisos pessoais: nunca são absorvidos por outro e-mail. */
export function eventoConsolidavel(tipo: string): boolean {
  return tipo !== "mencao" && tipo !== "cobranca";
}

const PRIORIDADE: Record<string, number> = {
  mencao: 0, cobranca: 0, mudanca_situacao: 1, comentario: 2, alteracao: 3, participante_incluido: 4,
};
const prioridade = (tipo: string) => PRIORIDADE[tipo] ?? 3;

function linhaResumo(item: ItemFila, labelSituacao: (s?: string | null) => string): string | null {
  const ctx = (item.contexto ?? {}) as Record<string, unknown>;
  if (item.tipo_evento === "mudanca_situacao") {
    return `Situação: ${labelSituacao(item.status_anterior)} → ${labelSituacao(item.status_novo)}`;
  }
  if (item.tipo_evento === "comentario") {
    const texto = String(ctx.conteudo ?? "").trim();
    return texto ? `Comentário: "${texto.length > 500 ? texto.slice(0, 500) + "…" : texto}"` : "Novo comentário registrado";
  }
  if (item.tipo_evento === "alteracao") {
    return Array.isArray(ctx.campos) && ctx.campos.length ? `Campos alterados: ${ctx.campos.join(", ")}` : "Dados do item alterados";
  }
  return null; // inclusão de pessoa é aviso individual; não entra no resumo
}

export function planejarConsolidacao<T extends ItemFila>(
  itens: T[],
  labelSituacao: (s?: string | null) => string,
): { ordenados: T[]; resumos: Map<string, string[]> } {
  const grupos = new Map<string, T[]>();
  for (const item of itens) {
    const chave = item.entidade_id ? `${item.entidade}|${item.entidade_id}` : `sem-item|${item.id}`;
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave)!.push(item);
  }
  const ordenados: T[] = [];
  const resumos = new Map<string, string[]>();
  const lista = [...grupos.values()].sort((a, b) => a[0].created_at.localeCompare(b[0].created_at));
  for (const grupo of lista) {
    grupo.sort((a, b) => prioridade(a.tipo_evento) - prioridade(b.tipo_evento) || a.created_at.localeCompare(b.created_at));
    ordenados.push(...grupo);
    const principal = grupo.find((g) => eventoConsolidavel(g.tipo_evento));
    if (!principal) continue;
    const linhas: string[] = [];
    for (const outro of grupo) {
      if (outro.id === principal.id || !eventoConsolidavel(outro.tipo_evento)) continue;
      const linha = linhaResumo(outro, labelSituacao);
      if (linha && !linhas.includes(linha)) linhas.push(linha);
    }
    if (linhas.length) resumos.set(principal.id, linhas);
  }
  return { ordenados, resumos };
}
