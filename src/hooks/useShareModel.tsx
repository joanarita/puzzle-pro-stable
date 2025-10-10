import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ShareModelConfig {
  id: string;
  percentagem_base: number;
  percentagem_maxima: number;
  criterios_extras: Record<string, { peso: number; ativo: boolean }>;
  created_at: string;
  updated_at: string;
}

export interface ShareModelUser {
  id: string;
  user_id: string;
  ativo: boolean;
  percentagem_atual: number;
  extras_acumulados: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export const useShareModel = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: config, isLoading: isLoadingConfig } = useQuery({
    queryKey: ['share-model-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('modelo_partilha_config')
        .select('*')
        .single();

      if (error) throw error;
      return data as ShareModelConfig;
    },
  });

  const { data: premiumUsers, isLoading: isLoadingUsers } = useQuery({
    queryKey: ['share-model-users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('modelo_partilha_usuarios')
        .select(`
          *,
          profiles:user_id (
            nome,
            email,
            role
          )
        `);

      if (error) throw error;
      return data as (ShareModelUser & { profiles: any })[];
    },
  });

  const updateConfig = useMutation({
    mutationFn: async (updates: Partial<ShareModelConfig>) => {
      const { data, error } = await supabase
        .from('modelo_partilha_config')
        .update(updates)
        .eq('id', '00000000-0000-0000-0000-000000000001')
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['share-model-config'] });
      toast({
        title: 'Configuração Atualizada',
        description: 'A configuração do modelo de partilha foi atualizada.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao Atualizar',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const addPremiumUser = useMutation({
    mutationFn: async (user_id: string) => {
      const { data, error } = await supabase
        .from('modelo_partilha_usuarios')
        .insert({ user_id, ativo: true })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['share-model-users'] });
      toast({
        title: 'Utilizador Adicionado',
        description: 'Utilizador adicionado ao modelo premium.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao Adicionar',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const toggleUserStatus = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const { data, error } = await supabase
        .from('modelo_partilha_usuarios')
        .update({ ativo })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['share-model-users'] });
      toast({
        title: 'Status Atualizado',
        description: 'O status do utilizador foi atualizado.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao Atualizar',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    config,
    premiumUsers,
    isLoadingConfig,
    isLoadingUsers,
    updateConfig: updateConfig.mutate,
    addPremiumUser: addPremiumUser.mutate,
    toggleUserStatus: toggleUserStatus.mutate,
    isUpdatingConfig: updateConfig.isPending,
    isAddingUser: addPremiumUser.isPending,
    isTogglingStatus: toggleUserStatus.isPending,
  };
};