import { ehMarcadorNaoDefinido, ehValorNuloPlanilha } from "./planilhaTstValores";

/**
 * Leitura da planilha de retificação da Distribuição TST (Admin. TST).
 * Cada linha traz o processo e os campos a corrigir: dossiê, equipe, advogado
 * interno, centralizador e pedidos. Célula vazia, "#N/A", "N/D" ou valor
 * inválido não altera nada; um valor preenchido substitui o que está no sistema.
 * Linha com "N/D" no Centralizador fica fora do banco de dados por inteiro.
 */
export type LinhaRetificacao = {
  processo: string;
  digitos: string;
  dossie?: string;
  equipe?: string;
  advogado?: string;
  centralizador?: string;
  pedidos?: string[];
};

export type LeituraRetificacao = {
  linhas: LinhaRetificacao[];
  /** Linhas ignoradas porque o Centralizador trazia "N/D". */
  ndCentralizador: number;
};

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const vazio = (v: string) => ehValorNuloPlanilha(v);
export const dossieValido = (v: string) => /^\d{2}\.\d{2}\.\d{3}\.\d{6,12}\/\d{2}$/.test(v);

function achar(cab: string[], ...nomes: string[]) {
  const alvo = nomes.map(norm);
  return cab.findIndex((c) => alvo.some((a) => norm(c) === a || norm(c).startsWith(a)));
}

/** `linhas` = matriz da aba (primeira linha com "Processo" é o cabeçalho). */
export function lerPlanilhaRetificacaoComResumo(linhas: unknown[][]): LeituraRetificacao {
  const vazioRes = { linhas: [] as LinhaRetificacao[], ndCentralizador: 0 };
  const iCab = linhas.findIndex((r) => (r || []).some((c) => norm(String(c ?? "")) === "processo"));
  if (iCab < 0) return vazioRes;
  const cab = linhas[iCab].map((c) => String(c ?? ""));
  const c = {
    processo: achar(cab, "processo"),
    dossie: achar(cab, "dossie"),
    equipe: achar(cab, "equipe"),
    advogado: achar(cab, "advogado interno", "advogados internos"),
    centralizador: achar(cab, "centralizador"),
    pedidos: achar(cab, "pedidos"),
  };
  const out: LinhaRetificacao[] = [];
  let ndCentralizador = 0;
  for (const r of linhas.slice(iCab + 1)) {
    const v = (i: number) => (i < 0 ? "" : String(r?.[i] ?? "").replace(/^'/, "").trim());
    const digitos = v(c.processo).replace(/\D/g, "");
    if (digitos.length !== 20) continue;
    // "N/D" no Centralizador: o processo não entra no banco de dados.
    if (ehMarcadorNaoDefinido(v(c.centralizador))) {
      ndCentralizador++;
      continue;
    }
    const l: LinhaRetificacao = { processo: v(c.processo), digitos };
    const dossie = v(c.dossie);
    if (dossieValido(dossie)) l.dossie = dossie;
    for (const k of ["equipe", "advogado", "centralizador"] as const) {
      const x = v(c[k]);
      if (!vazio(x)) l[k] = x;
    }
    const ped = v(c.pedidos);
    if (!vazio(ped)) {
      const vistos = new Map<string, string>();
      for (const p of ped.split("|").map((x) => x.trim())) if (p && !vazio(p) && !vistos.has(norm(p))) vistos.set(norm(p), p);
      const lista = [...vistos.values()];
      if (lista.length) l.pedidos = lista;
    }
    if (l.dossie || l.equipe || l.advogado || l.centralizador || l.pedidos) out.push(l);
  }
  return { linhas: out, ndCentralizador };
}

export function lerPlanilhaRetificacao(linhas: unknown[][]): LinhaRetificacao[] {
  return lerPlanilhaRetificacaoComResumo(linhas).linhas;
}
