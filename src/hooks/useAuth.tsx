import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { LoadingScreen } from '@/components/LoadingScreen';

interface Profile {
  id: string;
  user_id: string;
  email: string;
  role: 'comercial' | 'kam' | 'coordenacao' | 'direcao';
  clube_premium?: boolean;
  store_id?: string | null;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: any }>;
  signUp: (email: string, password: string, role: string, storeId?: string) => Promise<{ error?: any }>;
  signOut: () => Promise<void>;
}

// Fallback seguro - nunca deve ser undefined
const defaultAuthContext: AuthContextType = {
  user: null,
  session: null,
  profile: null,
  loading: true,
  signIn: async () => ({ error: new Error('AuthProvider não inicializado') }),
  signUp: async () => ({ error: new Error('AuthProvider não inicializado') }),
  signOut: async () => {},
};

const AuthContext = createContext<AuthContextType>(defaultAuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener FIRST (synchronous updates only)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        // CRITICAL: Only synchronous state updates here to avoid deadlocks
        setSession(session);
        setUser(session?.user ?? null);
        
        // Defer all Supabase calls using setTimeout(0)
        if (session?.user) {
          setTimeout(async () => {
            try {
              const { data: profile, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('user_id', session.user.id)
                .maybeSingle();
                
              if (error) {
                console.error('Error fetching profile:', error);
                setProfile(null);
              } else {
                setProfile(profile as Profile);
                
                // Log user access after successful profile fetch
                if (profile) {
                  try {
                    await supabase.rpc('log_user_access', {
                      user_ip: null,
                      user_device: navigator.userAgent || null
                    });
                  } catch (logError) {
                    console.error('Error logging access:', logError);
                  }
                }
              }
            } finally {
              setLoading(false);
            }
          }, 0);
        } else {
          setProfile(null);
          setLoading(false);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (!session) {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        toast({
          variant: "destructive",
          title: "🚀 Pequeno Ajuste Necessário",
          description: error.message === "Invalid login credentials" 
            ? "Hmm... parece que as credenciais não conferem. Verifique e tente novamente!"
            : "Algo não correu como esperado. Vamos tentar novamente?",
        });
      } else {
        toast({
          title: "✨ Bem-vindo de Volta!",
          description: "Que bom ter você aqui! Hora de fazer acontecer!",
        });
      }
      
      return { error };
    } catch (error: any) {
      toast({
        variant: "destructive", 
        title: "🔄 Conexão Instável",
        description: "Verificando conexão... Sua persistência será recompensada!",
      });
      return { error };
    }
  };

  const signUp = async (email: string, password: string, role: string, storeId?: string) => {
    try {
      console.log('🔍 SignUp attempt for email:', email);
      
      // Use the security definer function to check if email is pre-approved
      const { data: preApprovedProfile, error: checkError } = await supabase
        .rpc('check_email_pre_approved', { 
          email_to_check: email.trim().toLowerCase() 
        });

      console.log('🔍 Pre-approved profile search result:', preApprovedProfile);
      console.log('🔍 Search error:', checkError);

      if (checkError) {
        console.error('❌ Error checking pre-approved profile:', checkError);
        throw checkError;
      }

      if (!preApprovedProfile) {
        console.log('❌ No pre-approved profile found for:', email);
        toast({
          variant: "destructive",
          title: "Email não autorizado",
          description: "Email não autorizado. Contacte a Direção.",
        });
        return { error: new Error("Email não autorizado") };
      }

      console.log('✅ Pre-approved profile found:', preApprovedProfile);

      const redirectUrl = `${window.location.origin}/`;
      
      const { data: authData, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            role: (preApprovedProfile as any)?.role,
            store_id: storeId,
          }
        }
      });
      
      if (error) {
        if (error.message.includes("User already registered")) {
          toast({
            variant: "destructive",
            title: "Conta já existe",
            description: "Este email já está registado. Tente fazer login.",
          });
        } else {
          toast({
            variant: "destructive",
            title: "Erro no registo",
            description: error.message,
          });
        }
      } else {
        toast({
          title: "Conta criada com sucesso! ✨",
          description: "Pode agora fazer login com as suas credenciais.",
        });
      }
      
      return { error };
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "🔄 Momento de Paciência",
        description: "Algo inesperado aconteceu, mas não desistimos! Tente novamente em alguns instantes.",
      });
      return { error };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      toast({
        title: "Logout realizado com sucesso! ✨",
        description: "Até breve!",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erro no logout",
        description: "Ocorreu um erro inesperado.",
      });
    }
  };

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <AuthContext.Provider value={{
      user,
      session,
      profile,
      loading,
      signIn,
      signUp,
      signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  // Contexto sempre existe com fallback, mas verificamos por segurança
  if (!context) {
    console.warn('useAuth chamado fora do AuthProvider');
    return defaultAuthContext;
  }
  return context;
}