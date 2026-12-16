import { assert, assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { cifrarChaveIa, decifrarChaveIa } from "./ia-pessoal-cripto.ts";
import { tokenDeUsuario } from "./ia-pessoal.ts";
import { corpoAnthropic, corpoOpenAi, mensagemFalhaPessoal, respostaAnthropicParaOpenAi } from "./ia-provedores.ts";

const SEGREDO = "s".repeat(64);
const jwt = (payload: Record<string, unknown>) =>
  `x.${btoa(JSON.stringify(payload)).replace(/=+$/, "")}.y`;

Deno.test("a chave cifrada volta igual e não aparece no texto guardado", async () => {
  const chave = "sk-teste-1234567890abcdef";
  const a = await cifrarChaveIa(chave, SEGREDO);
  const b = await cifrarChaveIa(chave, SEGREDO);
  assert(!a.includes(chave));
  assert(a !== b, "cada gravação usa um IV novo");
  assertEquals(await decifrarChaveIa(a, SEGREDO), chave);
  await assertRejects(() => decifrarChaveIa(a, "o".repeat(64)));
});

Deno.test("rotinas automáticas nunca são tratadas como usuário", () => {
  Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", jwt({ role: "service_role" }));
  Deno.env.set("SUPABASE_ANON_KEY", jwt({ role: "anon" }));
  const futuro = Math.floor(Date.now() / 1000) + 600;
  assertEquals(tokenDeUsuario(null), null);
  assertEquals(tokenDeUsuario(""), null);
  assertEquals(tokenDeUsuario("Bearer token-de-cron"), null);
  assertEquals(tokenDeUsuario(`Bearer ${jwt({ role: "service_role" })}`), null);
  assertEquals(tokenDeUsuario(`Bearer ${jwt({ role: "anon" })}`), null);
  assertEquals(tokenDeUsuario(`Bearer ${jwt({ role: "service_role", sub: "u1", exp: futuro })}`), null);
  assertEquals(tokenDeUsuario(`Bearer ${jwt({ role: "authenticated", sub: "u1", exp: 10 })}`), null, "sessão vencida");
  const usuario = jwt({ role: "authenticated", sub: "u1", exp: futuro });
  assertEquals(tokenDeUsuario(`Bearer ${usuario}`), usuario);
});

Deno.test("OpenAI: troca o modelo, não repassa dados internos e respeita modelos sem temperatura", () => {
  const body = { _ai_usage: { authHeader: "Bearer segredo" }, model: "gemini-flash-latest", temperature: 0.2, max_tokens: 100, messages: [{ role: "user", content: "oi" }] };
  const comum = corpoOpenAi(body, "gpt-4.1-mini");
  assertEquals(comum.model, "gpt-4.1-mini");
  assertEquals(comum._ai_usage, undefined);
  assertEquals(comum.max_completion_tokens, 100);
  assertEquals(comum.max_tokens, undefined);
  assertEquals(comum.temperature, 0.2);
  assertEquals(corpoOpenAi(body, "gpt-5-mini").temperature, undefined);
  assertEquals(corpoOpenAi(body, "o3").temperature, undefined);
});

Deno.test("Anthropic: separa instruções, converte ferramentas e histórico de ferramentas", () => {
  const corpo = corpoAnthropic({
    temperature: 1.7,
    messages: [
      { role: "system", content: "Seja breve." },
      { role: "user", content: [{ type: "text", text: "Qual o prazo?" }] },
      { role: "assistant", content: null, tool_calls: [{ id: "c1", type: "function", function: { name: "buscar", arguments: '{"q":"prazo"}' } }] },
      { role: "tool", tool_call_id: "c1", content: "15 dias" },
    ],
    tools: [{ type: "function", function: { name: "buscar", description: "busca", parameters: { type: "object", properties: { q: { type: "string" } } } } }],
    tool_choice: { type: "function", function: { name: "buscar" } },
  }, "claude-x");
  assertEquals(corpo.system, "Seja breve.");
  assertEquals(corpo.temperature, 1);
  assertEquals(corpo.messages.map((m: any) => m.role), ["user", "assistant", "user"]);
  assertEquals(corpo.messages[1].content[0], { type: "tool_use", id: "c1", name: "buscar", input: { q: "prazo" } });
  assertEquals(corpo.messages[2].content[0].tool_use_id, "c1");
  assertEquals(corpo.tools[0].input_schema.properties.q.type, "string");
  assertEquals(corpo.tool_choice, { type: "tool", name: "buscar" });
  assert(corpo.max_tokens > 0);
});

Deno.test("Anthropic: resposta estruturada volta como JSON no conteúdo", () => {
  const body = { messages: [{ role: "user", content: "x" }], response_format: { type: "json_schema", json_schema: { name: "plano", schema: { type: "object", properties: { buscas: { type: "array" } } } } } };
  const corpo = corpoAnthropic(body, "claude-x");
  assertEquals(corpo.tool_choice.type, "tool");
  const r = respostaAnthropicParaOpenAi({
    content: [{ type: "tool_use", id: "t1", name: corpo.tools[0].name, input: { buscas: ["a"] } }],
    usage: { input_tokens: 10, output_tokens: 5 },
  }, body);
  assertEquals(JSON.parse(r.choices[0].message.content), { buscas: ["a"] });
  assertEquals(r.choices[0].message.tool_calls, undefined);
  assertEquals(r.usage, { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 });
});

Deno.test("Anthropic: chamada de ferramenta comum vira tool_calls", () => {
  const r = respostaAnthropicParaOpenAi({
    content: [{ type: "text", text: "vou buscar" }, { type: "tool_use", id: "t9", name: "buscar", input: { q: "a" } }],
  }, { messages: [] });
  assertEquals(r.choices[0].message.content, "vou buscar");
  assertEquals(r.choices[0].message.tool_calls[0].function, { name: "buscar", arguments: '{"q":"a"}' });
  assertEquals(r.choices[0].finish_reason, "tool_calls");
});

Deno.test("mensagem de falha explica o motivo e nunca traz a chave", () => {
  const chave = "sk-minha-chave-secreta-000111222";
  const recusada = mensagemFalhaPessoal("openai", 401, `Incorrect API key provided: ${chave}`, chave);
  assert(recusada.includes("recusou a chave"));
  assert(!recusada.includes(chave));
  const outro = mensagemFalhaPessoal("anthropic", 500, `erro interno ao usar ${chave}`, chave);
  assert(!outro.includes(chave));
  assert(mensagemFalhaPessoal("anthropic", 400, "Your credit balance is too low").includes("sem saldo"));
  assert(mensagemFalhaPessoal("gemini", 429, "RESOURCE_EXHAUSTED").includes("limite"));
  assert(recusada.includes("Gemini do escritório"));
});
