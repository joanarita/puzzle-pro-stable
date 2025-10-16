import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/ui/toast";

// Tipos básicos do contexto
type AuthCtx = {
  user: any | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

// Criação do contexto
const Ctx = createContext<AuthCtx | undefined>(undefined);

// Provider global de autenticação
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // ✅ Carrega sessão existente ao arrancar
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.auth.getSession();
      if (error) console.warn("Erro ao obter sessão:", error.message);
      setUser(data?.session?.user ?? null);
      setLoading(false);
    })();

    // ✅ Ouve alterações (login/logout automáticos)
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => sub.subscription?.unsubscribe();
  }, []);

  // ✅ Função de login com bloqueio e validações
  const signIn = async (email: string, password: string) => {
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      toast({
        variant: "destructive",
        title: "Erro ao autenticar",
        description: error.message || "Credenciais inválidas.",
      });
      setLoading(false);
      return;
    }

    if (!data?.session) {
      toast({
        variant: "destructive",
        title: "Sessão inexistente",
        description: "Não foi possível iniciar sessão.",
      });
      setLoading(false);
      return;
    }

    setUser(data.user);
    toast({ title: "✅ Bem-vindo!", description: "Sessão iniciada com sucesso." });
    setLoading(false);
  };

  // ✅ Logout
  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    toast({ title: "👋 Sessão terminada" });
  };

  // 🚨 BLOQUEIO GLOBAL
  // Enquanto o user não estiver carregado, nada na app tenta buscar dados
  if (loading) {
    return <div style={{ color: "white", textAlign: "center", marginTop: "50px" }}>A carregar sessão...</div>;
  }

  // ✅ Retorna o provider normal depois de carregado
  return (
    <Ctx.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

// Hook para usar o contexto
export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de <AuthProvider>");
  return ctx;
}
