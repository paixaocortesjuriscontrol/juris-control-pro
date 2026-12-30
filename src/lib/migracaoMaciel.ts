import { formatarCnj, semAcento, type LinhaLote } from "./loteProcessosSantander";

export const CLIENTES_MACIEL = {
  PROTEGE: "Protege S.A. Proteção e Transporte de Valores",
  PROAIR: "PROAIR",
  SEG: "SEG",
  PROSESP: "PROSESP",
  MARCELO: "Marcelo Baptista de Oliveira",
} as const;

export type ClienteMaciel = keyof typeof CLIENTES_MACIEL;

export const RESPONSAVEIS_MACIEL = ["Isabela Ribeiro", "Gisele Santos"];

const texto = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return `${String(v.getDate()).padStart(2, "0")}/${String(v.getMonth() + 1).padStart(2, "0")}/${v.getFullYear()}`;
  }
  return String(v).trim();
};

const CAMPOS_OBSERVACOES = [
  "Processo Principal?",
  "Estabelecimento",
  "Empresa",
  "Data de Início",
  "Data de cadastro",
  "Área de Negócio",
  "Centro de Custo",
  "Adverso Principal",
  "Data baixa financeira",
  "Motivo Encerramento",
  "Escritório Credenciado Principal",
  "Data de Encerramento",
  "Data Atribuição Escritório",
  "Advogados do Cliente",
  "Empresa Variante",
  "Conteúdo Econômico",
  "Classificação de Faturamento",
  "Contrato Diferenciado",
  "Transição",
];

/** Consolida as grafias do cliente sem misturar PROSESP, SEG, PROAIR e a pessoa física. */
export function clienteMaciel(cliente: unknown, empresa: unknown): ClienteMaciel | null {
  const c = semAcento(texto(cliente));
  const e = semAcento(texto(empresa));
  if (c.includes("MARCELO BAPTISTA")) return "MARCELO";
  if (c.includes("PROAIR") || e.includes("PROAIR")) return "PROAIR";
  if (/\bSEG\b/.test(c)) return "SEG";
  if (e.includes("PROSESP")) return "PROSESP";
  if (c.includes("PROTEGE") && (c.includes("SERVICOS ESPECIAIS") || c.includes("SERVICO ESPECIAL"))) return "PROSESP";
  if (c.includes("PROTEGE") || c.includes("PPROTEGE") || e.includes("PROTEGE")) return "PROTEGE";
  return null;
}

export function ehCabecalhoMaciel(cabecalho: unknown[]): boolean {
  const colunas = new Set(cabecalho.map((c) => semAcento(texto(c))));
  return colunas.has("SERIAL IMPORT") && colunas.has("NUMERO ATUAL DO PROCESSO") && colunas.has("CLIENTE PRINCIPAL");
}

function tribunalDoCnj(numero: string): string {
  const d = numero.replace(/\D/g, "");
  if (d.length !== 20 || d[13] !== "5") return "";
  const regiao = Number(d.slice(14, 16));
  return regiao > 0 ? `TRT${regiao}` : "";
}

export function observacoesMaciel(reg: Record<string, unknown>): string {
  const linhas = CAMPOS_OBSERVACOES
    .map((campo) => [campo, texto(reg[campo])] as const)
    .filter(([, valor]) => valor)
    .map(([campo, valor]) => `${campo}: ${valor}`);
  return linhas.length ? ["Informações da migração Maciel:", ...linhas].join("\n") : "";
}

/** Converte a aba "Arquivo Ativos Projuris" da migração Maciel em linhas do envio em lote. */
export function lerLinhasMaciel(linhas: unknown[][]): LinhaLote[] {
  const [cab = [], ...dados] = linhas;
  const nomes = cab.map((c) => texto(c));
  const out: LinhaLote[] = [];

  dados.forEach((row, i) => {
    if (!row || row.every((c) => c === null || c === undefined || texto(c) === "")) return;
    const reg: Record<string, unknown> = {};
    nomes.forEach((nome, j) => { if (nome) reg[nome] = row[j]; });

    const item: LinhaLote = { linha: i + 2, campos: {} };
    const numero = formatarCnj(reg["Numero atual do processo"]);
    const cliente = clienteMaciel(reg["Cliente Principal"], reg["Empresa"]);
    if (!numero) item.erro = "Número do processo inválido";
    if (!cliente) item.erro = `Cliente não reconhecido (${texto(reg["Cliente Principal"]) || "sem nome"})`;

    const campos: Record<string, any> = {
      area: "trabalhista",
      justica: "Trabalhista",
      _clienteCriar: true,
      _migracaoMaciel: true,
      _responsaveis: RESPONSAVEIS_MACIEL,
    };
    if (numero) campos.numero = numero;
    if (cliente) {
      campos._cliente = CLIENTES_MACIEL[cliente];
      campos._clienteTipo = cliente === "MARCELO" ? "pessoa_fisica" : "pessoa_juridica";
    }
    const tribunal = numero ? tribunalDoCnj(numero) : "";
    if (tribunal) campos.tribunal = tribunal;

    const set = (campo: string, valor: unknown) => { const v = texto(valor); if (v) campos[campo] = v; };
    set("pasta_cliente", reg["Pasta"]);
    set("identificador_projuris", reg["Serial Import"]);
    set("assunto", reg["Tipo de Ação"]);
    set("natureza", reg["Natureza"]);
    set("fase", reg["Fase Atual"]);
    set("probabilidade", reg["Prognóstico"]);
    set("tipo_processo", reg["Tipo de Processo"]);
    set("natureza_financeira", reg["Natureza Financeira"]);
    set("responsaveis_projuris", reg["Advogado Principal da Pasta"]);
    set("polo_ativo", reg["Autor"]);
    set("polo_passivo", reg["Réu"]);
    set("observacoes_processo", observacoesMaciel(reg));

    item.campos = campos;
    out.push(item);
  });
  return out;
}
