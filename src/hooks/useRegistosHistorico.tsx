import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface RegistoHistorico {
  id: string;
  user_id: string;
  role: string;
  tipo_registo: string;
  dados_json: any;
  data_registo: string;
  entidade_id: string;
  created_at: string;
  profiles?: {
    nome: string;
    email: string;
  };
}

interface HistoricoFilters {
  tipo_registo?: string;
  startDate?: string;
  endDate?: string;
  user_id?: string;
}

export const useRegistosHistorico = (filters?: HistoricoFilters) => {
  const { profile } = useAuth();

  const { data: historico, isLoading } = useQuery({
    queryKey: ["registos-historico", profile?.user_id, filters],
    queryFn: async () => {
      if (!profile?.user_id) return [];

      let query = supabase
        .from("registos_historico")
        .select(`
          *,
          profiles:user_id (
            nome,
            email
          )
        `)
        .order("data_registo", { ascending: false });

      // Apply filters
      if (filters?.tipo_registo) {
        query = query.eq("tipo_registo", filters.tipo_registo);
      }

      if (filters?.startDate) {
        query = query.gte("data_registo", filters.startDate);
      }

      if (filters?.endDate) {
        query = query.lte("data_registo", filters.endDate);
      }

      if (filters?.user_id) {
        query = query.eq("user_id", filters.user_id);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching registos historico:", error);
        throw error;
      }

      return data as RegistoHistorico[];
    },
    enabled: !!profile?.user_id,
  });

  return {
    historico: historico || [],
    isLoading,
  };
};
