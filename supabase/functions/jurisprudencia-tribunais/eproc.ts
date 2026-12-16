import { DOMParser } from "https://deno.land/x/deno_dom@v0.1.49/deno-dom-wasm.ts";
import { FonteTribunalError, textoParaHtmlSeguro } from "./stf.ts";
import type { DecisaoTribunal, FiltrosTribunal, ResultadoPesquisaTribunal, TribunalCodigo } from "./tipos.ts";

export interface EprocConfig {
  tribunal: TribunalCodigo;
  baseUrl: string;
  fonte: string;
  origem: string;
  bases: Record<string, string>;
  tipoDocumentos: Record<string, string>;
}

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

export function montarParametrosEproc(config: EprocConfig, f: FiltrosTribunal): URLSearchParams {
  const base = f.base || "acordaos";
  if (!(base in config.tipoDocumentos)) throw new FonteTribunalError("O tipo de documento não é oferecido por este portal eproc.", 400);
  const p = new URLSearchParams();
  p.set("txtPesquisa", consultaTexto(f));
  p.set("hdnExibirPesquisaAvancada", "1");
  p.append("selOrigem[]", config.origem);
  p.append("selTipoDocumento[]", config.tipoDocumentos[base]);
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

function valorCampo(card: any, nome: string): string {
  for (const label of Array.from(card.querySelectorAll(".resLabel")) as any[]) {
    const textoRotulo = Array.from(label.childNodes).filter((n: any) => n.nodeType === 3).map((n: any) => n.textContent).join("");
    if (textoLimpo(textoRotulo).toLocaleUpperCase("pt-BR") !== nome) continue;
    const container = label.parentElement;
    const campo = container?.querySelector(".resValue.completo") || container?.querySelector(".resValue");
    return textoLimpo(campo?.textContent);
  }
  return "";
}

export function mapearPesquisaEproc(config: EprocConfig, html: string, filtros: FiltrosTribunal): ResultadoPesquisaTribunal {
  const documento = new DOMParser().parseFromString(html, "text/html");
  if (!documento) throw new FonteTribunalError(`O ${config.tribunal} devolveu uma resposta que não pôde ser lida.`);
  const totalBruto = textoLimpo(documento.querySelector("#hdnTotalResultado")?.getAttribute("value"));
  const cartoes = Array.from(documento.querySelectorAll(".resultadoItem")) as any[];
  if (!totalBruto && !cartoes.length) {
    if (/(?:nenhum (?:resultado|documento)|0 documentos encontrados)/i.test(documento.body?.textContent || "")) {
      return { tribunal: config.tribunal, decisoes: [], total: 0, pagina: filtros.pagina || 1, tamanho: filtros.tamanho || 20 };
    }
    throw new FonteTribunalError(`O ${config.tribunal} devolveu uma resposta que não pôde ser lida.`);
  }
  const vistos = new Set<string>();
  const decisoes: DecisaoTribunal[] = [];
  for (const card of cartoes) {
    const id = textoLimpo(card.querySelector("input.chkDocumento")?.getAttribute("value")) || textoLimpo(card.getAttribute("id")).replace(/^resultado/, "");
    if (!/^\d{5,60}$/.test(id) || vistos.has(id)) continue;
    const elementoNumero = card.querySelector(".numero-processo");
    const numero = textoLimpo(elementoNumero?.textContent).replace(/\/TRF\d$/i, "") || id;
    const linkBruto = textoLimpo(card.querySelector("a.inteiroTeor")?.getAttribute("data-link"));
    if (!linkBruto) throw new FonteTribunalError(`O ${config.tribunal} devolveu uma decisão sem o endereço do inteiro teor.`);
    const link = new URL(linkBruto, config.baseUrl).toString();
    const classeTexto = textoLimpo(elementoNumero?.parentElement?.nextElementSibling?.textContent);
    vistos.add(id);
    decisoes.push({
      id,
      tribunal: config.tribunal,
      fonte: config.fonte,
      base: filtros.base || "acordaos",
      tipo: textoLimpo(card.querySelector(".resValueTipoJurisprudencia")?.textContent) || config.bases[filtros.base || "acordaos"],
      numero_formatado: numero,
      classe: classeTexto.split("-")[0]?.trim() || undefined,
      orgao_judicante: valorCampo(card, "ÓRGÃO JULGADOR") || undefined,
      relator: valorCampo(card, "RELATOR") || undefined,
      dta_julgamento: dataBrParaIso(valorCampo(card, "DATA DO JULGAMENTO")),
      dta_publicacao: dataBrParaIso(valorCampo(card, "DATA DA PUBLICAÇÃO")),
      ementa: valorCampo(card, "EMENTA") || undefined,
      dispositivo: valorCampo(card, "DECISÃO") || undefined,
      link_oficial: link,
      documento_url: link,
    });
  }
  return {
    tribunal: config.tribunal,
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

async function requisitarEproc(config: EprocConfig, caminho: string, jar: Map<string, string>, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("User-Agent", USER_AGENT);
  headers.set("Accept", "text/html,application/xhtml+xml");
  headers.set("Referer", config.baseUrl);
  if (jar.size) headers.set("Cookie", [...jar].map(([k, v]) => `${k}=${v}`).join("; "));
  let resposta: Response;
  try {
    resposta = await fetch(new URL(caminho, config.baseUrl), { ...init, headers, signal: AbortSignal.timeout(40_000) });
  } catch {
    throw new FonteTribunalError(`O ${config.tribunal} não respondeu dentro do tempo previsto.`);
  }
  guardarCookies(resposta.headers, jar);
  if (!resposta.ok) throw new FonteTribunalError(`O ${config.tribunal} não conseguiu atender a consulta agora (erro ${resposta.status}).`);
  return resposta;
}

async function htmlResposta(config: EprocConfig, resposta: Response): Promise<string> {
  const buffer = await resposta.arrayBuffer();
  if (buffer.byteLength > 25 * 1024 * 1024) throw new FonteTribunalError(`O ${config.tribunal} devolveu um documento grande demais para esta consulta.`);
  return new TextDecoder("windows-1252").decode(buffer);
}

async function abrirSessaoEproc(config: EprocConfig): Promise<Map<string, string>> {
  const jar = new Map<string, string>();
  await requisitarEproc(config, PESQUISA, jar);
  return jar;
}

export async function pesquisarEproc(config: EprocConfig, filtros: FiltrosTribunal): Promise<ResultadoPesquisaTribunal> {
  const jar = await abrirSessaoEproc(config);
  const parametros = montarParametrosEproc(config, filtros);
  const init: RequestInit = {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body: parametros.toString(),
  };
  const resposta = await requisitarEproc(config, (filtros.pagina || 1) > 1 ? PAGINAR : RESULTADOS, jar, init);
  return mapearPesquisaEproc(config, await htmlResposta(config, resposta), filtros);
}

export function textoInteiroTeorEproc(html: string): string {
  const documento = new DOMParser().parseFromString(html, "text/html");
  if (!documento?.body) throw new FonteTribunalError("O portal eproc devolveu uma íntegra que não pôde ser lida.");
  for (const el of Array.from(documento.querySelectorAll("script,style,iframe,object,embed,link,meta,noscript")) as any[]) el.remove();
  for (const br of Array.from(documento.querySelectorAll("br")) as any[]) br.parentNode?.replaceChild(documento.createTextNode("\n"), br);
  for (const el of Array.from(documento.querySelectorAll("p,div,tr,li,h1,h2,h3,h4,h5,h6,table,section,article")) as any[]) el.appendChild(documento.createTextNode("\n"));
  const texto = textoLimpo(documento.body.textContent);
  if (texto.length < 80) throw new FonteTribunalError("O portal eproc não disponibilizou o inteiro teor desta decisão.");
  return texto;
}

export async function buscarInteiroTeorEproc(config: EprocConfig, id: string, anterior?: DecisaoTribunal): Promise<{ decisao: DecisaoTribunal; html: string }> {
  if (!/^\d{5,60}$/.test(id)) throw new FonteTribunalError(`O identificador da decisão do ${config.tribunal} não é válido.`, 400);
  const link = `${INTEIRO}&id_jurisprudencia=${encodeURIComponent(id)}`;
  const jar = await abrirSessaoEproc(config);
  const resposta = await requisitarEproc(config, link, jar);
  const texto = textoInteiroTeorEproc(await htmlResposta(config, resposta));
  const numero = texto.match(/\bN[ºo°]\s*(\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4})/i)?.[1];
  const linkOficial = new URL(link, config.baseUrl).toString();
  const decisao: DecisaoTribunal = {
    ...(anterior?.tribunal === config.tribunal ? anterior : {}),
    id,
    tribunal: config.tribunal,
    fonte: config.fonte,
    base: anterior?.base || "acordaos",
    tipo: anterior?.tipo || "Documento",
    numero_formatado: anterior?.numero_formatado || numero || id,
    link_oficial: linkOficial,
    documento_url: linkOficial,
  };
  return { decisao, html: textoParaHtmlSeguro(texto) };
}
