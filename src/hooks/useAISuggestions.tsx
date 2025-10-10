import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface AISuggestion {
  id: string;
  tipo: "objetivo" | "alerta" | "missao" | "previsao";
  titulo: string;
  descricao: string;
  prioridade: "baixa" | "media" | "alta";
  acao_sugerida?: string;
  metadata?: Record<string, any>;
}

export function useAISuggestions() {
  const { profile } = useAuth();

  const { data: suggestions, isLoading, refetch } = useQuery({
    queryKey: ["ai-suggestions", profile?.user_id, profile?.role],
    queryFn: async (): Promise<AISuggestion[]> => {
      if (!profile?.user_id) return [];

      try {
        // Chamar edge function para gerar sugestões IA
        const { data, error } = await supabase.functions.invoke("generate-ai-suggestions", {
          body: {
            user_id: profile.user_id,
            role: profile.role,
          },
        });

        if (error) {
          console.error("Erro ao gerar sugestões IA:", error);
          return [];
        }

        return data?.suggestions || [];
      } catch (error) {
        console.error("Erro ao buscar sugestões IA:", error);
        return [];
      }
    },
    enabled: !!profile?.user_id,
    refetchInterval: 300000, // Atualizar a cada 5 minutos
  });

  return {
    suggestions: suggestions || [],
    isLoading,
    refetch,
  };
}
