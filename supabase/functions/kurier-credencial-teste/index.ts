import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3.23.8";
import {
  corsHeaders,
  decryptKurier,
  jsonResponse,
} from "../_kurier-shared/crypto.ts";

// FUNÇÃO TEMPORÁRIA DE DIAGNÓSTICO (31/12/2026)
// Devolve a credencial Kurier decifrada somente para quem apresenta a
// SUPABASE_SERVICE_ROLE_KEY — a mesma chave que já existe na VPS Hostinger.
// Aceita também a chave secreta no formato novo (sb_secret_...), validada
// no endpoint administrativo do próprio Supabase antes de liberar a credencial.
// Serve para testar, saindo do IP da Hostinger, se o bloqueio da Cloudflare
// foi levantado. Deve ser removida assim que o teste terminar.

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const auth = req.headers.get("Authorization") ?? "";
  const suppliedKey = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!serviceKey || !supabaseUrl || !suppliedKey) {
    return jsonResponse({ error: "unauthorized" }, 401);
  }

  let autorizado = suppliedKey === serviceKey;
  if (!autorizado && suppliedKey.startsWith("sb_secret_")) {
    const validacao = await fetch(`${supabaseUrl}/auth/v1/admin/users?page=1&perPage=1`, {
      headers: { apikey: suppliedKey, Authorization: `Bearer ${suppliedKey}` },
    }).catch(() => null);
    autorizado = validacao?.ok === true;
    await validacao?.body?.cancel();
  }
  if (!autorizado) return jsonResponse({ error: "unauthorized" }, 401);

  const parsed = z.object({ credencial_id: z.string().uuid() }).safeParse(
    await req.json().catch(() => ({})),
  );
  if (!parsed.success) return jsonResponse({ error: "credencial_id obrigatorio" }, 400);
  const credencialId = parsed.data.credencial_id;

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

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
