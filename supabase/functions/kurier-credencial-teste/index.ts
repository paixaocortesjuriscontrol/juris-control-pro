import { createClient } from "npm:@supabase/supabase-js@2";
import {
  corsHeaders,
  decryptKurier,
  jsonResponse,
} from "../_kurier-shared/crypto.ts";

// FUNÇÃO TEMPORÁRIA DE DIAGNÓSTICO (31/12/2026)
// Devolve a credencial Kurier decifrada somente para quem apresenta a
// SUPABASE_SERVICE_ROLE_KEY — a mesma chave que já existe na VPS Hostinger.
// Serve para testar, saindo do IP da Hostinger, se o bloqueio da Cloudflare
// foi levantado. Deve ser removida assim que o teste terminar.

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const auth = req.headers.get("Authorization") ?? "";
  if (!serviceKey || auth !== `Bearer ${serviceKey}`) {
    return jsonResponse({ error: "unauthorized" }, 401);
  }

  const body = await req.json().catch(() => ({}));
  const credencialId = String((body as any)?.credencial_id ?? "");
  if (!credencialId) return jsonResponse({ error: "credencial_id obrigatorio" }, 400);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    serviceKey,
    { auth: { persistSession: false } },
  );

  const { data: cred, error } = await admin
    .from("kurier_credenciais")
    .select("login, senha_encrypted, ativo")
    .eq("id", credencialId)
    .maybeSingle();

  if (error || !cred) return jsonResponse({ error: "credencial nao encontrada" }, 404);
  if (!cred.ativo) return jsonResponse({ error: "credencial inativa" }, 400);
  if (!cred.senha_encrypted) return jsonResponse({ error: "credencial sem senha cadastrada" }, 400);

  const senha = await decryptKurier(cred.senha_encrypted);
  return jsonResponse({ login: cred.login, senha });
});
