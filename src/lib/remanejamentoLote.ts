/**
 * Regras do Remanejamento em lote: conferência "de → para" antes de gravar e
 * desfazer do último lote. Ficam fora da tela para serem testadas sozinhas.
 */

export interface MudancaLote {
  key: string;
  titulo: string;
  processo: string | null;
  /** Dia atual (yyyy-MM-dd) do campo principal; null quando o item não tem data. */
  de: string | null;
  /** Dia novo (yyyy-MM-dd). */
  para: string;
  /** A data deste item já foi alterada hoje (antes deste lote). */
  alteradoHoje?: boolean;
}

export interface GrupoDePara {
  de: string | null;
  para: string;
  itens: MudancaLote[];
  alteradosHoje: number;
}

/** Agrupa as mudanças por "de → para", ordenadas pela data de origem e depois pela de destino. */
export function agruparDePara(mudancas: MudancaLote[]): GrupoDePara[] {
  const mapa = new Map<string, GrupoDePara>();
  for (const m of mudancas) {
    if (m.de === m.para) continue; // nada muda neste item
    const chave = `${m.de ?? ""}>${m.para}`;
    const g = mapa.get(chave) ?? { de: m.de, para: m.para, itens: [], alteradosHoje: 0 };
    g.itens.push(m);
    if (m.alteradoHoje) g.alteradosHoje++;
    mapa.set(chave, g);
  }
  return Array.from(mapa.values()).sort(
    (a, b) => (a.de ?? "").localeCompare(b.de ?? "") || a.para.localeCompare(b.para),
  );
}

export interface EntradaLote {
  id: string;
  tabela: string;
  titulo: string;
  /** Valores dos campos de data antes do lote. */
  anteriores: Record<string, string | null>;
  /** Valores gravados pelo lote. */
  gravadas: Record<string, string>;
}

const mesmoValor = (a: string | null | undefined, b: string | null | undefined) => {
  if (!a || !b) return (a ?? null) === (b ?? null);
  if (a.length > 10 && b.length > 10) return new Date(a).getTime() === new Date(b).getTime();
  return a.slice(0, 10) === b.slice(0, 10);
};

/**
 * Separa o que pode voltar à data anterior: só os itens que continuam exatamente
 * com as datas gravadas pelo lote. Item alterado depois (ou não encontrado) fica de fora.
 */
export function planoDesfazerLote(
  lote: EntradaLote[],
  atuais: Record<string, Record<string, string | null> | undefined>,
): { desfazer: EntradaLote[]; ignorados: EntradaLote[] } {
  const desfazer: EntradaLote[] = [];
  const ignorados: EntradaLote[] = [];
  for (const e of lote) {
    const atual = atuais[e.id];
    const intacto = !!atual && Object.entries(e.gravadas).every(([campo, v]) => mesmoValor(atual[campo], v));
    (intacto && Object.keys(e.gravadas).length ? desfazer : ignorados).push(e);
  }
  return { desfazer, ignorados };
}
