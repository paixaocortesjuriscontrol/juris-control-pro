import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, getKurierBaseUrlFromDb, jsonResponse } from "../_kurier-shared/crypto.ts";
import { buscarFilaNoKurier, consultarFilaKurier, type CredencialFila } from "../_kurier-shared/quantidadeFila.ts";

// Retorna a quantidade de publicações pendentes para uma ou todas as credenciais ativas.
// Body: { credencial_id?: uuid }

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return jsonResponse({ error: "Unauthorized" }, 401);

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) return jsonResponse({ error: "Unauthorized" }, 401);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } },
    );

    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", userData.user.id);
    const allowed = (roles ?? []).some((r: any) => r.role === "admin" || r.role === "coordenador" || r.role === "assistente_coordenador");
    if (!allowed) return jsonResponse({ error: "Forbidden" }, 403);

    const body = await req.json().catch(() => ({} as any));
    const baseUrl = await getKurierBaseUrlFromDb(admin);

    let q = admin.from("kurier_credenciais").select("id, login, senha_encrypted").not("senha_encrypted", "is", null);
    if (body.credencial_id) q = q.eq("id", body.credencial_id); else q = q.eq("ativo", true);
    const { data: creds, error } = await q;
    if (error) return jsonResponse({ error: error.message }, 500);

    const fila = await consultarFilaKurier(
      (creds ?? []) as CredencialFila[],
      buscarFilaNoKurier(admin, baseUrl),
      { totalMs: 90_000 },
    );
    return jsonResponse({ ok: true, ...fila, resultados: fila.por_login });
  } catch (e) {
    return jsonResponse({ error: String((e as any)?.message ?? e) }, 500);
  }
});