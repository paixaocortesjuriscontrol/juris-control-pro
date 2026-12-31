import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { liberarContaCriada } from "../_shared/conta-criada.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PERFIS = [
  "admin", "coordenador", "advogado", "estagiario", "assistente", "secretaria",
  "advogado_temporario", "assistente_coordenador", "assistente_juridico_geral", "controladoria",
] as const;

const Corpo = z.object({
  nome: z.string().trim().min(2, "Informe o nome").max(200),
  email: z.string().trim().toLowerCase().email("Email inválido").max(255),
  senha: z.string().min(6, "A senha deve ter pelo menos 6 caracteres").max(72),
  role: z.enum(PERFIS),
  oab: z.string().trim().max(50).nullish(),
  telefone: z.string().trim().max(50).nullish(),
  filial: z.string().trim().max(100).nullish(),
});

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Não autorizado" }, 401);
    const { data: quem, error: erroQuem } = await admin.auth.getUser(authHeader.replace("Bearer ", ""));
    if (erroQuem || !quem?.user) return json({ error: "Não autorizado" }, 401);

    const { data: ehAdmin } = await admin
      .from("user_roles").select("id").eq("user_id", quem.user.id).eq("role", "admin").limit(1).maybeSingle();
    if (!ehAdmin) return json({ error: "Apenas administradores podem criar usuários" }, 403);

    const lido = Corpo.safeParse(await req.json().catch(() => null));
    if (!lido.success) {
      const primeiro = lido.error.issues[0]?.message ?? "Dados inválidos";
      return json({ error: primeiro, campos: lido.error.flatten().fieldErrors }, 400);
    }
    const d = lido.data;

    const { data: criado, error: erroCriar } = await admin.auth.admin.createUser({
      email: d.email,
      password: d.senha,
      email_confirm: true,
      user_metadata: { nome: d.nome },
    });
    if (erroCriar || !criado?.user) {
      const msg = erroCriar?.message ?? "Erro ao criar usuário";
      const code = (erroCriar as { code?: string } | null)?.code;
      if (code === "email_exists" || /already.*registered|already exists/i.test(msg)) {
        return json({ error: "Este email já está cadastrado" }, 400);
      }
      if (code === "weak_password") {
        return json({ error: "Senha muito fraca ou já vazada em bases públicas. Escolha outra senha (mais longa e única)." }, 400);
      }
      return json({ error: msg }, 400);
    }
    const userId = criado.user.id;

    const desfazer = async (motivo: string) => {
      console.error("[admin-criar-usuario] desfazendo conta incompleta:", motivo);
      await admin.auth.admin.deleteUser(userId);
      return json({ error: `Não foi possível concluir o cadastro: ${motivo}` }, 500);
    };

    const { error: erroPerfil } = await admin.from("profiles").upsert({
      id: userId,
      nome: d.nome,
      email: d.email,
      oab: d.oab || null,
      telefone: d.telefone || null,
      filial: d.filial || null,
      ativo: true,
    });
    if (erroPerfil) return await desfazer(erroPerfil.message);

    const erroPapel = await liberarContaCriada(admin, userId, d.role);
    if (erroPapel) return await desfazer(erroPapel);

    console.log(`[admin-criar-usuario] ${quem.user.id} criou ${userId} (${d.role})`);
    return json({ success: true, userId });
  } catch (e) {
    console.error("[admin-criar-usuario]", e);
    return json({ error: e instanceof Error ? e.message : "Erro desconhecido" }, 500);
  }
});
