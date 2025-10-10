import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ActiveMission {
  id: string;
  titulo: string;
  descricao: string;
  meta_valor: number;
  progresso: number;
  concluida: boolean;
  tipo: string;
  meta_tipo: string;
  recompensa_tipo: string;
  recompensa_valor: number;
}

export interface ActiveCampaign {
  id: string;
  titulo: string;
  descricao: string;
  tipo: string;
  meta_valor: number;
  progresso: number;
  concluida: boolean;
  puzzle_pieces_reward: number;
  criterio_vitoria?: string;
}

export const useActiveMissionsAndCampaigns = (userId: string | undefined) => {
  const { data: missions, isLoading: loadingMissions } = useQuery({
    queryKey: ['active-missions', userId],
    queryFn: async () => {
      if (!userId) return [];
      
      const { data, error } = await supabase.rpc('missoes_ativas', {
        p_user_id: userId,
      });

      if (error) throw error;
      return (data || []) as any[];
    },
    enabled: !!userId,
  });

  const { data: campaigns, isLoading: loadingCampaigns } = useQuery({
    queryKey: ['active-campaigns', userId],
    queryFn: async () => {
      if (!userId) return [];
      
      const { data, error } = await supabase.rpc('campanhas_ativas', {
        p_user_id: userId,
      });

      if (error) throw error;
      return (data || []) as any[];
    },
    enabled: !!userId,
  });

  return {
    missions: missions || [],
    campaigns: campaigns || [],
    isLoading: loadingMissions || loadingCampaigns,
  };
};
