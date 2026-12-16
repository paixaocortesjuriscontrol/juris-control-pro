// Configuração da IA pessoal de cada advogado: salvar (testando antes),
// testar, alternar com o Gemini do escritório e remover.
// A chave entra por aqui, é cifrada e nunca volta para o navegador.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { cifrarChaveIa, decifrarChaveIa } from "../_shared/ia-pessoal-cripto.ts";
import { chatCompletionsComCredencial, mensagemErroIa } from "../_shared/gemini-openai-compat.ts";
import { listarModelosIa, mensagemFalhaPessoal, type FornecedorIa } from "../_shared/ia-provedores.ts";
import type { CredencialPessoal } from "../_shared/ia-pessoal.ts";

const Fornecedor = z.enum(["gemini", "openai", "anthropic"]);
const Chave = z.string().trim().min(20).max(400).regex(/^\S+$/, "A chave não pode ter espaços.");
const Modelo = z.string().trim().min(2).max(120).regex(/^[A-Za-z0-9._:\-/]+$/);

const Pedido = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("status") }),
  z.object({ acao: z.literal("modelos"), fornecedor: Fornecedor, chave: Chave.optional() }),
  z.object({
    acao: z.literal("salvar"),
    fornecedor: Fornecedor,
    chave: Chave.optional(),
    modelo: Modelo,
    modelo_avancado: Modelo.nullish(),
    aceite_sigilo: z.literal(true),
  }),
  z.object({ acao: z.literal("testar") }),
  z.object({ acao: z.literal("alternar"), ativo: z.boolean() }),
  z.object({ acao: z.literal("remover") }),
]);

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const COLUNAS_PUBLICAS = "fornecedor, modelo, modelo_avancado, chave_final, ativo, testado_em, ultimo_erro, aceite_sigilo_em, updated_at";

function resumo(linha: any) {
  if (!linha) return { configurada: false, ativo: false };
  return {
    configurada: true,
    ativo: Boolean(linha.ativo),
    fornecedor: linha.fornecedor,
    modelo: linha.modelo,
    modelo_avancado: linha.modelo_avancado,
    chave_final: linha.chave_final,
    testado_em: linha.testado_em,
    ultimo_erro: linha.ultimo_erro,
    atualizado_em: linha.updated_at,
  };
}

/** Faz uma pergunta mínima com a credencial; devolve null se respondeu ou a mensagem do motivo. */
async function testarCredencial(cred: CredencialPessoal): Promise<string | null> {
  const modelos = [cred.modelo, ...(cred.modeloAvancado && cred.modeloAvancado !== cred.modelo ? [cred.modeloAvancado] : [])];
  for (const modelo of modelos) {
    const r = await chatCompletionsComCredencial(
      { messages: [{ role: "user", content: "Responda apenas: ok" }], max_tokens: 64 },
      { ...cred, modelo, modeloAvancado: null },
    );
    if (!r.ok) return `${await mensagemErroIa(r)} (modelo ${modelo})`;
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  try {
    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) return json({ error: "Sua sessão expirou. Entre novamente." }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    // deno-lint-ignore no-explicit-any
    const admin: any = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(auth.slice(7));
    if (authError || !authData?.user) return json({ error: "Sua sessão expirou. Entre novamente." }, 401);
    const userId = authData.user.id;

    let bruto: unknown;
    try { bruto = await req.json(); } catch { return json({ error: "Pedido inválido." }, 400); }
    const pedido = Pedido.safeParse(bruto);
    if (!pedido.success) {
      const campos = pedido.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      if (campos.chave) return json({ error: "A chave informada não parece válida. Confira se copiou a chave inteira, sem espaços." }, 400);
      if (campos.aceite_sigilo) return json({ error: "Confirme o aviso de sigilo para ativar a IA pessoal." }, 400);
      return json({ error: "Os dados enviados não são válidos.", campos }, 400);
    }
    const p = pedido.data;
    const tabela = () => admin.from("ia_pessoal_usuario");

    // Toda leitura e escrita é sempre da linha do próprio usuário.
    const { data: atual, error: erroAtual } = await tabela().select(`${COLUNAS_PUBLICAS}, chave_cifrada`).eq("user_id", userId).maybeSingle();
    if (erroAtual) throw erroAtual;

    const chaveGuardada = async (fornecedor: FornecedorIa): Promise<string | null> => {
      if (!atual || atual.fornecedor !== fornecedor) return null;
      try { return await decifrarChaveIa(atual.chave_cifrada); } catch { return null; }
    };

    if (p.acao === "status") return json(resumo(atual));

    if (p.acao === "modelos") {
      const chave = p.chave ?? await chaveGuardada(p.fornecedor);
      if (!chave) return json({ error: "Informe a chave para consultar os modelos." }, 400);
      const r = await listarModelosIa(p.fornecedor, chave);
      if (!r.ok) return json({ error: mensagemFalhaPessoal(p.fornecedor, r.status, r.bruto, chave).replace(/ Para continuar agora[\s\S]*$/, "") }, 400);
      if (!r.modelos.length) return json({ error: "A chave foi aceita, mas a conta não tem nenhum modelo de conversa disponível." }, 400);
      return json({ modelos: r.modelos });
    }

    if (p.acao === "salvar") {
      const chave = p.chave ?? await chaveGuardada(p.fornecedor);
      if (!chave) return json({ error: "Informe a chave do fornecedor escolhido." }, 400);
      const cred: CredencialPessoal = {
        userId, fornecedor: p.fornecedor, chave, modelo: p.modelo, modeloAvancado: p.modelo_avancado ?? null,
      };
      const falha = await testarCredencial(cred);
      if (falha) return json({ error: `A chave não foi salva. ${falha.replace(/ Para continuar agora[^(]*/, " ")}`.trim() }, 400);
      const agora = new Date().toISOString();
      const { data: salva, error } = await tabela().upsert({
        user_id: userId,
        fornecedor: p.fornecedor,
        modelo: p.modelo,
        modelo_avancado: p.modelo_avancado ?? null,
        chave_cifrada: await cifrarChaveIa(chave),
        chave_final: chave.slice(-4),
        ativo: true,
        aceite_sigilo_em: agora,
        testado_em: agora,
        ultimo_erro: null,
      }, { onConflict: "user_id" }).select(COLUNAS_PUBLICAS).single();
      if (error) throw error;
      return json(resumo(salva));
    }

    if (!atual) return json({ error: "Você ainda não cadastrou uma IA pessoal." }, 404);

    if (p.acao === "testar") {
      let chave: string;
      try { chave = await decifrarChaveIa(atual.chave_cifrada); }
      catch { return json({ error: "Não foi possível abrir a chave guardada. Cadastre a chave de novo." }, 400); }
      const falha = await testarCredencial({
        userId, fornecedor: atual.fornecedor, chave, modelo: atual.modelo, modeloAvancado: atual.modelo_avancado,
      });
      const { data: nova, error } = await tabela()
        .update({ testado_em: new Date().toISOString(), ultimo_erro: falha ? falha.slice(0, 500) : null })
        .eq("user_id", userId).select(COLUNAS_PUBLICAS).single();
      if (error) throw error;
      return json({ ...resumo(nova), teste_ok: !falha, teste_erro: falha });
    }

    if (p.acao === "alternar") {
      const { data: nova, error } = await tabela().update({ ativo: p.ativo }).eq("user_id", userId).select(COLUNAS_PUBLICAS).single();
      if (error) throw error;
      return json(resumo(nova));
    }

    // remover
    const { error } = await tabela().delete().eq("user_id", userId);
    if (error) throw error;
    return json(resumo(null));
  } catch (e) {
    console.error("ia-pessoal", (e as Error)?.message);
    return json({ error: "Não foi possível concluir agora. Tente de novo." }, 500);
  }
});
