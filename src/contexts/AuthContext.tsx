// Auth Context - handles authentication state and methods
import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null; isInactive?: boolean }>;
  signUp: (email: string, password: string, nome: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

// Default context for HMR resilience - loading:true prevents crashes during hot reload
const defaultAuthContext: AuthContextType = {
  user: null,
  session: null,
  loading: true,
  signIn: async () => ({ error: new Error("Auth not initialized") }),
  signUp: async () => ({ error: new Error("Auth not initialized") }),
  signOut: async () => {},
};

const AuthContext = createContext<AuthContextType>(defaultAuthContext);

// Registra o acesso no histórico, deduplicando por dia/usuário usando localStorage
// para não criar múltiplos registros quando a sessão é restaurada várias vezes ao dia.
async function registrarAcessoSeNecessario(userId: string, email: string | undefined) {
  try {
    const hoje = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    const chave = `historico_login:${userId}:${hoje}`;
    if (typeof window !== "undefined" && window.localStorage.getItem(chave)) {
      return; // já registrado hoje neste dispositivo
    }

    const { error } = await supabase.from("historico_login").insert({
      user_id: userId,
      email: email ?? null,
      user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
    });

    if (error) {
      console.error("Erro ao registrar histórico de login:", error);
      return;
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem(chave, "1");
    }
  } catch (e) {
    console.error("Falha ao registrar histórico de login:", e);
  }
}

// Check if user is active in the profiles table
async function checkUserActive(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("profiles")
    .select("ativo")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("Error checking user active status:", error);
    return true; // Allow access if we can't check (fail open for existing users)
  }

  // If no profile found, allow access (new user)
  if (!data) {
    return true;
  }

  return data.ativo === true;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const userRef = useRef<User | null>(null);
  userRef.current = user;

  // Login apagado do navegador com a tela aberta (limpeza de cache/cookies):
  // a tela ainda mostra o usuário, mas as chamadas saem sem identificação.
  // Confere a sessão guardada e, se não existir mais, leva para a tela de entrada.
  useEffect(() => {
    let conferindo = false;
    const aoChamarSemLogin = async () => {
      if (!userRef.current || conferindo) return;
      conferindo = true;
      try {
        const { data, error } = await supabase.auth.getSession();
        // Só encerra quando o navegador confirma que não há login guardado;
        // falha passageira de rede/renovação (error) não derruba ninguém.
        if (!error && !data.session && userRef.current) {
          setSession(null);
          setUser(null);
          void import("@/lib/agendaCachePersistido").then((m) => m.limparCacheAgenda());
          toast.warning("Seu acesso foi encerrado neste navegador", {
            description:
              "Isso acontece ao limpar cache ou cookies. Entre novamente para continuar; nada foi apagado do sistema.",
            duration: 20000,
          });
        }
      } catch {
        /* mantém a tela como está */
      } finally {
        conferindo = false;
      }
    };
    window.addEventListener("jc-chamada-sem-login", aoChamarSemLogin);
    return () => window.removeEventListener("jc-chamada-sem-login", aoChamarSemLogin);
  }, []);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, currentSession) => {
        // Synchronous state updates only
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        setLoading(false);

        // Defer the active check to avoid deadlocks
        if (currentSession?.user && event === "SIGNED_IN") {
          setTimeout(async () => {
            const isActive = await checkUserActive(currentSession.user.id);
            if (!isActive) {
              toast.error("Sua conta está desativada. Entre em contato com o administrador.");
              await supabase.auth.signOut();
              return;
            }
            await registrarAcessoSeNecessario(currentSession.user.id, currentSession.user.email);
          }, 0);
        }
      }
    );

    // THEN check for existing session (com timeout para não travar em tela branca)
    const timeoutId = setTimeout(() => {
      setLoading(false);
    }, 8000);

    supabase.auth.getSession().then(async ({ data: { session: existingSession } }) => {
      clearTimeout(timeoutId);
      setSession(existingSession);
      setUser(existingSession?.user ?? null);
      setLoading(false);

      // Check if existing session user is active
      if (existingSession?.user) {
        const isActive = await checkUserActive(existingSession.user.id);
        if (!isActive) {
          toast.error("Sua conta está desativada. Entre em contato com o administrador.");
          await supabase.auth.signOut();
          return;
        }
        await registrarAcessoSeNecessario(existingSession.user.id, existingSession.user.email);
      }
    }).catch(() => {
      clearTimeout(timeoutId);
      setLoading(false);
    });

    return () => {
      clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { error };
    }

    // Check if user is active after successful authentication
    if (data.user) {
      const isActive = await checkUserActive(data.user.id);
      if (!isActive) {
        // Sign out the user immediately
        await supabase.auth.signOut();
        return { 
          error: new Error("Sua conta está desativada. Entre em contato com o administrador."),
          isInactive: true 
        };
      }
    }

    return { error: null };
  };

  const signUp = async (email: string, password: string, nome: string) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          nome,
        },
      },
    });
    return { error };
  };

  const signOut = async () => {
    // Atualiza o estado local imediatamente para garantir redirecionamento no mobile
    setSession(null);
    setUser(null);

    void import("@/lib/agendaCachePersistido").then((m) => m.limparCacheAgenda());
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
