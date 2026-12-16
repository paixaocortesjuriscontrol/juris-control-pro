export type FornecedorIa = "gemini" | "openai" | "anthropic";

export interface StatusIaPessoal {
  configurada: boolean;
  ativo: boolean;
  fornecedor?: FornecedorIa;
  modelo?: string;
  modelo_avancado?: string | null;
  chave_final?: string;
  testado_em?: string | null;
  ultimo_erro?: string | null;
  atualizado_em?: string | null;
}

export interface ModeloIa { id: string; nome: string }

export const FORNECEDORES_IA: { codigo: FornecedorIa; nome: string; curto: string; ondeObterChave: string }[] = [
  { codigo: "gemini", nome: "Google Gemini", curto: "Gemini", ondeObterChave: "https://aistudio.google.com/apikey" },
  { codigo: "openai", nome: "OpenAI (ChatGPT)", curto: "ChatGPT", ondeObterChave: "https://platform.openai.com/api-keys" },
  { codigo: "anthropic", nome: "Anthropic (Claude)", curto: "Claude", ondeObterChave: "https://console.anthropic.com/settings/keys" },
];

export const ROTULO_IA_ESCRITORIO = "Gemini do escritório";

/** Texto do aviso que diz qual IA vai responder. */
export function rotuloIaEmUso(status: StatusIaPessoal | null | undefined): string {
  if (!status?.configurada || !status.ativo || !status.fornecedor) return ROTULO_IA_ESCRITORIO;
  const f = FORNECEDORES_IA.find((x) => x.codigo === status.fornecedor);
  return `Sua IA pessoal: ${f?.curto ?? status.fornecedor}`;
}

/** As falhas da IA pessoal chegam do servidor com este começo de frase. */
export function ehFalhaIaPessoal(mensagem: string | null | undefined): boolean {
  return /sua IA pessoal/i.test(mensagem ?? "");
}
