import * as cheerio from "npm:cheerio@1.0.0";
import { FonteTribunalError, textoParaHtmlSeguro } from "./stf.ts";
import type { DecisaoTribunal, FiltrosTribunal, ResultadoPesquisaTribunal } from "./tipos.ts";

export const TRF4_BASE = "https://jurisprudencia.trf4.jus.br/eproc2trf4/";
export const TRF4_FONTE = "TRF4 — Jurisprudência eproc";
export const BASES_TRF4 = {
  acordaos: "Acórdãos",
  decisoes: "Decisões monocráticas",
} as const;

const PESQUISA = "externo_controlador.php?acao=jurisprudencia@jurisprudencia/pesquisar";
const RESULTADOS = "externo_controlador.php?acao=jurisprudencia@jurisprudencia/listar_resultados";
const PAGINAR = "externo_controlador.php?acao=jurisprudencia@jurisprudencia/ajax_paginar_resultado";
const INTEIRO = "externo_controlador.php?acao=jurisprudencia@jurisprudencia/download_inteiro_teor";
const USER_AGENT = "Mozilla/5.0 (compatible; JurisControl/1.0; pesquisa jurisprudencial)";

function textoLimpo(valor: unknown): string {
  return String(valor ?? "").replace(/\u00a0/g, " ").replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function dataBrParaIso(valor: string): string | null {
  const m = valor.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

function dataParaBr(valor?: string | null): string {
  if (!valor) return "";
  const [ano, mes, dia] = valor.split("-");
  return `${dia}/${mes}/${ano}`;
}

function consultaTexto(f: FiltrosTribunal): string {
  const partes: string[] = [];
  if (f.termo?.trim()) partes.push(f.termo.trim());
  if (f.expressaoExata?.trim()) partes.push(`"${f.expressaoExata.trim().replace(/"/g, "")}"`);
  if (f.qualquerTermo?.trim()) {
    const alternativas = f.qualquerTermo.trim().split(/\s+/).filter(Boolean).join(" ou ");
    if (alternativas) partes.push(`(${alternativas})`);
  }
  if (f.semTermos?.trim()) {
    const excluidos = f.semTermos.trim().split(/\s+/).filter(Boolean).join(" ");
    if (excluidos) partes.push(`não (${excluidos})`);
  }
  return partes.join(" e ");
}

export function montarParametrosTrf4(f: FiltrosTribunal): URLSearchParams {
  const base = f.base || "acordaos";
  if (!(base in BASES_TRF4)) throw new FonteTribunalError("O TRF4 oferece acórdãos e decisões monocráticas nesta pesquisa.", 400);
  const p = new URLSearchParams();
  p.set("txtPesquisa", consultaTexto(f));
  p.set("hdnExibirPesquisaAvancada", "1");
  p.append("selOrigem[]", "1");
  p.append("selTipoDocumento[]", base === "decisoes" ? "2" : "1");
  p.set("rdoCampo", "I");
  p.set("selTamanhoPagina", String(Math.min(50, Math.max(1, Math.trunc(f.tamanho || 20)))));
  if (f.ordenacao === "data_desc") p.set("selOrdenacao", "1");
  if (f.ordenacao === "data_asc") p.set("selOrdenacao", "2");
  if (f.numeroProcesso?.trim()) p.set("txtProcesso", f.numeroProcesso.trim());
  if (f.relator?.trim()) p.append("selRelator[]", f.relator.trim());
  if (f.orgaoJulgador?.trim()) p.append("selOrgao[]", f.orgaoJulgador.trim());
  const datas = [
    ["dtDecisaoInicio", "hdnDecisaoInicio", f.julgamentoInicial],
    ["dtDecisaoFim", "hdnDecisaoFim", f.julgamentoFinal],
    ["dtPublicacaoInicio", "hdnPublicacaoInicio", f.publicacaoInicial],
    ["dtPublicacaoFim", "hdnPublicacaoFim", f.publicacaoFinal],
  ] as const;
  for (const [visivel, oculto, valor] of datas) {
    p.set(visivel, dataParaBr(valor));
    p.set(oculto, dataParaBr(valor));
  }
  p.set("hdnPaginaAtual", String(Math.max(1, Math.trunc(f.pagina || 1))));
  return p;
}

function valorCampo($: any, card: any, nome: string): string {
  let valor = "";
  card.find(".resLabel").each((_: number, el: any) => {
    if (valor) return;
    const clone = $(el).clone();
    clone.children().remove();
    if (textoLimpo(clone.text()).toLocaleUpperCase("pt-BR") !== nome) return;
    const container = $(el).parent();
    const completo = container.find(".resValue.completo").first();
    valor = textoLimpo((completo.length ? completo : container.find(".resValue").first()).text());
  });
  return valor;
}

export function mapearPesquisaTrf4(html: string, filtros: FiltrosTribunal): ResultadoPesquisaTribunal {
  const $ = cheerio.load(html);
  const totalBruto = textoLimpo($("#hdnTotalResultado").first().val());
  const cartoes = $(".resultadoItem");
  if (!totalBruto && !cartoes.length) {
    if (/nenhum (?:resultado|documento)/i.test($("body").text())) {
      return { tribunal: "TRF4", decisoes: [], total: 0, pagina: filtros.pagina || 1, tamanho: filtros.tamanho || 20 };
    }
    throw new FonteTribunalError("O TRF4 devolveu uma resposta que não pôde ser lida.");
  }
  const vistos = new Set<string>();
  const decisoes: DecisaoTribunal[] = [];
  cartoes.each((_: number, el: any) => {
    const card = $(el);
    const id = textoLimpo(card.find("input.chkDocumento").first().val()) || textoLimpo(card.attr("id")).replace(/^resultado/, "");
    if (!/^\d{5,60}$/.test(id) || vistos.has(id)) return;
    const numeroBruto = textoLimpo(card.find(".numero-processo").first().text());
    const numero = numeroBruto.replace(/\/TRF4$/i, "") || id;
    const linkBruto = textoLimpo(card.find("a.inteiroTeor").first().attr("data-link"));
    if (!linkBruto) throw new FonteTribunalError("O TRF4 devolveu uma decisão sem o endereço do inteiro teor.");
    const link = new URL(linkBruto, TRF4_BASE).toString();
    const classeTexto = textoLimpo(card.find(".numero-processo").first().parent().next().text());
    vistos.add(id);
    decisoes.push({
      id,
      tribunal: "TRF4",
      fonte: TRF4_FONTE,
      base: filtros.base || "acordaos",
      tipo: textoLimpo(card.find(".resValueTipoJurisprudencia").first().text()) || BASES_TRF4[(filtros.base || "acordaos") as keyof typeof BASES_TRF4],
      numero_formatado: numero,
      classe: classeTexto.split("-")[0]?.trim() || undefined,
      orgao_judicante: valorCampo($, card, "ÓRGÃO JULGADOR") || undefined,
      relator: valorCampo($, card, "RELATOR") || undefined,
      dta_julgamento: dataBrParaIso(valorCampo($, card, "DATA DO JULGAMENTO")),
      dta_publicacao: dataBrParaIso(valorCampo($, card, "DATA DA PUBLICAÇÃO")),
      ementa: valorCampo($, card, "EMENTA") || undefined,
      dispositivo: valorCampo($, card, "DECISÃO") || undefined,
      link_oficial: link,
      documento_url: link,
    });
  });
  return {
    tribunal: "TRF4",
    decisoes,
    total: Number(totalBruto || decisoes.length),
    pagina: Math.max(1, Math.trunc(filtros.pagina || 1)),
    tamanho: Math.min(50, Math.max(1, Math.trunc(filtros.tamanho || 20))),
  };
}

function guardarCookies(headers: Headers, jar: Map<string, string>) {
  const comLista = headers as Headers & { getSetCookie?: () => string[] };
  const valores = comLista.getSetCookie?.() || (headers.get("set-cookie") ? [headers.get("set-cookie")!] : []);
  for (const valor of valores) {
    for (const parte of valor.split(/,(?=\s*[A-Za-z0-9!#$%&'*+.^_`|~-]+=)/)) {
      const par = parte.split(";", 1)[0];
      const igual = par.indexOf("=");
      if (igual > 0) jar.set(par.slice(0, igual).trim(), par.slice(igual + 1).trim());
    }
  }
}

async function requisitarTrf4(caminho: string, jar: Map<string, string>, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("User-Agent", USER_AGENT);
  headers.set("Accept", "text/html,application/xhtml+xml");
  headers.set("Referer", TRF4_BASE);
  if (jar.size) headers.set("Cookie", [...jar].map(([k, v]) => `${k}=${v}`).join("; "));
  let resposta: Response;
  try {
    resposta = await fetch(new URL(caminho, TRF4_BASE), { ...init, headers, signal: AbortSignal.timeout(40_000) });
  } catch {
    throw new FonteTribunalError("O TRF4 não respondeu dentro do tempo previsto.");
  }
  guardarCookies(resposta.headers, jar);
  if (!resposta.ok) throw new FonteTribunalError(`O TRF4 não conseguiu atender a consulta agora (erro ${resposta.status}).`);
  return resposta;
}

async function htmlResposta(resposta: Response): Promise<string> {
  return new TextDecoder("windows-1252").decode(await resposta.arrayBuffer());
}

async function abrirSessaoTrf4(): Promise<Map<string, string>> {
  const jar = new Map<string, string>();
  await requisitarTrf4(PESQUISA, jar);
  return jar;
}

export async function pesquisarTrf4(filtros: FiltrosTribunal): Promise<ResultadoPesquisaTribunal> {
  const jar = await abrirSessaoTrf4();
  const parametros = montarParametrosTrf4(filtros);
  const init: RequestInit = {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body: parametros.toString(),
  };
  const resposta = await requisitarTrf4((filtros.pagina || 1) > 1 ? PAGINAR : RESULTADOS, jar, init);
  return mapearPesquisaTrf4(await htmlResposta(resposta), filtros);
}

export function textoInteiroTeorTrf4(html: string): string {
  const $ = cheerio.load(html);
  $("script,style,iframe,object,embed,link,meta,noscript").remove();
  $("br").replaceWith("\n");
  $("p,div,tr,li,h1,h2,h3,h4,h5,h6,table,section,article").each((_: number, el: any) => $(el).append("\n"));
  const texto = textoLimpo($("body").text());
  if (texto.length < 80) throw new FonteTribunalError("O TRF4 não disponibilizou o inteiro teor desta decisão.");
  return texto;
}

export async function buscarInteiroTeorTrf4(id: string, anterior?: DecisaoTribunal): Promise<{ decisao: DecisaoTribunal; html: string }> {
  if (!/^\d{5,60}$/.test(id)) throw new FonteTribunalError("O identificador da decisão do TRF4 não é válido.", 400);
  const link = `${INTEIRO}&id_jurisprudencia=${encodeURIComponent(id)}`;
  const jar = await abrirSessaoTrf4();
  const resposta = await requisitarTrf4(link, jar);
  const texto = textoInteiroTeorTrf4(await htmlResposta(resposta));
  const numero = texto.match(/\bN[ºo°]\s*(\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4})/i)?.[1];
  const linkOficial = new URL(link, TRF4_BASE).toString();
  const decisao: DecisaoTribunal = {
    ...(anterior?.tribunal === "TRF4" ? anterior : {}),
    id,
    tribunal: "TRF4",
    fonte: TRF4_FONTE,
    base: anterior?.base || "acordaos",
    tipo: anterior?.tipo || "Documento",
    numero_formatado: anterior?.numero_formatado || numero || id,
    link_oficial: linkOficial,
    documento_url: linkOficial,
  };
  return { decisao, html: textoParaHtmlSeguro(texto) };
}
