// Modelo "Agenda 2027" das Pautas de Julgamento: colunas, cores e regras da grade.
// Usado pela tela e pela exportação, para as duas nunca divergirem.
import type { PautaTst } from "@/hooks/usePautasTst";

export type AbaPlanilha = "agenda" | "audiencias" | "dispensas";
export type TipoColuna = "data" | "texto";

export interface ColunaPlanilha {
  campo: keyof PautaTst & string;
  titulo: string;
  /** largura em caracteres do Excel */
  largura: number;
  tipo: TipoColuna;
  negrito?: boolean;
  tituloNegrito?: boolean;
  /** cor de fundo padrão da célula (hex sem #) */
  fundo?: string;
  modelo: boolean;
}

export const ABAS: { id: AbaPlanilha; titulo: string; cabecalho: string; alturaLinha: number }[] = [
  { id: "agenda", titulo: "Agenda", cabecalho: "FF0000", alturaLinha: 26.25 },
  { id: "audiencias", titulo: "Audiências", cabecalho: "FF0000", alturaLinha: 22.5 },
  { id: "dispensas", titulo: "Dispensas", cabecalho: "002060", alturaLinha: 50 },
];

export const COR_SEPARADOR = "E06666";
export const PALETA = ["FFFFFF", "D9D9D9", "FF0000", "E06666", "FFFF00", "FFE599", "00B04F", "9FC5E8", "B4A7D6", "002060"];

const m = (campo: ColunaPlanilha["campo"], titulo: string, largura: number, extra: Partial<ColunaPlanilha> = {}): ColunaPlanilha =>
  ({ campo, titulo, largura, tipo: "texto", tituloNegrito: true, modelo: true, ...extra });

const MODELO: Record<AbaPlanilha, ColunaPlanilha[]> = {
  agenda: [
    m("data_publicacao", "PUB", 13.66, { tipo: "data", fundo: "D9D9D9" }),
    m("data_fatal", "FATAL", 14.16, { tipo: "data" }),
    m("dossie", "DOSSIÊ", 25.83),
    m("processo_numero", "PROCESSO", 26.83),
    m("reclamada", "RECLAMADA", 15),
    m("reclamante", "RECLAMANTE", 30.83, { tituloNegrito: false }),
    m("equipe", "EQUIPE", 23, { tituloNegrito: false }),
    m("decisao", "DECISÃO", 18.33, { tituloNegrito: false }),
    m("formulario", "FORMULÁRIO", 20, { negrito: true }),
    m("providencias", "PROVIDÊNCIAS", 23.16, { negrito: true }),
    m("tema", "TEMA", 30.83),
    m("observacoes", "OBSERVAÇÕES", 18),
    m("recolhimentos", "RECOLHIMENTOS", 18),
    m("responsavel_planilha", "RESPONSÁVEL", 16, { negrito: true }),
  ],
  audiencias: [
    m("data_julgamento", "DATA", 11.33, { tipo: "data" }),
    m("horario", "HORÁRIO", 9.16),
    m("dossie", "DOSSIÊ", 25.16),
    m("processo_numero", "PROCESSO", 26),
    m("reclamada", "RÉU", 12.66),
    m("reclamante", "AUTOR", 37.66),
    m("equipe", "EQUIPE", 18.83, { tituloNegrito: false }),
    m("credenciado", "CREDENCIADO", 16, { tituloNegrito: false }),
    m("advogado_interno", "ADVOGADO INTERNO", 20, { tituloNegrito: false }),
  ],
  dispensas: [
    m("data_publicacao", "PUB.", 12.66, { tipo: "data", fundo: "D9D9D9" }),
    m("data_fatal", "PRAZO", 12.66, { tipo: "data", fundo: "D9D9D9" }),
    m("dossie", "DOSSIÊ", 25.16),
    m("processo_numero", "PROCESSO", 42.83),
    m("reclamada", "CLIENTE", 12.66),
    m("reclamante", "RECLAMANTE", 34.33),
    m("equipe", "EQUIPE", 19.66),
    m("natureza", "NATUREZA", 12.66),
    m("situacao_planilha", "SITUAÇÃO", 30.5, { tituloNegrito: false }),
    m("providencias", "PROVIDÊNCIA", 12.66, { tituloNegrito: false, negrito: true }),
  ],
};

const a = (campo: ColunaPlanilha["campo"], titulo: string, largura = 20, tipo: TipoColuna = "texto"): ColunaPlanilha =>
  ({ campo, titulo, largura, tipo, tituloNegrito: true, modelo: false });

/** Colunas que a pauta já tinha, mostradas à direita das colunas do modelo. */
const ATUAIS: ColunaPlanilha[] = [
  a("data_julgamento", "DATA JULGAMENTO", 14, "data"),
  a("horario", "HORÁRIO", 10),
  a("modalidade", "MODALIDADE", 16),
  a("orgao", "ÓRGÃO", 18),
  a("relator", "RELATOR", 22),
  a("advogado_interno", "ADVOGADO INTERNO", 20),
  a("tipo_recurso", "TIPO DE RECURSO", 18),
  a("parte_recorrente", "PARTE RECORRENTE", 20),
  a("decisao", "DECISÃO", 18),
  a("link_acesso", "LINK DE ACESSO", 24),
  a("materia_recurso_reclamante", "MATÉRIA RECURSO RECLAMANTE", 30),
  a("aparelhamento_reclamante", "APARELHAMENTO RECLAMANTE", 22),
  a("chance_exito_reclamante", "CHANCE DE ÊXITO RECLAMANTE", 20),
  a("materia_recurso_banco", "MATÉRIA RECURSO BANCO", 30),
  a("aparelhamento_banco", "APARELHAMENTO BANCO", 22),
  a("chance_exito_banco", "CHANCE DE ÊXITO BANCO", 20),
  a("honra", "HONRA", 14),
  a("sustentacao_oral", "SUSTENTAÇÃO ORAL", 16),
  a("desistencia_recurso", "DESISTÊNCIA DO RECURSO", 18),
  a("midia_negativa", "MÍDIA NEGATIVA", 14),
  a("entrega_memoriais", "ENTREGA DE MEMORIAIS", 18),
  a("solicitacao_providencias_banco", "PROVIDÊNCIAS AO BANCO", 26),
  a("solicitacao_rosa_oliveira", "SOLICITAÇÃO ROSA OLIVEIRA", 26),
  a("comentarios_advogado", "COMENTÁRIOS DO ADVOGADO", 30),
  a("comentarios_advogado_banco", "COMENTÁRIOS ADVOGADO BANCO", 30),
  a("retorno_esclarecimentos", "RETORNO / ESCLARECIMENTOS", 26),
  a("resultado_proxima_sessao", "RESULTADO / PRÓXIMA SESSÃO", 26),
];

/** Modelo de planilha de cada equipe: Dra. Tatiana ("Agenda 2027") ou Dra. Priscila ("PRAZOS 2026"). */
export type ModeloEquipe = "tatiana" | "priscila";
export const MODELOS_EQUIPE: { id: ModeloEquipe; titulo: string }[] = [
  { id: "tatiana", titulo: "Equipe Dra. Tatiana" },
  { id: "priscila", titulo: "Equipe Dra. Priscila" },
];

/** Colunas da aba "PRAZOS 2026" da planilha da equipe da Dra. Priscila (usadas na Agenda). */
const MODELO_PRISCILA_AGENDA: ColunaPlanilha[] = [
  m("data_publicacao", "PUBLIC.", 13.29, { tipo: "data" }),
  m("data_fatal", "FATAL", 13, { tipo: "data" }),
  m("dossie", "DOSSIÊ", 28),
  m("processo_numero", "PROCESSO", 35),
  m("reclamante", "RECLAMANTE", 49.86),
  m("equipe", "EQUIPE", 17.71),
  m("decisao", "DECISÃO", 15.71),
  m("providencias", "PROVIDÊNCIA", 21),
  m("observacoes", "Observações", 20.29),
  m("responsavel_planilha", "Responsável pelo prazo", 18.14),
  m("tema", "Tema", 19.71),
];

export function colunasDaAba(aba: AbaPlanilha, equipe: ModeloEquipe = "tatiana"): ColunaPlanilha[] {
  const modelo = equipe === "priscila" && aba === "agenda" ? MODELO_PRISCILA_AGENDA : MODELO[aba];
  const usados = new Set(modelo.map((c) => c.campo));
  return [...modelo, ...ATUAIS.filter((c) => !usados.has(c.campo))];
}

export function abaDaPauta(p: Pick<PautaTst, "aba_planilha">): AbaPlanilha {
  const v = p.aba_planilha;
  return v === "audiencias" || v === "dispensas" ? v : "agenda";
}

/** Data que agrupa a linha: na Agenda o FATAL (ou a PUB, ou o julgamento), nas Audiências a data. */
export function dataDoGrupo(p: PautaTst, aba: AbaPlanilha): string {
  if (aba === "audiencias") return p.data_julgamento || "";
  if (aba === "dispensas") return p.data_fatal || "";
  return p.data_fatal || (p as any).data_publicacao || p.data_julgamento || "";
}

export type LinhaGrade =
  | { tipo: "dado"; pauta: PautaTst; indice: number }
  | { tipo: "separador"; chave: string }
  | { tipo: "mes"; chave: string; rotulo: string };

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/**
 * Ordena por data e monta as linhas da grade. Agenda: uma linha vazia entre
 * dias diferentes. Audiências: cabeçalho do mês, como no modelo.
 * `ordenar=false` mantém a ordem recebida (quando o usuário ordenou uma coluna).
 */
export function montarLinhas(pautas: PautaTst[], aba: AbaPlanilha, ordenar = true): LinhaGrade[] {
  const lista = ordenar
    ? [...pautas].sort((x, y) => {
        const dx = dataDoGrupo(x, aba) || "9999", dy = dataDoGrupo(y, aba) || "9999";
        return dx.localeCompare(dy) || (x.horario || "").localeCompare(y.horario || "") || (x.processo_numero || "").localeCompare(y.processo_numero || "");
      })
    : pautas;
  const out: LinhaGrade[] = [];
  let anterior: string | null = null;
  let mesAnterior: string | null = null;
  lista.forEach((p, i) => {
    const d = dataDoGrupo(p, aba);
    if (aba === "agenda" && anterior !== null && d !== anterior) out.push({ tipo: "separador", chave: `sep-${i}` });
    if (aba === "audiencias") {
      const mes = d.slice(0, 7);
      if (mes !== mesAnterior) {
        const [y, mm] = mes.split("-");
        out.push({ tipo: "mes", chave: `mes-${mes || "sem"}-${i}`, rotulo: mes ? `${MESES[Number(mm) - 1]}/${y}` : "sem data" });
        mesAnterior = mes;
      }
    }
    anterior = d;
    out.push({ tipo: "dado", pauta: p, indice: i });
  });
  return out;
}

/** "2026-12-09" → "09/12/2026" */
export function formatarData(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, mm, d] = iso.slice(0, 10).split("-");
  return d && mm && y ? `${d}/${mm}/${y}` : iso;
}

/** Aceita dd/mm/aaaa, dd/mm/aa, dd-mm-aaaa e aaaa-mm-dd. Inválida → undefined. */
export function lerData(txt: string): string | null | undefined {
  const t = txt.trim();
  if (!t) return null;
  let y: number, mm: number, d: number;
  let r = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (r) { y = +r[1]; mm = +r[2]; d = +r[3]; }
  else {
    r = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
    if (!r) return undefined;
    d = +r[1]; mm = +r[2]; y = +r[3]; if (y < 100) y += 2000;
  }
  const dt = new Date(Date.UTC(y, mm - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mm - 1 || dt.getUTCDate() !== d || y < 2000 || y > 2100) return undefined;
  return `${y}-${String(mm).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function valorExibido(p: PautaTst, c: ColunaPlanilha): string {
  const v = (p as any)[c.campo];
  if (v == null) return "";
  return c.tipo === "data" ? formatarData(String(v)) : String(v);
}

/** Converte o texto digitado/colado para o valor gravado; undefined = inválido. */
export function valorParaGravar(c: ColunaPlanilha, txt: string): string | null | undefined {
  if (c.tipo === "data") return lerData(txt);
  const t = txt.replace(/\r/g, "");
  return t.trim() === "" ? null : t;
}

/** Lê o que veio da área de transferência do Excel (texto separado por tabulação). */
export function lerTsv(texto: string): string[][] {
  const linhas: string[][] = [];
  let linha: string[] = [], cel = "", aspas = false;
  const t = texto.replace(/\r\n?/g, "\n");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (aspas) {
      if (ch === '"' && t[i + 1] === '"') { cel += '"'; i++; }
      else if (ch === '"') aspas = false;
      else cel += ch;
    } else if (ch === '"' && cel === "") aspas = true;
    else if (ch === "\t") { linha.push(cel); cel = ""; }
    else if (ch === "\n") { linha.push(cel); linhas.push(linha); linha = []; cel = ""; }
    else cel += ch;
  }
  if (cel !== "" || linha.length) { linha.push(cel); linhas.push(linha); }
  return linhas;
}

export function paraTsv(matriz: string[][]): string {
  return matriz.map((l) => l.map((c) => (/[\t\n"]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join("\t")).join("\n");
}

export function corDaCelula(p: PautaTst, c: ColunaPlanilha): string {
  return p.cores_celulas?.[c.campo] || c.fundo || "FFFFFF";
}

/** Letra preta ou branca conforme o fundo. */
export function corDoTexto(fundo: string): string {
  const n = parseInt(fundo, 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return r * 0.299 + g * 0.587 + b * 0.114 < 110 ? "FFFFFF" : "000000";
}

/** Largura do Excel (caracteres) em pixels na tela. */
export const larguraPx = (w: number) => Math.round(w * 7.6 + 10);
