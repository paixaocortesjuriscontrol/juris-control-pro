import { normalizarRitoProcessual } from "./ritoProcessual";

export const semAcento = (s: string) =>
  String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ").trim();

/** Coordenações que podem usar o envio em lote. */
export function coordenacaoPermiteLote(nome: string | null | undefined): boolean {
  const n = semAcento(nome || "");
  return /SANTANDER (CIVEL|CIVIL|TRABALHISTA)/.test(n);
}

const MAPA: Record<string, string> = {
  "TIPO": "tipo_processo", "NUMERO DO PROCESSO": "numero", "RESPONSAVEL": "_responsavel",
  "SISTEMA": "sistema", "SITUACAO": "_situacao", "AREA": "area", "COORDENCAO RESPONSAVEL": "_coordenacao",
  "COORDENACAO RESPONSAVEL": "_coordenacao", "TRIBUNAL": "tribunal", "JUSTICA": "justica",
  "INSTANCIA": "instancia", "ORGAO JULGADOR": "orgao_julgador", "RITO PROCESSUAL": "rito_processual",
  "COMARCA": "comarca", "UF": "uf", "CLIENTE (CADASTRO)": "_cliente", "CLIENTE": "_cliente",
  "PLO ATIVO (RECLAMANTE / AUTOR)": "polo_ativo", 
  "VALOR DA CAUSA": "valor_causa", "PASTA DO CLIENTE": "pasta_cliente",
  "ASSUNTO": "assunto", "VARA": "vara",
  // Modelo novo (nov/2026)
  "TIPO DE PROCESSO": "tipo_processo", "OBJETO DA ACAO (ASSUNTO)": "assunto", "OBJETO DA ACAO": "assunto",
  "SISTEMA JUDICIAL": "sistema", "ETIQUETAS": "_etiquetas", "ORGAO JULGADOR ": "orgao_julgador",
  "POLO ATIVO (RECLAMANTE / AUTOR)": "polo_ativo", "POLO PASSIVO (RECLAMADO / REU)": "polo_passivo",
  "PROCESSOS RELACIONADOS": "processos_relacionados", "DESCRICAO": "descricao",
  // Cabeçalhos do relatório de processos exportado pelo sistema
  "NUMERO": "numero", "COORDENACAO": "_coordenacao", "POLO ATIVO": "polo_ativo", "POLO PASSIVO": "polo_passivo",
  "VALOR CAUSA": "valor_causa",
};
const chaveCab = (c: any) => semAcento(String(c ?? "").replace(/_/g, " ")).replace(/\s*\/\s*/g, " / ").replace(/\( /g, "(").replace(/ \)/g, ")");

export type LinhaLote = { linha: number; campos: Record<string, any>; erro?: string };

export function formatarCnj(v: any): string | null {
  const d = String(v ?? "").replace(/\D/g, "");
  if (d.length !== 20) return null;
  return `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16)}`;
}

function valorNumero(v: any): number | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return v;
  const n = Number(String(v).replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

/** Converte linhas (1ª = cabeçalho) da planilha modelo em campos de processo. */
export function lerLinhasLote(linhas: any[][], coordenacaoNome: string): LinhaLote[] {
  const [cab = [], ...dados] = linhas;
  const cols = cab.map((c) => MAPA[chaveCab(c)] || null);
  const out: LinhaLote[] = [];
  dados.forEach((row, i) => {
    if (!row || row.every((c) => c === null || c === undefined || String(c).trim() === "")) return;
    const campos: Record<string, any> = {};
    cols.forEach((k, j) => {
      const v = row[j];
      if (!k || v === null || v === undefined || String(v).trim() === "") return;
      campos[k] = typeof v === "string" ? v.trim() : v;
    });
    const item: LinhaLote = { linha: i + 2, campos };
    const cnj = formatarCnj(campos.numero);
    if (!cnj) item.erro = "Número do processo inválido";
    else campos.numero = cnj;
    if (campos.valor_causa !== undefined) campos.valor_causa = valorNumero(campos.valor_causa);
    if (campos.rito_processual) campos.rito_processual = normalizarRitoProcessual(String(campos.rito_processual));
    if (!item.erro && campos._coordenacao && semAcento(campos._coordenacao).trim().replace(/^CO[A-Z]*CAO\s+/, "") !== semAcento(coordenacaoNome).trim().replace(/^CO[A-Z]*CAO\s+/, ""))
      item.erro = `Coordenação diferente (${campos._coordenacao})`;
    out.push(item);
  });
  return out;
}

/** Separa a célula de etiquetas ("A; B, C") em nomes. */
export function separarEtiquetas(v: any): string[] {
  return Array.from(new Set(String(v ?? "").split(/[;,|\n]/).map((x) => x.trim()).filter(Boolean)));
}

/** Nome sem acento → id da pessoa; em nomes repetidos, prefere quem é membro da coordenação. */
export function mapaResponsaveisPorNome(perfis: { id: string; nome?: string | null }[], idsMembros: Set<string>) {
  const porNome = new Map<string, string>();
  for (const p of perfis) {
    if (!p?.nome) continue;
    const k = semAcento(p.nome);
    if (!porNome.has(k) || idsMembros.has(p.id)) porNome.set(k, p.id);
  }
  return porNome;
}
