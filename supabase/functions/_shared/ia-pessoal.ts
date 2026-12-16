// Decide, a cada pedido de IA, se a chamada usa o Gemini do escritório ou a
// IA pessoal de quem pediu. Só pedidos feitos por um usuário com sessão
// conferida podem usar chave pessoal; rotinas automáticas (cron, credencial
// de serviço, sem cabeçalho) ficam sempre no escritório.

import { createClient } from "npm:@supabase/supabase-js@2";
import { decifrarChaveIa } from "./ia-pessoal-cripto.ts";
import type { FornecedorIa } from "./ia-provedores.ts";

export interface CredencialPessoal {
  userId: string;
  fornecedor: FornecedorIa;
  chave: string;
  modelo: string;
  modeloAvancado: string | null;
  /** há uma falha anotada na configuração, a limpar no próximo sucesso */
  temErro?: boolean;
}

export type EscolhaIa =
  | { tipo: "escritorio" }
  | { tipo: "pessoal"; credencial: CredencialPessoal }
  | { tipo: "erro"; mensagem: string };

function payloadDoJwt(token: string): { sub?: string; role?: string; exp?: number } | null {
  const partes = token.split(".");
  if (partes.length !== 3) return null;
  try {
    const pad = "=".repeat((4 - (partes[1].length % 4)) % 4);
    return JSON.parse(atob((partes[1] + pad).replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return null;
  }
}

/**
 * Devolve o token quando o cabeçalho PARECE ser de um usuário com sessão.
 * É só um atalho para descartar cron e credencial de serviço sem ir à rede:
 * a assinatura é conferida depois, com getUser.
 */
export function tokenDeUsuario(authHeader: string | null | undefined): string | null {
  if (!authHeader) return null;
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  if (token === Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || token === Deno.env.get("SUPABASE_ANON_KEY")) return null;
  const p = payloadDoJwt(token);
  if (!p?.sub || p.role !== "authenticated") return null;
  if (typeof p.exp === "number" && p.exp * 1000 < Date.now()) return null;
  return token;
}

// deno-lint-ignore no-explicit-any
let admin: any = null;
function clienteAdmin() {
  if (!admin) {
    admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return admin;
}

// Guarda só "este token pertence a este usuário"; a configuração é lida a cada
// pedido para que desligar a IA pessoal valha imediatamente.
const usuarioPorToken = new Map<string, { userId: string; ate: number }>();

async function usuarioDoToken(token: string): Promise<string | null> {
  const agora = Date.now();
  const guardado = usuarioPorToken.get(token);
  if (guardado && guardado.ate > agora) return guardado.userId;
  const { data, error } = await clienteAdmin().auth.getUser(token);
  if (error || !data?.user?.id) return null;
  if (usuarioPorToken.size > 500) usuarioPorToken.clear();
  usuarioPorToken.set(token, { userId: data.user.id, ate: agora + 5 * 60_000 });
  return data.user.id;
}

const ERRO_CONFERENCIA = "Não foi possível conferir a configuração da sua IA pessoal agora. Tente de novo em instantes.";

export async function resolverCredencialIa(authHeader: string | null | undefined): Promise<EscolhaIa> {
  const token = tokenDeUsuario(authHeader);
  if (!token) return { tipo: "escritorio" };
  let userId: string | null = null;
  try {
    userId = await usuarioDoToken(token);
    if (!userId) return { tipo: "escritorio" };
    const { data, error } = await clienteAdmin()
      .from("ia_pessoal_usuario")
      .select("fornecedor, modelo, modelo_avancado, chave_cifrada, ativo, ultimo_erro")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      // quem pediu é um usuário conferido: sem saber a escolha dele, não gastamos a cota do escritório por conta própria
      console.error("[ia-pessoal] leitura da configuração falhou:", error.message);
      return { tipo: "erro", mensagem: ERRO_CONFERENCIA };
    }
    const linha = data as any;
    if (!linha || !linha.ativo) return { tipo: "escritorio" };
    try {
      const chave = await decifrarChaveIa(linha.chave_cifrada);
      return {
        tipo: "pessoal",
        credencial: {
          userId,
          fornecedor: linha.fornecedor,
          chave,
          modelo: linha.modelo,
          modeloAvancado: linha.modelo_avancado ?? null,
          temErro: Boolean(linha.ultimo_erro),
        },
      };
    } catch (e) {
      console.error("[ia-pessoal] não foi possível abrir a chave guardada:", (e as Error)?.message);
      return {
        tipo: "erro",
        mensagem: "Não foi possível abrir a chave da sua IA pessoal. Abra Minha conta > Inteligência artificial e cadastre a chave de novo, ou escolha o Gemini do escritório.",
      };
    }
  } catch (e) {
    console.error("[ia-pessoal] falha ao conferir quem pediu:", (e as Error)?.message);
    return userId ? { tipo: "erro", mensagem: ERRO_CONFERENCIA } : { tipo: "escritorio" };
  }
}

/** Anota a última falha na configuração do advogado, para aparecer em Minha conta. Nunca lança. */
export function registrarFalhaIaPessoal(userId: string, mensagem: string | null): void {
  try {
    clienteAdmin()
      .from("ia_pessoal_usuario")
      .update({ ultimo_erro: mensagem ? mensagem.slice(0, 500) : null })
      .eq("user_id", userId)
      .then(({ error }: { error: { message: string } | null }) => { if (error) console.error("[ia-pessoal] ultimo_erro:", error.message); });
  } catch { /* só registro */ }
}
