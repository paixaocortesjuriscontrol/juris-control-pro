// Regras puras da comparação diária Kurier × Coordenação Teste (sem acesso a dados).

export type TotaisComparacao = {
  kurier: number;
  id: number;
  id_outro: number;
  aprox_conf: number;
  aprox_nao: number;
  fora: number;
  nao_consta: number;
  nao_capturada: number;
  teste: number;
  teste_sem_kurier: number;
  teste_mesmo_processo: number;
};

export const CAMPOS_TOTAIS: (keyof TotaisComparacao)[] = [
  "kurier", "id", "id_outro", "aprox_conf", "aprox_nao", "fora", "nao_consta", "nao_capturada",
  "teste", "teste_sem_kurier", "teste_mesmo_processo",
];

export type LinhaTermo = Partial<TotaisComparacao> & { termo: string };
export type LinhaTribunal = Partial<TotaisComparacao> & { tribunal: string };

export type DiaComparacao = {
  data: string;
  totais: Partial<TotaisComparacao>;
  por_termo: LinhaTermo[];
  por_tribunal: LinhaTribunal[];
  outro_termo: { termo_kurier: string; termo_teste: string; registros: number }[];
  sem_base: { termo: string; kurier: number }[];
  origem: string;
  atualizado_em: string;
};

export type ItemComparacao = {
  id: string;
  data: string;
  lado: "kurier" | "teste";
  termo: string | null;
  tribunal: string | null;
  processo: string | null;
  id_djen: string | null;
  id_kurier: string | null;
  id_djen_candidato: string | null;
  categoria: string;
  motivo: string | null;
  acao_sugerida: string | null;
  logins: string | null;
  entregue_em: string | null;
  onde_termo: string | null;
  trecho: string | null;
  tipo_publicacao: string | null;
  termo_relacionado: string | null;
  conferencia_manual: string | null;
  observacao: string | null;
  conferido_em: string | null;
};

export const CATEGORIAS: Record<string, { rotulo: string; tom: "ok" | "alerta" | "perda" | "neutro" }> = {
  nao_capturada: { rotulo: "Ainda não capturada", tom: "perda" },
  aproximado_nao_confirmado: { rotulo: "Aproximado não confirmado", tom: "perda" },
  aproximado_confirmado: { rotulo: "Mesmo conteúdo, outro ID", tom: "ok" },
  fora_djen: { rotulo: "Fonte fora do DJEN", tom: "alerta" },
  termo_nao_consta: { rotulo: "Termo não consta da publicação", tom: "alerta" },
  teste_mesmo_processo: { rotulo: "Kurier tem o mesmo processo", tom: "neutro" },
  teste_exclusiva: { rotulo: "Exclusiva da Teste", tom: "ok" },
};

export const rotuloCategoria = (c: string) => CATEGORIAS[c]?.rotulo ?? c;

/** Marcações da conferência manual. `efeito` diz como a marcação muda a conta das perdas. */
export const MARCAS_CONFERENCIA: { valor: string; rotulo: string; efeito: "descarta" | "confirma" | "mantem" }[] = [
  { valor: "ruido_kurier", rotulo: "Ruído do Kurier", efeito: "descarta" },
  { valor: "sem_interesse", rotulo: "Sem interesse para o escritório", efeito: "descarta" },
  { valor: "mesma_publicacao", rotulo: "Confirmado: mesma publicação", efeito: "confirma" },
  { valor: "perda_confirmada", rotulo: "Perda confirmada", efeito: "mantem" },
];

export const rotuloMarca = (v: string | null | undefined) =>
  MARCAS_CONFERENCIA.find((m) => m.valor === v)?.rotulo ?? "";

const CATEGORIAS_DE_PERDA = new Set(["nao_capturada", "aproximado_nao_confirmado"]);

const efeitoDaMarca = (v: string | null | undefined) => MARCAS_CONFERENCIA.find((m) => m.valor === v)?.efeito ?? "mantem";

/** Perda real: o termo consta e a Teste não capturou, sem conferência manual que a afaste. */
export function ehPerdaReal(item: Pick<ItemComparacao, "lado" | "categoria" | "conferencia_manual">): boolean {
  return item.lado === "kurier" && CATEGORIAS_DE_PERDA.has(item.categoria) && efeitoDaMarca(item.conferencia_manual) === "mantem";
}

export type AjustesManuais = { descartadas: number; confirmadas: number };

/** Conta o que a conferência manual tirou da base (ruído/sem interesse) ou confirmou como capturado. */
export function ajustesManuais(itens: Pick<ItemComparacao, "lado" | "categoria" | "conferencia_manual">[]): AjustesManuais {
  const aj = { descartadas: 0, confirmadas: 0 };
  for (const i of itens) {
    if (i.lado !== "kurier" || !CATEGORIAS_DE_PERDA.has(i.categoria)) continue;
    const e = efeitoDaMarca(i.conferencia_manual);
    if (e === "descarta") aj.descartadas += 1;
    else if (e === "confirma") aj.confirmadas += 1;
  }
  return aj;
}

export function somarTotais(lista: Partial<TotaisComparacao>[]): TotaisComparacao {
  const t = Object.fromEntries(CAMPOS_TOTAIS.map((c) => [c, 0])) as TotaisComparacao;
  for (const l of lista) for (const c of CAMPOS_TOTAIS) t[c] += Number(l?.[c] ?? 0);
  return t;
}

/** Soma as linhas por termo ou por tribunal de vários dias. */
export function agrupar<T extends Partial<TotaisComparacao>>(linhas: T[], chave: keyof T): (TotaisComparacao & { nome: string })[] {
  const m = new Map<string, Partial<TotaisComparacao>[]>();
  for (const l of linhas) {
    const nome = String(l[chave] ?? "");
    m.set(nome, [...(m.get(nome) ?? []), l]);
  }
  return Array.from(m.entries())
    .map(([nome, ls]) => ({ nome, ...somarTotais(ls) }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export function agruparOutroTermo(dias: Pick<DiaComparacao, "outro_termo">[]) {
  const m = new Map<string, { termo_kurier: string; termo_teste: string; registros: number }>();
  for (const d of dias) {
    for (const o of d.outro_termo ?? []) {
      const k = `${o.termo_kurier}|${o.termo_teste}`;
      const atual = m.get(k) ?? { termo_kurier: o.termo_kurier, termo_teste: o.termo_teste, registros: 0 };
      atual.registros += Number(o.registros ?? 0);
      m.set(k, atual);
    }
  }
  return Array.from(m.values()).sort((a, b) => b.registros - a.registros);
}

export type Indicadores = {
  capturadas: number;
  perdas: number;
  baseAlcancavel: number;
  coberturaTotal: number | null;
  coberturaAlcancavel: number | null;
};

/**
 * Mesma conta da planilha: a cobertura alcançável desconta fontes fora do DJEN,
 * publicações sem o termo e o que a conferência manual marcou como ruído.
 */
export function indicadores(t: TotaisComparacao, aj: AjustesManuais = { descartadas: 0, confirmadas: 0 }): Indicadores {
  const capturadas = t.id + t.id_outro + t.aprox_conf + aj.confirmadas;
  const perdas = Math.max(0, t.nao_capturada + t.aprox_nao - aj.confirmadas - aj.descartadas);
  const baseAlcancavel = Math.max(0, t.kurier - t.fora - t.nao_consta - aj.descartadas);
  return {
    capturadas,
    perdas,
    baseAlcancavel,
    coberturaTotal: t.kurier > 0 ? capturadas / t.kurier : null,
    coberturaAlcancavel: baseAlcancavel > 0 ? (baseAlcancavel - perdas) / baseAlcancavel : null,
  };
}

export const percentual = (v: number | null) => (v == null ? "—" : `${(v * 100).toFixed(1).replace(".", ",")}%`);

// ---------- Datas (sempre no calendário de Brasília, em AAAA-MM-DD) ----------

export function hojeBrasilia(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
}

const paraUtc = (iso: string) => new Date(`${iso}T12:00:00Z`);
const deUtc = (d: Date) => d.toISOString().slice(0, 10);

export function somarDias(iso: string, dias: number): string {
  const d = paraUtc(iso);
  d.setUTCDate(d.getUTCDate() + dias);
  return deUtc(d);
}

export function ehDiaUtil(iso: string): boolean {
  const dia = paraUtc(iso).getUTCDay();
  return dia >= 1 && dia <= 5;
}

/** Os últimos `n` dias de segunda a sexta até `ate`, em ordem crescente. */
export function ultimosDiasUteis(ate: string, n: number): string[] {
  const dias: string[] = [];
  for (let d = ate; dias.length < n; d = somarDias(d, -1)) if (ehDiaUtil(d)) dias.unshift(d);
  return dias;
}

export function dataBr(iso: string | null | undefined): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "—";
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

/** Divide o período em fatias de até `tamanho` dias, porque cada atualização aceita no máximo 7. */
export function fatiarPeriodo(de: string, ate: string, tamanho = 7): { de: string; ate: string }[] {
  const fatias: { de: string; ate: string }[] = [];
  for (let ini = de; ini <= ate; ini = somarDias(ini, tamanho)) {
    const fim = somarDias(ini, tamanho - 1);
    fatias.push({ de: ini, ate: fim > ate ? ate : fim });
  }
  return fatias;
}

// ---------- Veredito: o que pode sair do Kurier ----------

export type SituacaoVeredito = "pode_sair" | "em_observacao" | "ainda_nao" | "sem_base" | "pouco_movimento";

export const ROTULO_VEREDITO: Record<SituacaoVeredito, string> = {
  pode_sair: "Pode sair",
  em_observacao: "Em observação",
  ainda_nao: "Ainda não",
  sem_base: "Sem base",
  pouco_movimento: "Pouco movimento — aguardar",
};

export type DiaTermo = { data: string; kurier: number; perdas: number; fora: number; nao_consta: number };

export type Veredito = {
  termo: string;
  situacao: SituacaoVeredito;
  diasObservados: number;
  diasSemPerda: number;
  perdasNaJanela: number;
  ultimaPerda: string | null;
  kurier: number;
  fora: number;
  nao_consta: number;
  leitura: string;
};

/**
 * Um termo pode sair do Kurier depois de `diasParaLiberar` dias úteis seguidos sem perda real.
 * `dias` traz só dias úteis comparados, em ordem crescente.
 */
export function vereditoTermo(termo: string, dias: DiaTermo[], diasParaLiberar: number, minimoPublicacoes = 20): Veredito {
  const n = Math.max(1, Math.floor(diasParaLiberar));
  const janela = dias.slice(-n);
  let diasSemPerda = 0;
  for (let i = dias.length - 1; i >= 0 && dias[i].perdas === 0; i--) diasSemPerda += 1;
  const perdasNaJanela = janela.reduce((s, d) => s + d.perdas, 0);
  const ultimaPerda = [...dias].reverse().find((d) => d.perdas > 0)?.data ?? null;
  const soma = (c: "kurier" | "fora" | "nao_consta") => janela.reduce((s, d) => s + d[c], 0);
  const fora = soma("fora");
  const naoConsta = soma("nao_consta");

  let situacao: SituacaoVeredito;
  let leitura: string;
  if (perdasNaJanela === 0 && soma("kurier") < minimoPublicacoes) {
    situacao = "pouco_movimento";
    leitura = `Só ${soma("kurier")} de ${minimoPublicacoes} publicações do Kurier na janela de ${janela.length} dias úteis. Amostra insuficiente para liberar, mesmo sem perdas.`;
  } else if (diasSemPerda >= n) {
    situacao = "pode_sair";
    leitura = `${n} dias úteis seguidos sem perda real.`;
  } else if (perdasNaJanela > 0) {
    situacao = "ainda_nao";
    leitura = `${perdasNaJanela} publicação(ões) com o termo não capturada(s) nos últimos ${janela.length} dias úteis; última em ${dataBr(ultimaPerda)}.`;
  } else {
    situacao = "em_observacao";
    leitura = `Sem perda real, mas só ${diasSemPerda} de ${n} dias úteis observados.`;
  }
  const ressalvas: string[] = [];
  if (fora > 0) ressalvas.push(`${fora} de diários fora do DJEN`);
  if (naoConsta > 0) ressalvas.push(`${naoConsta} entregues pelo cadastro do processo, sem o termo no texto`);
  if (ressalvas.length) leitura += ` Só o Kurier trouxe: ${ressalvas.join("; ")}.`;

  return {
    termo, situacao, diasObservados: dias.length, diasSemPerda, perdasNaJanela, ultimaPerda,
    kurier: soma("kurier"), fora, nao_consta: naoConsta, leitura,
  };
}

/** Monta o veredito de todos os termos a partir do histórico diário e das diferenças do lado Kurier. */
export function montarVereditos(
  dias: DiaComparacao[],
  itensKurier: Pick<ItemComparacao, "data" | "termo" | "lado" | "categoria" | "conferencia_manual">[],
  diasParaLiberar: number,
  minimoPublicacoes = 20,
): Veredito[] {
  const uteis = dias.filter((d) => ehDiaUtil(d.data)).sort((a, b) => a.data.localeCompare(b.data));
  const perdas = new Map<string, number>();
  for (const i of itensKurier) {
    if (!ehPerdaReal(i)) continue;
    const k = `${i.data}|${i.termo ?? ""}`;
    perdas.set(k, (perdas.get(k) ?? 0) + 1);
  }
  const termos = new Set<string>();
  for (const d of uteis) for (const l of d.por_termo ?? []) termos.add(l.termo);

  const ativos = Array.from(termos).map((termo) =>
    vereditoTermo(
      termo,
      uteis.map((d) => {
        const l = (d.por_termo ?? []).find((x) => x.termo === termo);
        return {
          data: d.data,
          kurier: Number(l?.kurier ?? 0),
          perdas: perdas.get(`${d.data}|${termo}`) ?? 0,
          fora: Number(l?.fora ?? 0),
          nao_consta: Number(l?.nao_consta ?? 0),
        };
      }),
      diasParaLiberar,
      minimoPublicacoes,
    ),
  );

  const semBase = new Map<string, number>();
  for (const d of uteis) for (const s of d.sem_base ?? []) semBase.set(s.termo, (semBase.get(s.termo) ?? 0) + Number(s.kurier ?? 0));
  const desligados: Veredito[] = Array.from(semBase.entries())
    .filter(([termo]) => !termos.has(termo))
    .map(([termo, kurier]) => ({
      termo, situacao: "sem_base" as const, diasObservados: 0, diasSemPerda: 0, perdasNaJanela: 0, ultimaPerda: null,
      kurier, fora: 0, nao_consta: 0,
      leitura: `Termo desligado na Coordenação Teste; o Kurier entregou ${kurier} registro(s) no histórico. Sem comparação possível.`,
    }));

  const ordem: Record<SituacaoVeredito, number> = { ainda_nao: 0, em_observacao: 1, pouco_movimento: 2, pode_sair: 3, sem_base: 4 };
  return [...ativos, ...desligados].sort(
    (a, b) => ordem[a.situacao] - ordem[b.situacao] || a.termo.localeCompare(b.termo, "pt-BR"),
  );
}

/** Diários que só o Kurier entrega (fora do DJEN), com o volume no período. */
export function fontesForaDjen(dias: Pick<DiaComparacao, "por_tribunal">[]): { tribunal: string; registros: number }[] {
  return agrupar(dias.flatMap((d) => d.por_tribunal ?? []), "tribunal")
    .filter((t) => t.fora > 0)
    .map((t) => ({ tribunal: t.nome, registros: t.fora }))
    .sort((a, b) => b.registros - a.registros);
}
