import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { ehCoordenadorPorRoleOuCargo } from "./coordenadorPorCargo";
export { ehCoordenadorPorRoleOuCargo };
import type { Database } from "@/integrations/supabase/types";

type AppRole = Database["public"]["Enums"]["app_role"];

// Module-level cache to avoid refetching role on every navigation,
// which was causing AdminRoute to briefly see role=null and redirect.
const roleCache = new Map<string, AppRole | null>();
const cargosCache = new Map<string, string[]>();


export function useUserRole() {
  const { user } = useAuth();
  const cached = user ? roleCache.get(user.id) : null;
  const hasCached = user ? roleCache.has(user.id) : false;
  const [role, setRole] = useState<AppRole | null>(cached ?? null);
  const [loading, setLoading] = useState(!hasCached);
  const [roleUserId, setRoleUserId] = useState<string | null>(user && hasCached ? user.id : null);
  const [cargos, setCargos] = useState<string[]>(user ? cargosCache.get(user.id) ?? [] : []);
  const [cargosLoading, setCargosLoading] = useState(!!user && !cargosCache.has(user.id));
  const [cargosUserId, setCargosUserId] = useState<string | null>(user && cargosCache.has(user.id) ? user.id : null);

  useEffect(() => {
    if (!user) { setCargos([]); setCargosLoading(false); setCargosUserId(null); return; }
    if (cargosCache.has(user.id)) {
      setCargos(cargosCache.get(user.id)!);
      setCargosUserId(user.id);
      setCargosLoading(false);
      return;
    }
    setCargosLoading(true);
    let cancel = false;
    void supabase
      .from("membros_coordenacao")
      .select("cargo")
      .eq("usuario_id", user.id)
      .then(({ data, error }) => {
        if (cancel) return;
        if (error) { setCargosUserId(user.id); setCargosLoading(false); return; }
        const lista = (data ?? []).map((r: { cargo: string | null }) => r.cargo ?? "").filter(Boolean);
        cargosCache.set(user.id, lista);
        setCargos(lista);
        setCargosUserId(user.id);
        setCargosLoading(false);
      });
    return () => { cancel = true; };
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    async function fetchRole(attempt = 0): Promise<void> {
      if (!user) {
        setRole(null);
        setRoleUserId(null);
        setLoading(false);
        return;
      }

      // Ao restaurar a sessão, o usuário chega antes do perfil: manter o carregamento
      // evita que rotas de gestão desviem antes que a consulta do papel termine.
      if (!roleCache.has(user.id)) setLoading(true);

      // If we already have a cached role for this user, use it and skip refetch.
      if (roleCache.has(user.id)) {
        setRole(roleCache.get(user.id) ?? null);
        setRoleUserId(user.id);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .limit(10);

      const rows = (data ?? []) as Array<{ role: AppRole | null }>;
      const roles = rows
        .map((item) => item.role)
        .filter((item): item is AppRole => item !== null);

      const resolvedRole = roles.includes("admin")
        ? "admin"
        : roles.includes("coordenador")
          ? "coordenador"
          : roles.includes("assistente_coordenador")
            ? "assistente_coordenador"
            : roles.includes("assistente_juridico_geral")
              ? "assistente_juridico_geral"
              : roles[0] ?? null;

      // Resposta vazia sem erro costuma ser sessão ainda não anexada (RLS devolve 0 linhas).
      // Não guardar "sem perfil" nesse caso: tentar de novo.
      const vazioSuspeito = !error && roles.length === 0 && attempt < 6;

      if (error || vazioSuspeito) {
        if (error) console.error("Error fetching user role:", error);
        // Do NOT cache or null-out on error. Keep `loading=true` and retry with
        // backoff so AdminRoute keeps showing the spinner instead of falsely
        // redirecting to "/" on transient network/auth blips.
        if (cancelled) return;
        if (attempt < 8) {
          const delay = Math.min(500 * 2 ** attempt, 8000);
          setTimeout(() => { if (!cancelled) void fetchRole(attempt + 1); }, delay);
          return;
        }
        // After exhausting retries, release the loading state so the UI is not
        // stuck forever; the cached null will redirect, but only as last resort.
        setRoleUserId(user.id);
        setLoading(false);
        return;
      } else {
        if (cancelled) return;
        if (roles.length === 0) {
          // Não fixa "sem perfil" no cache: próxima tela tenta de novo.
          setRole(null);
          setRoleUserId(user.id);
          setLoading(false);
          return;
        }
        if (cancelled) return;
        roleCache.set(user.id, resolvedRole);
        setRole(resolvedRole);
      }
      setRoleUserId(user.id);
      setLoading(false);
    }

    void fetchRole();
    return () => { cancelled = true; };
  }, [user]);

  const isAdmin = role === "admin";
  const isCoordinatorGeral = role === "coordenador" || role === "assistente_coordenador";
  const isCoordinator = ehCoordenadorPorRoleOuCargo(role, cargos);
  const isAdminOrCoordinator = isAdmin || isCoordinator;
  // Assistente Jurídico Geral: vê todas as coordenações, mas só edita itens delegados (regra garantida no banco).
  const isAssistenteGeral = role === "assistente_juridico_geral";
  const podeVerTodasCoordenacoes = isAdmin || isCoordinatorGeral || isAssistenteGeral;

  const perfilDeOutroUsuario = !!user && roleUserId !== user.id;
  const cargosDeOutroUsuario = !!user && cargosUserId !== user.id;
  const aguardandoCargosParaGestao = !!user && !isAdmin && !isCoordinatorGeral && (cargosLoading || cargosDeOutroUsuario);
  return { role, cargos, loading: loading || perfilDeOutroUsuario || aguardandoCargosParaGestao, isAdmin, isCoordinator, isAdminOrCoordinator, isAssistenteGeral, podeVerTodasCoordenacoes };
}
