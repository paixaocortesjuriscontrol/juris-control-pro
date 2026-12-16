// Adaptadores da IA pessoal: recebem o pedido no formato OpenAI (o mesmo que
// as funções já montam para o módulo compartilhado) e devolvem a resposta
// nesse mesmo formato, seja qual for o fornecedor.

export type FornecedorIa = "gemini" | "openai" | "anthropic";

export const ROTULO_FORNECEDOR: Record<FornecedorIa, string> = {
  gemini: "Google Gemini",
  openai: "OpenAI",
  anthropic: "Anthropic Claude",
};

export interface ResultadoProvedor {
  ok: boolean;
  status: number;
  /** resposta no formato chat.completion, quando ok */
  dados?: any;
  /** texto bruto do erro do fornecedor, quando não ok */
  bruto?: string;
}

const AVISO_VOLTAR = " Para continuar agora, abra Minha conta > Inteligência artificial e escolha o Gemini do escritório.";

/** Remove a chave de qualquer texto antes de ele sair do servidor. */
export function semChave(texto: string, chave: string): string {
  if (!chave) return texto;
  return texto.split(chave).join("***");
}

/** Mensagem em português para uma falha da IA pessoal; nunca contém a chave. */
export function mensagemFalhaPessoal(fornecedor: FornecedorIa, status: number, bruto: string, chave = ""): string {
  const nome = ROTULO_FORNECEDOR[fornecedor];
  const texto = semChave(bruto || "", chave);
  const baixo = texto.toLowerCase();
  let motivo: string;
  if (status === 401 || status === 403 || baixo.includes("api key not valid") || baixo.includes("invalid x-api-key") || baixo.includes("incorrect api key")) {
    motivo = "recusou a chave (inválida, revogada ou sem permissão)";
  } else if (status === 402 || baixo.includes("insufficient_quota") || baixo.includes("credit balance") || baixo.includes("billing") || baixo.includes("prepayment credits")) {
    motivo = "está sem saldo ou sem créditos na sua conta";
  } else if (status === 429 || baixo.includes("resource_exhausted") || baixo.includes("rate limit")) {
    motivo = "atingiu o limite de uso da sua conta; aguarde um pouco";
  } else if (status === 404) {
    motivo = "não encontrou o modelo escolhido na sua conta";
  } else if (status === 0) {
    motivo = `não respondeu (${texto.slice(0, 200)})`;
  } else {
    motivo = `respondeu com erro ${status}: ${texto.replace(/\s+/g, " ").slice(0, 300)}`;
  }
  return `Sua IA pessoal (${nome}) ${motivo}.${AVISO_VOLTAR}`;
}

function textoDoConteudo(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((c: any) => c?.text ?? c?.input_text ?? "").filter(Boolean).join("\n");
  }
  return "";
}

// ---------------------------------------------------------------- OpenAI

const SEM_TEMPERATURA = /^(o\d|gpt-5)/i;

export function corpoOpenAi(body: any, modelo: string): any {
  const { _ai_usage: _u, model: _m, max_tokens, ...resto } = body ?? {};
  const saida: any = { ...resto, model: modelo };
  if (typeof max_tokens === "number") saida.max_completion_tokens = max_tokens;
  if (SEM_TEMPERATURA.test(modelo)) {
    delete saida.temperature;
    delete saida.top_p;
  }
  return saida;
}

export async function chamarOpenAi(body: any, chave: string, modelo: string): Promise<ResultadoProvedor> {
  const enviar = (corpo: any) =>
    fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${chave}` },
      body: JSON.stringify(corpo),
    });
  let corpo = corpoOpenAi(body, modelo);
  let resp = await enviar(corpo);
  if (resp.status === 400) {
    const bruto = await resp.text();
    const baixo = bruto.toLowerCase();
    let repetir = false;
    if ((baixo.includes("temperature") || baixo.includes("top_p")) && ("temperature" in corpo || "top_p" in corpo)) {
      corpo = { ...corpo };
      delete corpo.temperature;
      delete corpo.top_p;
      repetir = true;
    } else if (corpo.response_format?.type === "json_schema" && (baixo.includes("schema") || baixo.includes("response_format"))) {
      // modelo ou esquema sem suporte a saída estrita: pede JSON simples com o esquema nas instruções
      const esquema = JSON.stringify(corpo.response_format.json_schema?.schema ?? {});
      corpo = {
        ...corpo,
        response_format: { type: "json_object" },
        messages: [
          ...(corpo.messages ?? []),
          { role: "system", content: `Responda somente com um objeto JSON válido que siga este esquema: ${esquema}` },
        ],
      };
      repetir = true;
    }
    if (!repetir) return { ok: false, status: 400, bruto };
    resp = await enviar(corpo);
  }
  if (!resp.ok) return { ok: false, status: resp.status, bruto: await resp.text() };
  return { ok: true, status: 200, dados: await resp.json() };
}

// ------------------------------------------------------------- Anthropic

const FERRAMENTA_JSON = "responder_em_json";

export function corpoAnthropic(body: any, modelo: string): any {
  const sistema: string[] = [];
  const mensagens: any[] = [];
  for (const m of body?.messages ?? []) {
    const texto = textoDoConteudo(m.content);
    if (m.role === "system") {
      if (texto) sistema.push(texto);
      continue;
    }
    if (m.role === "tool") {
      mensagens.push({
        role: "user",
        content: [{ type: "tool_result", tool_use_id: m.tool_call_id || "call_1", content: texto || "(sem conteúdo)" }],
      });
      continue;
    }
    if (m.role === "assistant") {
      const blocos: any[] = [];
      if (texto) blocos.push({ type: "text", text: texto });
      for (const tc of m.tool_calls ?? []) {
        let entrada: unknown = {};
        try { entrada = JSON.parse(tc?.function?.arguments || "{}"); } catch { /* argumentos inválidos viram objeto vazio */ }
        blocos.push({ type: "tool_use", id: tc.id || "call_1", name: tc?.function?.name, input: entrada });
      }
      if (blocos.length) mensagens.push({ role: "assistant", content: blocos });
      continue;
    }
    mensagens.push({ role: "user", content: [{ type: "text", text: texto || "(sem conteúdo)" }] });
  }

  const saida: any = {
    model: modelo,
    max_tokens: typeof body?.max_tokens === "number" ? body.max_tokens : 8192,
    messages: mensagens,
  };
  if (typeof body?.temperature === "number") saida.temperature = Math.max(0, Math.min(1, body.temperature));

  const ferramentas = (body?.tools ?? [])
    .filter((t: any) => t?.type === "function" && t?.function)
    .map((t: any) => ({
      name: t.function.name,
      description: t.function.description,
      input_schema: t.function.parameters ?? { type: "object", properties: {} },
    }));
  const escolha = body?.tool_choice;
  const rf = body?.response_format;

  if (ferramentas.length && escolha !== "none") {
    saida.tools = ferramentas;
    if (escolha && typeof escolha === "object" && escolha.type === "function") {
      saida.tool_choice = { type: "tool", name: escolha.function?.name };
    } else if (escolha === "required") {
      saida.tool_choice = { type: "any" };
    }
  } else if (rf?.type === "json_schema" && rf?.json_schema?.schema) {
    // saída estruturada: uma ferramenta obrigatória cujo argumento é a resposta
    saida.tools = [{
      name: FERRAMENTA_JSON,
      description: "Devolve a resposta final no formato pedido.",
      input_schema: rf.json_schema.schema,
    }];
    saida.tool_choice = { type: "tool", name: FERRAMENTA_JSON };
  } else if (rf?.type === "json_object") {
    sistema.push("Responda somente com um objeto JSON válido, sem texto antes ou depois e sem cercas de código.");
  }
  if (sistema.length) saida.system = sistema.join("\n\n");
  return saida;
}

function semCercas(texto: string): string {
  const m = texto.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return m ? m[1] : texto;
}

export function respostaAnthropicParaOpenAi(dados: any, body: any): any {
  let texto = "";
  const chamadas: any[] = [];
  for (const bloco of dados?.content ?? []) {
    if (bloco?.type === "text") texto += bloco.text ?? "";
    if (bloco?.type === "tool_use") {
      if (bloco.name === FERRAMENTA_JSON) {
        texto = JSON.stringify(bloco.input ?? {});
      } else {
        chamadas.push({
          id: bloco.id,
          type: "function",
          function: { name: bloco.name, arguments: JSON.stringify(bloco.input ?? {}) },
        });
      }
    }
  }
  if (body?.response_format?.type === "json_object") texto = semCercas(texto);
  const entrada = dados?.usage?.input_tokens ?? 0;
  const saida = dados?.usage?.output_tokens ?? 0;
  return {
    id: dados?.id ?? `anthropic-${Date.now()}`,
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model: dados?.model,
    choices: [{
      index: 0,
      message: {
        role: "assistant",
        content: texto || null,
        ...(chamadas.length ? { tool_calls: chamadas } : {}),
      },
      finish_reason: chamadas.length ? "tool_calls" : dados?.stop_reason === "max_tokens" ? "length" : "stop",
    }],
    usage: { prompt_tokens: entrada, completion_tokens: saida, total_tokens: entrada + saida },
  };
}

const CABECALHOS_ANTHROPIC = (chave: string) => ({
  "Content-Type": "application/json",
  "x-api-key": chave,
  "anthropic-version": "2023-06-01",
});

export async function chamarAnthropic(body: any, chave: string, modelo: string): Promise<ResultadoProvedor> {
  const enviar = (corpo: any) =>
    fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: CABECALHOS_ANTHROPIC(chave),
      body: JSON.stringify(corpo),
    });
  let corpo = corpoAnthropic(body, modelo);
  let resp = await enviar(corpo);
  if (resp.status === 400) {
    const bruto = await resp.text();
    if (bruto.toLowerCase().includes("max_tokens") && corpo.max_tokens > 4096) {
      corpo = { ...corpo, max_tokens: 4096 };
      resp = await enviar(corpo);
    } else {
      return { ok: false, status: 400, bruto };
    }
  }
  if (!resp.ok) return { ok: false, status: resp.status, bruto: await resp.text() };
  return { ok: true, status: 200, dados: respostaAnthropicParaOpenAi(await resp.json(), body) };
}

// ------------------------------------------------------ lista de modelos

export interface ModeloIa { id: string; nome: string }

const FORA_OPENAI = /(audio|realtime|image|tts|transcribe|embedding|search|instruct|moderation|whisper|dall|codex|computer)/i;
const FORA_GEMINI = /(embedding|image|tts|audio|live|aqa|imagen|veo|robotics|computer)/i;

/** Consulta, com a chave do próprio advogado, os modelos de conversa que a conta dele alcança. */
export async function listarModelosIa(fornecedor: FornecedorIa, chave: string): Promise<{ ok: true; modelos: ModeloIa[] } | { ok: false; status: number; bruto: string }> {
  let resp: Response;
  if (fornecedor === "openai") {
    resp = await fetch("https://api.openai.com/v1/models", { headers: { Authorization: `Bearer ${chave}` } });
  } else if (fornecedor === "anthropic") {
    resp = await fetch("https://api.anthropic.com/v1/models?limit=100", { headers: CABECALHOS_ANTHROPIC(chave) });
  } else {
    resp = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": chave } });
  }
  if (!resp.ok) return { ok: false, status: resp.status, bruto: await resp.text() };
  const dados = await resp.json();
  let modelos: ModeloIa[] = [];
  if (fornecedor === "openai") {
    modelos = (dados?.data ?? [])
      .map((m: any) => String(m?.id ?? ""))
      .filter((id: string) => /^(gpt-|o\d|chatgpt-)/i.test(id) && !FORA_OPENAI.test(id))
      .map((id: string) => ({ id, nome: id }));
  } else if (fornecedor === "anthropic") {
    modelos = (dados?.data ?? [])
      .filter((m: any) => m?.id)
      .map((m: any) => ({ id: String(m.id), nome: String(m.display_name || m.id) }));
  } else {
    modelos = (dados?.models ?? [])
      .filter((m: any) => (m?.supportedGenerationMethods ?? []).includes("generateContent"))
      .map((m: any) => ({ id: String(m.name ?? "").replace(/^models\//, ""), nome: String(m.displayName || m.name || "") }))
      .filter((m: ModeloIa) => m.id.startsWith("gemini") && !FORA_GEMINI.test(m.id));
  }
  modelos.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { numeric: true }));
  return { ok: true, modelos };
}
