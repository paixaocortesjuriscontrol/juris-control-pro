import { geminiChatCompletionsFetch, mensagemErroIa } from "../_shared/gemini-openai-compat.ts";
import { INSTRUCOES_TRIBUNAL, montarPromptTribunal } from "./prompt_pesquisa.ts";
import type { DecisaoTribunal, FiltrosTribunal, RespostaIaTribunal, ResultadoPesquisaTribunal, TribunalCodigo } from "./tipos.ts";

const NOMES_TRIBUNAL: Record<TribunalCodigo, string> = {
  STF: "Supremo Tribunal Federal (STF)",
  STJ: "Superior Tribunal de Justiça (STJ), acervo oficial de dados abertos desde 16/12/2025",
  TRF4: "Tribunal Regional Federal da 4ª Região (TRF4)",
  TRF2: "Tribunal Regional Federal da 2ª Região (TRF2)",
};

export function ordenarMaisRecentes<T>(itens: T[], data: (x: T) => string | null | undefined): T[] {
  return [...itens].sort((a, b) => (data(b) || "").localeCompare(data(a) || ""));
}

export function filtrarCitacoes(r: RespostaIaTribunal, ids: Set<string>): RespostaIaTribunal {
  const vistos = new Set<string>();
  return { ...r, precedentes: (r.precedentes || []).filter((p) => {
    if (!ids.has(String(p.id)) || vistos.has(String(p.id))) return false;
    vistos.add(String(p.id));
    return true;
  }) };
}

export interface ReferenciasStf {
  recuperadas: Set<string>;
  citadasNosVotos: Set<string>;
}

const STF_REFERENCIA = /\b(?:ADI|ADPF|ADC|ADO|ARE|RE|AI|RMS|RCL|HC|RHC|CC|RC|MS|MI|MC|PSV|PET|RP|SLS)\s*(?:n[ºo°]\s*)?\d[\d.]{0,12}(?:\s*AgR)?\b/gi;
const STJ_REFERENCIA = /\b(?:AREsp|REsp|EREsp|EAREsp|AgInt|AgRg|Ag|EDcl|RMS|HC|RHC|CC|RC|MS|MI|MC|PET)\s*(?:n[ºo°]\s*)?\d[\d.]{0,12}\b/gi;

function normalizarReferenciaStf(valor: string): string {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function referenciasStfNoTexto(texto: string): Set<string> {
  const referencias = new Set<string>();
  for (const m of texto.matchAll(STF_REFERENCIA)) referencias.add(normalizarReferenciaStf(m[0]));
  return referencias;
}

function construirReferencias(lidas: { decisao: DecisaoTribunal; html: string }[], padrao: RegExp): ReferenciasStf {
  const recuperadas = new Set<string>();
  const citadasNosVotos = new Set<string>();
  const noTexto = (texto: string) => {
    const encontradas = new Set<string>();
    for (const m of texto.matchAll(padrao)) encontradas.add(normalizarReferenciaStf(m[0]));
    return encontradas;
  };
  for (const { decisao: d, html } of lidas) {
    for (const valor of [d.numero_formatado, `${d.classe || ""} ${d.numero_formatado}`]) {
      const normalizado = normalizarReferenciaStf(valor);
      if (normalizado) recuperadas.add(normalizado);
      for (const referencia of noTexto(valor)) recuperadas.add(referencia);
    }
    for (const referencia of noTexto(htmlParaTexto(html))) citadasNosVotos.add(referencia);
  }
  return { recuperadas, citadasNosVotos };
}

export function construirReferenciasStf(lidas: { decisao: DecisaoTribunal; html: string }[]): ReferenciasStf {
  return construirReferencias(lidas, STF_REFERENCIA);
}

export function construirReferenciasStj(lidas: { decisao: DecisaoTribunal; html: string }[]): ReferenciasStf {
  return construirReferencias(lidas, STJ_REFERENCIA);
}

export function mesclarDecisaoRecuperada(cache?: DecisaoTribunal, recuperada?: DecisaoTribunal): DecisaoTribunal | undefined {
  if (!cache) return recuperada;
  if (!recuperada) return cache;
  return { ...cache, ...recuperada };
}

export function filtrarMarkdown(md: string, ids: Set<string>, numerosDoMaterial: string, tribunal: TribunalCodigo = "STF", referencias?: ReferenciasStf) {
  let removidos = 0;
  const prefixo = `#${tribunal.toLowerCase()}-`;
  let texto = md.replace(/\[([^\]]+)\]\((#[a-z0-9]+-[^)]+)\)/gi, (tudo, rotulo, destino) => {
    const id = String(destino).replace(/^#[a-z0-9]+-/i, "");
    if (String(destino).toLowerCase().startsWith(prefixo) && ids.has(id)) return `[${rotulo}](${prefixo}${id})`;
    removidos++;
    return rotulo;
  });
  texto = texto.replace(/\[([^\]]+)\]\((?:https?:\/\/|\/)[^)]+\)/gi, (_tudo, rotulo) => { removidos++; return rotulo; });
  texto = texto.replace(/\b\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}\b/g, (n) => {
    if (numerosDoMaterial.includes(n.replace(/\D/g, ""))) return n;
    removidos++;
    return `${n} [número não conferido no acervo]`;
  });
  if ((tribunal === "STF" || tribunal === "STJ") && referencias) {
    texto = texto.replace(tribunal === "STJ" ? STJ_REFERENCIA : STF_REFERENCIA, (referencia, offset: number) => {
      const normalizada = normalizarReferenciaStf(referencia);
      if (referencias.recuperadas.has(normalizada)) return referencia;
      const contexto = texto.slice(Math.max(0, offset - 180), offset + referencia.length + 100);
      if (referencias.citadasNosVotos.has(normalizada) && /citad[oa]s?|mencionad[oa]s?|referid[oa]s?|nos?\s+votos?|na\s+ementa/i.test(contexto)) return referencia;
      removidos++;
      return `${referencia} [referência não conferida no acervo]`;
    });
  }
  return { markdown: texto, removidos };
}

const PLANO_SCHEMA = {
  type: "object", additionalProperties: false,
  properties: {
    buscas: {
      type: "array", minItems: 2, maxItems: 4,
      items: {
        type: "object", additionalProperties: false,
        properties: {
          queryString: { type: "string" },
          numeroProcesso: { type: "string" },
          relator: { type: "string" },
          orgaoJulgador: { type: "string" },
        },
        required: ["queryString", "numeroProcesso", "relator", "orgaoJulgador"],
      },
    },
  },
  required: ["buscas"],
};

async function geminiJson(instrucoes: string, entrada: string, authHeader?: string | null) {
  const r = await geminiChatCompletionsFetch({
    _ai_usage: { edgeFunction: "jurisprudencia-tribunais", authHeader },
    model: Deno.env.get("GEMINI_MODEL") || "gemini-flash-latest",
    temperature: 0.2,
    messages: [{ role: "system", content: instrucoes }, { role: "user", content: entrada }],
    response_format: { type: "json_schema", json_schema: { name: "plano_pesquisa_tribunal", schema: PLANO_SCHEMA, strict: true } },
  });
  if (!r.ok) throw new Error(`gemini ${r.status} ${await mensagemErroIa(r)}`);
  const d = await r.json();
  return JSON.parse(d.choices[0].message.content);
}

async function geminiTexto(instrucoes: string, entrada: string, authHeader?: string | null): Promise<string> {
  const r = await geminiChatCompletionsFetch({
    _ai_usage: { edgeFunction: "jurisprudencia-tribunais", authHeader },
    model: Deno.env.get("GEMINI_MODEL") || "gemini-flash-latest",
    temperature: 0.2,
    messages: [{ role: "system", content: instrucoes }, { role: "user", content: entrada }],
  });
  if (!r.ok) throw new Error(`gemini ${r.status} ${await mensagemErroIa(r)}`);
  const d = await r.json();
  return String(d.choices[0].message.content || "").trim();
}

function htmlParaTexto(html: string): string {
  return html.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n\n").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

interface ConsultaIaArgs {
  tribunal: TribunalCodigo;
  pergunta: string;
  filtros: FiltrosTribunal;
  anterior?: string;
  /** cabeçalho de quem perguntou, para a escolha entre IA do escritório e pessoal */
  authHeader?: string | null;
  pesquisar: (f: FiltrosTribunal) => Promise<ResultadoPesquisaTribunal>;
  lerInteiroTeor: (id: string, recuperada: DecisaoTribunal) => Promise<{ decisao: DecisaoTribunal; html: string }>;
}

export async function consultaIaTribunal(args: ConsultaIaArgs) {
  const plano = await geminiJson(
    `Planeje de duas a quatro pesquisas jurisprudenciais no ${NOMES_TRIBUNAL[args.tribunal]}. Use vocabulário jurídico preciso, variações e sinônimos. Não invente números, relatores ou órgãos. Se a pergunta não indicar esses campos, devolva-os vazios.`,
    `Pergunta: ${args.pergunta}\nFiltros já escolhidos: ${JSON.stringify(args.filtros)}`,
    args.authHeader,
  );
  const planejadas = Array.isArray(plano.buscas) && plano.buscas.length
    ? plano.buscas.slice(0, 4)
    : [{ queryString: args.pergunta, numeroProcesso: "", relator: "", orgaoJulgador: "" }];
  const encontradas = new Map<string, DecisaoTribunal>();
  const buscas: unknown[] = [];
  for (let i = 0; i < planejadas.length; i++) {
    const b = planejadas[i];
    const filtros: FiltrosTribunal = {
      ...args.filtros,
      termo: String(b.queryString || args.pergunta).slice(0, 500),
      numeroProcesso: String(b.numeroProcesso || "").slice(0, 100) || undefined,
      relator: String(b.relator || "").slice(0, 150) || args.filtros.relator,
      orgaoJulgador: String(b.orgaoJulgador || "").slice(0, 150) || args.filtros.orgaoJulgador,
      pagina: 1,
      tamanho: 20,
      ordenacao: i % 2 === 0 ? "relevancia" : "data_desc",
    };
    try {
      const r = await args.pesquisar(filtros);
      for (const d of r.decisoes) if (!encontradas.has(d.id)) encontradas.set(d.id, d);
      buscas.push({ filtros, total: r.total, retornados: r.decisoes.length });
    } catch (e) {
      buscas.push({ filtros, erro: e instanceof Error ? e.message : "A busca falhou." });
    }
  }
  const ordenadas = ordenarMaisRecentes([...encontradas.values()], (d) => d.dta_julgamento || d.dta_publicacao);
  if (!ordenadas.length) {
    return { resposta: null, precedentes: [], buscas, falhas: [], aviso: `Nenhuma decisão foi encontrada no ${args.tribunal} com esses critérios. Tente outros termos ou filtros.` };
  }

  const lidas: { decisao: DecisaoTribunal; html: string }[] = [];
  const falhas: { id: string; numero: string; erro: string }[] = [];
  for (const d of ordenadas.slice(0, args.tribunal === "STJ" ? 40 : 8)) {
    if (lidas.length >= 8) break;
    try {
      const r = await args.lerInteiroTeor(d.id, d);
      lidas.push(r);
    } catch (e) {
      falhas.push({ id: d.id, numero: d.numero_formatado, erro: e instanceof Error ? e.message : "A íntegra não foi recuperada." });
    }
  }
  if (!lidas.length) {
    return { resposta: null, precedentes: [], buscas, falhas, aviso: `A pesquisa encontrou decisões, mas o ${args.tribunal} não disponibilizou as íntegras. Nenhuma decisão será apresentada como lida.` };
  }
  const material = lidas.map(({ decisao: d, html }) => [
    `ID: ${d.id}`, `PROCESSO: ${d.numero_formatado}`, `TIPO: ${d.tipo}`,
    `ÓRGÃO: ${d.orgao_judicante || "não informado"}`, `RELATOR: ${d.relator || "não informado"}`,
    `JULGAMENTO: ${d.dta_julgamento || "não informado"}`, `PUBLICAÇÃO: ${d.dta_publicacao || "não informado"}`,
    `LINK: #${args.tribunal.toLowerCase()}-${d.id}`, `EMENTA: ${d.ementa || "não informada"}`,
    `INTEIRO TEOR:\n${htmlParaTexto(html).slice(0, 9000)}`,
  ].join("\n")).join("\n\n================\n\n");
  const prompt = montarPromptTribunal({
    tribunal: NOMES_TRIBUNAL[args.tribunal],
    pergunta: args.pergunta,
    filtros: JSON.stringify(args.filtros),
    buscas: JSON.stringify(buscas),
    material,
    anterior: args.anterior,
    corte: args.tribunal === "STJ" ? "acervo oficial de dados abertos desde 16/12/2025, com atualização diária; não é uma consulta ao vivo ao SCON" : undefined,
  });
  const bruto = await geminiTexto(INSTRUCOES_TRIBUNAL, prompt, args.authHeader);
  const filtrado = filtrarMarkdown(
    bruto,
    new Set(lidas.map((x) => x.decisao.id)),
    lidas.map((x) => `${x.decisao.numero_formatado}${htmlParaTexto(x.html)}`.replace(/\D/g, "")).join(" "),
    args.tribunal,
    args.tribunal === "STF" ? construirReferenciasStf(lidas) : args.tribunal === "STJ" ? construirReferenciasStj(lidas) : undefined,
  );
  const ressalvas = falhas.map((f) => `A íntegra de ${f.numero} não foi recuperada; essa decisão não foi usada como leitura.`);
  return {
    resposta: {
      markdown: filtrado.markdown, removidos: filtrado.removidos,
      resumo: "", tese: [], precedentes: [], citados_nos_votos: [], pendencias: [], divergencias: [], ressalvas,
    } satisfies RespostaIaTribunal,
    precedentes: lidas.map((x) => x.decisao),
    buscas,
    falhas,
  };
}
