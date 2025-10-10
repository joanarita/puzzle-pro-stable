import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Campaign {
  id: string;
  titulo: string;
  descricao?: string;
  data_inicio: string;
  data_fim: string;
  puzzle_pieces_reward: number;
  tipo: 'competitiva' | 'colaborativa';
  criterio_vitoria?: string;
  loja_id?: string;
  ativo: boolean;
  target_roles: string[];
  created_at: string;
  publico_alvo: string;
  metrica: string;
  meta_valor: number;
  recompensa_tipo: string;
  recompensa_valor?: number;
  regras_desbloqueio: Record<string, any>;
  recompensas: any[];
}

export const useStrategicCampaigns = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: campaigns, isLoading } = useQuery({
    queryKey: ['strategic-campaigns'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('campanhas')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Campaign[];
    },
  });

  const { data: activeCampaigns } = useQuery({
    queryKey: ['active-campaigns'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('campanhas')
        .select('*')
        .eq('ativo', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Campaign[];
    },
  });

  const createCampaign = useMutation({
    mutationFn: async (campaign: Omit<Campaign, 'id' | 'created_at' | 'regras_desbloqueio' | 'recompensas' | 'target_roles'> & Partial<Pick<Campaign, 'regras_desbloqueio' | 'recompensas' | 'target_roles'>>) => {
      // Set default values for optional fields
      const campaignData = {
        ...campaign,
        regras_desbloqueio: campaign.regras_desbloqueio || {},
        recompensas: campaign.recompensas || [],
        target_roles: campaign.target_roles || [campaign.publico_alvo],
      };
      
      const { data, error } = await supabase
        .from('campanhas')
        .insert(campaignData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategic-campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['active-campaigns'] });
      toast({
        title: 'Campanha Criada',
        description: 'A campanha foi criada com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao Criar Campanha',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const updateCampaign = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Campaign> & { id: string }) => {
      const { data, error } = await supabase
        .from('campanhas')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategic-campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['active-campaigns'] });
      toast({
        title: 'Campanha Atualizada',
        description: 'A campanha foi atualizada com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao Atualizar Campanha',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const deleteCampaign = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('campanhas')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategic-campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['active-campaigns'] });
      toast({
        title: 'Campanha Eliminada',
        description: 'A campanha foi eliminada com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao Eliminar Campanha',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    campaigns,
    activeCampaigns,
    isLoading,
    createCampaign: createCampaign.mutate,
    updateCampaign: updateCampaign.mutate,
    deleteCampaign: deleteCampaign.mutate,
    isCreating: createCampaign.isPending,
    isUpdating: updateCampaign.isPending,
    isDeleting: deleteCampaign.isPending,
  };
};