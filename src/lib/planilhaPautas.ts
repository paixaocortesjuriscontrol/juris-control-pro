// Modelo "Agenda 2027" das Pautas de Julgamento: colunas, cores e regras da grade.
// Usado pela tela e pela exportação, para as duas nunca divergirem.
import type { PautaTst } from "@/hooks/usePautasTst";

export type AbaPlanilha = "agenda" | "audiencias" | "dispensas" | "prazos" | "memoriais" | "dados" | "controle" | "pauta";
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

/** Abas da planilha da equipe da Dra. Priscila ("SANTANDER prazos planilha 2026"). */
export const ABAS_PRISCILA: typeof ABAS = [
  { id: "prazos", titulo: "PRAZOS 2026", cabecalho: "17375E", alturaLinha: 32 },
  { id: "memoriais", titulo: "Memoriais", cabecalho: "17375E", alturaLinha: 32 },
  { id: "dados", titulo: "Dados", cabecalho: "FFFFFF", alturaLinha: 15 },
  { id: "controle", titulo: "Controle", cabecalho: "FFCCFF", alturaLinha: 15 },
];

export const COR_SEPARADOR = "E06666";
export const PALETA = ["FFFFFF", "D9D9D9", "FF0000", "E06666", "FFFF00", "FFE599", "00B04F", "9FC5E8", "B4A7D6", "002060"];

const m = (campo: ColunaPlanilha["campo"], titulo: string, largura: number, extra: Partial<ColunaPlanilha> = {}): ColunaPlanilha =>
  ({ campo, titulo, largura, tipo: "texto", tituloNegrito: true, modelo: true, ...extra });

const MODELO = ({
  agenda: [
    m("data_publicacao", "PUB", 13.66, { tipo: "data", fundo: "D9D9D9" }),
    m("data_fatal", "FATAL", 14.16, { tipo: "data" }),
    m("dossie", "DOSSIÊ", 25.83),
    m("processo_numero", "PROCESSO", 26.83),
    m("reclamada", "RECLAMADA", 40),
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
}) as Record<"agenda" | "audiencias" | "dispensas", ColunaPlanilha[]>;

const a = (campo: ColunaPlanilha["campo"], titulo: string, largura = 20, tipo: TipoColuna = "texto"): ColunaPlanilha =>
  ({ campo, titulo, largura, tipo, tituloNegrito: true, modelo: false });

/** Colunas antigas preservadas no cadastro, mas temporariamente ocultas na equipe da Dra. Tatiana. */
export const COLUNAS_OCULTAS_TATIANA: ColunaPlanilha[] = [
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
export type ModeloEquipe = "tatiana" | "priscila" | "geral";
export const MODELOS_EQUIPE: { id: ModeloEquipe; titulo: string }[] = [
  { id: "tatiana", titulo: "Equipe Dra. Tatiana" },
  { id: "priscila", titulo: "Equipe Dra. Priscila" },
];

const p = (campo: ColunaPlanilha["campo"], titulo: string, largura: number, extra: Partial<ColunaPlanilha> = {}): ColunaPlanilha =>
  ({ campo, titulo, largura, tipo: "texto", tituloNegrito: false, modelo: true, ...extra });

/** Colunas de cada aba da planilha da equipe da Dra. Priscila, na ordem e largura originais. */
const PRAZOS_PRISCILA: ColunaPlanilha[] = [
  p("data_publicacao", "PUBLIC.", 13.29, { tipo: "data" }),
  p("data_fatal", "FATAL", 13, { tipo: "data" }),
  p("dossie", "DOSSIÊ", 28),
  p("processo_numero", "PROCESSO", 35),
  p("reclamante", "RECLAMANTE", 49.86),
  p("equipe", "EQUIPE", 17.71),
  p("decisao", "DECISÃO", 15.71),
  p("providencias", "PROVIDÊNCIA", 21),
  p("observacoes", "Observações", 20.29),
  p("responsavel_planilha", "Responsável pelo prazo", 18.14),
  p("tema", "Tema", 19.71),
  p("observacoes3", "Observações3", 100.71),
  p("observacoes4", "Observações4", 45),
];
const MODELO_PRISCILA: Partial<Record<AbaPlanilha, ColunaPlanilha[]>> = {
  prazos: PRAZOS_PRISCILA,
  memoriais: PRAZOS_PRISCILA.slice(0, 10),
  dados: [
    p("providencias", "PROVIDENCIA", 41.43, { tituloNegrito: true }),
    p("equipe", "EQUIPE", 25.29, { tituloNegrito: true }),
    p("decisao", "DECISÃO", 13, { tituloNegrito: true }),
  ],
  controle: [
    p("data_publicacao", "data da publicação", 32.86, { tipo: "data" }),
    p("situacao_planilha", "lida?", 25.29),
    p("formulario", "FORMULÁRIOS", 13),
    p("natureza", "prazos na planilha", 23.29),
    p("observacoes", "observações", 61.57),
  ],
};

/** Planilha geral "Pautas de julgamento 2026" (menu Pautas de Julgamento TST): uma aba por semana. */
export const ABAS_GERAL: typeof ABAS = [{ id: "pauta", titulo: "Pautas de julgamento", cabecalho: "1F4E78", alturaLinha: 30 }];
const g = (campo: ColunaPlanilha["campo"], titulo: string, largura: number, tipo: TipoColuna = "texto"): ColunaPlanilha =>
  ({ campo, titulo, largura, tipo, tituloNegrito: true, modelo: true });
/** As 31 colunas do arquivo original, na mesma ordem e largura. */
export const MODELO_GERAL: ColunaPlanilha[] = [
  g("equipe", "EQUIPE", 20.14), g("advogado_interno", "ADVOGADO INTERNO", 22), g("dossie", "DOSSIÊ", 23.57),
  g("processo_numero", "NUMERO DO PROCESSO", 31.43), g("reclamante", "RECLAMANTE", 43.29), g("reclamada", "RECLAMADA", 15.14),
  g("parte_recorrente", "PARTE RECORRENTE", 18), g("tipo_recurso", "TIPO DE RECURSO", 16), g("data_julgamento", "DATA DO JULGAMENTO", 14, "data"),
  g("horario", "HORARIO", 10), g("modalidade", "VIRTUAL \\TELEPRESENCIAL \\ HIBRIDO", 18), g("link_acesso", "LINK DE ACESSO", 20),
  g("orgao", "ORGÃO", 14), g("relator", "RELATOR", 30), g("materia_recurso_reclamante", "MATERIA - RECURSO DO RECLAMANTE", 40),
  g("aparelhamento_reclamante", "RECURSO DO RECLAMANTE - APARELHAMENTO", 20), g("chance_exito_reclamante", "RECURSO RECLAMANTE - CHANCE EXITO", 18),
  g("materia_recurso_banco", "MATERIA - RECURSO DO BANCO", 40), g("aparelhamento_banco", "RECURSO DO BANCO - APARELHAMENTO", 20),
  g("chance_exito_banco", "RECURSO DO BANCO - CHANCE EXITO", 18), g("honra", "HONRA", 10), g("decisao", "DECISÃO", 22),
  g("sustentacao_oral", "SUSTENTAÇÃO ORAL", 14), g("desistencia_recurso", "DESISTENCIA DO RECURSO", 14), g("midia_negativa", "MÍDIA NEGATIVA", 14),
  g("entrega_memoriais", "ENTREGA DE MEMORIAS", 14), g("solicitacao_providencias_banco", "SOLICITAÇÃO DE PROVIDENCIAS BANCO", 24),
  g("solicitacao_rosa_oliveira", "SOLICITAÇÃO - ROSA OLIVEIRA", 24), g("comentarios_advogado", "COMENTARIOS ADVOGADO INTERNO RESPONSAVEL", 30),
  g("retorno_esclarecimentos", "RETORNO\\ESCLARECIMENTOS CENTRALIZADOS", 26), g("resultado_proxima_sessao", "RESULTADO\\PROXIMA SESSÃO", 26),
];

/** Qual planilha a tela mostra: Pautas de Julgamento TST = geral; Prazos TST = Tatiana (padrão) ou Priscila. */
export function equipeDaRota(pathname: string, params: URLSearchParams): ModeloEquipe {
  if (!pathname.startsWith("/prazos-tst")) return "geral";
  return params.get("equipe") === "priscila" ? "priscila" : "tatiana";
}

export function abasDaEquipe(equipe: ModeloEquipe) { return equipe === "priscila" ? ABAS_PRISCILA : equipe === "geral" ? ABAS_GERAL : ABAS; }

export function colunasDaAba(aba: AbaPlanilha, equipe: ModeloEquipe = "tatiana"): ColunaPlanilha[] {
  if (equipe === "geral") return MODELO_GERAL;
  if (equipe === "priscila") return MODELO_PRISCILA[aba] || PRAZOS_PRISCILA;
  return MODELO[aba] || MODELO.agenda;
}

export function abaDaPauta(p: Pick<PautaTst, "aba_planilha"> & { planilha_equipe?: string | null }): AbaPlanilha {
  const v = p.aba_planilha;
  if (p.planilha_equipe === "geral") return "pauta";
  if (p.planilha_equipe === "priscila") return (["prazos", "memoriais", "dados", "controle"].includes(v || "") ? v : "prazos") as AbaPlanilha;
  return v === "audiencias" || v === "dispensas" ? v : "agenda";
}

/** Data que agrupa a linha: na Agenda o FATAL (ou a PUB, ou o julgamento), nas Audiências a data. */
export function dataDoGrupo(p: PautaTst, aba: AbaPlanilha): string {
  if (aba === "audiencias" || aba === "pauta") return p.data_julgamento || "";
  if (aba === "dispensas") return p.data_fatal || "";
  if (aba === "dados") return "";
  if (aba === "prazos" || aba === "memoriais" || aba === "controle") return (p as any).data_publicacao || "";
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
    if ((aba === "agenda" || aba === "pauta") && anterior !== null && d !== anterior) out.push({ tipo: "separador", chave: `sep-${i}` });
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
  if (c.campo === "horario") return normalizarHorario(v) ?? "";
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

/** Azul claro das linhas com pautas encontradas pelo sistema (DJEN). */
export const COR_PAUTA_SISTEMA = "DDEBF7";

export function corDaCelula(p: PautaTst, c: ColunaPlanilha): string {
  return p.cores_celulas?.[c.campo] || ((p as any).origem === "djen_auto" ? COR_PAUTA_SISTEMA : c.fundo || "FFFFFF");
}

/** Letra preta ou branca conforme o fundo. */
export function corDoTexto(fundo: string): string {
  const n = parseInt(fundo, 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return r * 0.299 + g * 0.587 + b * 0.114 < 110 ? "FFFFFF" : "000000";
}

/** Largura do Excel (caracteres) em pixels na tela. */
export const larguraPx = (w: number) => Math.round(w * 7.6 + 10);

/** Converte o HORÁRIO vindo do Excel (fração de dia, Date de 1899 ou o texto "Sat Dec 30 1899 06:13:32 GMT-0306") em HH:MM; outros textos ficam iguais. */
export function normalizarHorario(v: unknown): string | null {
  if (v == null) return null;
  const hm = (min: number) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  if (v instanceof Date) return isNaN(v.getTime()) ? null : hm(v.getUTCHours() * 60 + v.getUTCMinutes() + v.getUTCSeconds() / 60);
  if (typeof v === "number") return v >= 0 && v < 1 ? hm(v * 1440) : String(v);
  const t = String(v).trim();
  if (!t) return null;
  if (/^0?[.,]\d+$/.test(t)) return hm(parseFloat(t.replace(",", ".")) * 1440);
  const m = t.match(/18(?:99|00)\D.*?(\d{1,2}):(\d{2}):(\d{2})\s*GMT([+-])(\d{2})(\d{2})/);
  if (m) {
    // O fuso histórico de 1899 é -03:06:28, mas o texto mostra só -0306; os 28 s se resolvem no arredondamento.
    const sinal = m[4] === "-" ? 1 : -1;
    const local = +m[1] * 60 + +m[2] + +m[3] / 60;
    return hm(local + sinal * (+m[5] * 60 + +m[6] + (m[4] === "-" && m[5] === "03" && m[6] === "06" ? 28 / 60 : 0)));
  }
  return t;
}
