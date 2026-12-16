import { Unzip, UnzipInflate, UnzipPassThrough } from "npm:fflate@0.8.2";

export const STJ_CATALOGO_API = "https://dadosabertos.web.stj.jus.br/api/3/action/package_show?id=integras-de-decisoes-terminativas-e-acordaos-do-diario-da-justica";
export const STJ_DATASET_URL = "https://dadosabertos.web.stj.jus.br/dataset/integras-de-decisoes-terminativas-e-acordaos-do-diario-da-justica";
export const STJ_INICIO_ACERVO = "2025-12-16";

export interface RecursoStj {
  id?: string;
  name?: string;
  url: string;
  size?: number;
  created?: string;
  last_modified?: string;
}

export interface LoteStj {
  data: string;
  metadados: RecursoStj;
  textos?: RecursoStj;
}

export interface ImportacaoStjResumo {
  data_publicacao: string;
  status: string;
  fonte_textos_url: string | null;
}

function maisRecente(a: RecursoStj, b: RecursoStj): RecursoStj {
  const dataA = `${a.last_modified || a.created || ""}|${a.id || ""}`;
  const dataB = `${b.last_modified || b.created || ""}|${b.id || ""}`;
  return dataA.localeCompare(dataB) >= 0 ? a : b;
}

/** O catálogo repete recursos; cada data deve produzir um único lote. */
export function agruparRecursosStj(recursos: RecursoStj[]): LoteStj[] {
  const lotes = new Map<string, LoteStj>();
  for (const recurso of recursos || []) {
    if (!recurso?.url) continue;
    const nome = recurso.name || "";
    const metadados = nome.match(/^metadados(\d{8})$/);
    const textos = nome.match(/^(\d{8})\.zip$/);
    const data = metadados?.[1] || textos?.[1];
    if (!data) continue;
    const iso = `${data.slice(0, 4)}-${data.slice(4, 6)}-${data.slice(6, 8)}`;
    const atual = lotes.get(iso) || { data: iso, metadados: undefined as unknown as RecursoStj };
    if (metadados) atual.metadados = atual.metadados ? maisRecente(atual.metadados, recurso) : recurso;
    if (textos) atual.textos = atual.textos ? maisRecente(atual.textos, recurso) : recurso;
    lotes.set(iso, atual);
  }
  return [...lotes.values()].filter((l) => !!l.metadados).sort((a, b) => a.data.localeCompare(b.data));
}

export function escolherLoteStj(
  lotes: LoteStj[],
  modo: "diario" | "backfill" | "data",
  importados: ImportacaoStjResumo[],
  dataExplicita?: string,
  hojeBrt?: string,
): LoteStj | undefined {
  if (modo === "data") return lotes.find((l) => l.data === dataExplicita);
  const porData = new Map(importados.map((i) => [i.data_publicacao, i]));
  if (modo === "backfill") {
    return lotes.find((l) => l.data >= STJ_INICIO_ACERVO && porData.get(l.data)?.status !== "concluido");
  }
  const hoje = hojeBrt || new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const corte = new Date(`${hoje}T00:00:00Z`);
  corte.setUTCDate(corte.getUTCDate() - 10);
  const corteIso = corte.toISOString().slice(0, 10);
  const recentes = lotes.filter((l) => l.data >= corteIso && l.data <= hoje);
  const pendente = [...recentes].reverse().find((l) => porData.get(l.data)?.status !== "concluido");
  if (pendente) return pendente;
  return recentes.find((l) => {
    const importado = porData.get(l.data);
    return importado?.status === "concluido" && !importado.fonte_textos_url && !!l.textos;
  });
}

export function dataStj(valor: unknown, fallback?: string): string | null {
  if (typeof valor === "number" && Number.isFinite(valor)) return new Date(valor).toISOString().slice(0, 10);
  const texto = String(valor ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(texto)) return texto.slice(0, 10);
  if (/^\d{11,16}$/.test(texto)) return new Date(Number(texto)).toISOString().slice(0, 10);
  return fallback || null;
}

function entidades(valor: string): string {
  const nomeadas: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return valor.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (tudo, codigo) => {
    const chave = String(codigo).toLowerCase();
    if (chave.startsWith("#x")) return String.fromCodePoint(parseInt(chave.slice(2), 16));
    if (chave.startsWith("#")) return String.fromCodePoint(parseInt(chave.slice(1), 10));
    return nomeadas[chave] ?? tudo;
  });
}

export function textoStjLimpo(valor: string): string {
  return entidades(valor.replace(/\u0000/g, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|tr|li)>/gi, "\n")
    .replace(/<[^>]+>/g, " "))
    .replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n").trim();
}

/** Extrai uma faixa de TXT por vez; a posição gravada permite retomar sem repetir a faixa anterior. */
export async function extrairTextosStjEmFluxo(
  conteudo: Uint8Array,
  receber: (seq: string, texto: string) => Promise<void>,
  inicioFaixa = 0,
  limiteFaixa = 1000,
): Promise<{ proximo: number; terminou: boolean; textos: number }> {
  let fila = Promise.resolve();
  let falha: unknown = null;
  let posicaoAtual = 0;
  let textos = 0;
  let parar = false;
  let finalRecebido = false;
  let existePendente = false;
  const decoder = new TextDecoder("utf-8");
  const unzip = new Unzip((arquivo) => {
    const encontrado = arquivo.name.match(/(?:^|\/)(\d+)\.txt$/i);
    if (!encontrado) return;
    if (parar) { existePendente = true; return; }
    const indice = posicaoAtual;
    const ignorar = indice < inicioFaixa;
    const partes: Uint8Array[] = [];
    arquivo.ondata = (erro, dados, final) => {
      if (erro) { falha = erro; return; }
      if (ignorar) {
        if (final) posicaoAtual++;
        return;
      }
      partes.push(dados);
      if (!final || falha) return;
      const bytes = new Uint8Array(partes.reduce((soma, p) => soma + p.length, 0));
      let posicao = 0;
      for (const parte of partes) { bytes.set(parte, posicao); posicao += parte.length; }
      const texto = textoStjLimpo(decoder.decode(bytes));
      partes.length = 0;
      posicaoAtual++;
      if (posicaoAtual >= inicioFaixa + limiteFaixa) parar = true;
      if (!texto) return;
      textos++;
      const seq = encontrado[1];
      fila = fila.then(() => receber(seq, texto));
    };
    arquivo.start();
  });
  unzip.register(UnzipInflate);
  unzip.register(UnzipPassThrough);
  for (let inicio = 0; inicio < conteudo.length && !parar; inicio += 256 * 1024) {
    const fim = Math.min(conteudo.length, inicio + 256 * 1024);
    finalRecebido = fim === conteudo.length;
    unzip.push(conteudo.subarray(inicio, fim), finalRecebido);
    await fila;
    if (falha) throw falha;
  }
  await fila;
  if (falha) throw falha;
  return { proximo: posicaoAtual, terminou: !parar || (finalRecebido && !existePendente), textos };
}

export function linkDocumentoStj(seq: number, registro: string, publicacao: string, fallback = STJ_DATASET_URL): string {
  if (!registro || !/^\d{4}-\d{2}-\d{2}$/.test(publicacao)) return fallback;
  const p = new URLSearchParams({
    componente: "ITA", sequencial: String(seq), num_registro: registro,
    data: publicacao.replaceAll("-", ""), formato: "PDF",
  });
  return `https://processo.stj.jus.br/processo/revista/documento/mediado/?${p.toString()}`;
}

export function metadadoStjParaDocumento(
  m: Record<string, unknown>,
  lote: LoteStj,
  inteiroTeor?: string,
  inteiroTeorAnterior?: string | null,
) {
  const seq = Number(m.SeqDocumento);
  if (!Number.isSafeInteger(seq) || seq <= 0) return null;
  const dataPublicacao = dataStj(m.dataPublicacao, lote.data);
  const tipo = String(m.tipoDocumento ?? "").trim();
  if (!dataPublicacao || !tipo) return null;
  const registro = String(m.numeroRegistro ?? "").trim();
  return {
    seq_documento: seq,
    data_publicacao: dataPublicacao,
    tipo_documento: tipo,
    numero_registro: registro || null,
    processo: String(m.processo ?? "").trim() || null,
    data_recebimento: dataStj(m.dataRecebimento),
    data_distribuicao: dataStj(m["dataDistribuição"] ?? m.dataDistribuicao),
    ministro: String(m.ministro ?? m.NM_MINISTRO ?? "").trim() || null,
    recurso: String(m.recurso ?? "").trim() || null,
    teor: String(m.teor ?? "").trim() || null,
    descricao_monocratica: String(m.descricaoMonocratica ?? "").trim() || null,
    assuntos: String(m.assuntos ?? "").trim() || null,
    inteiro_teor: inteiroTeor?.trim() || inteiroTeorAnterior || null,
    fonte_url: linkDocumentoStj(seq, registro, dataPublicacao, lote.metadados.url),
    metadados_url: lote.metadados.url,
    textos_url: lote.textos?.url || null,
  };
}
