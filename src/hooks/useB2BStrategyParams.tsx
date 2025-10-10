import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface B2BStrategyParams {
  id: string;
  t_base: number;
  cma_minimo: number;
  margem_min_kam: number;
  margem_max_parceiro: number;
  faixas_comissao: Array<{
    min: number;
    max: number | null;
    comissao_eur: number;
  }>;
  val_proposta_dias: number;
  parcerias: {
    social: boolean;
    contrato: boolean;
    outro: boolean;
  };
  governanca_alertas: any;
  updated_at: string;
  created_at: string;
}

export interface StrategyParamsHistory {
  id: string;
  parametro_alterado: string;
  valor_anterior: string;
  valor_novo: string;
  created_at: string;
  updated_by: string;
}

export const useB2BStrategyParams = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch strategy params
  const { data: params, isLoading, error } = useQuery({
    queryKey: ['b2b-strategy-params'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('b2b_strategy_params')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data as any as B2BStrategyParams | null;
    },
  });

  // Fetch history
  const { data: history, isLoading: isLoadingHistory } = useQuery({
    queryKey: ['b2b-strategy-params-history'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('b2b_strategy_params_history')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as any as StrategyParamsHistory[];
    },
  });

  // Update strategy params
  const updateParams = useMutation({
    mutationFn: async (updates: Partial<B2BStrategyParams>) => {
      if (!params?.id) {
        throw new Error('No params found to update');
      }

      const { data, error } = await supabase
        .from('b2b_strategy_params')
        .update(updates)
        .eq('id', params.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['b2b-strategy-params'] });
      queryClient.invalidateQueries({ queryKey: ['b2b-strategy-params-history'] });
      toast({
        title: 'Parâmetros atualizados',
        description: 'As configurações estratégicas foram atualizadas com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao atualizar',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    params,
    history,
    isLoading,
    isLoadingHistory,
    error,
    updateParams: updateParams.mutate,
    isUpdating: updateParams.isPending,
  };
};
