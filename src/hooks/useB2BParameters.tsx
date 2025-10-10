import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface DirectionParameter {
  id: string;
  nome_parametro: string;
  valor: number;
  alterado_por: string;
  data_alteracao: string;
}

interface ParameterHistory {
  id: string;
  parametro_id: string;
  nome_parametro: string;
  valor_antigo: number;
  valor_novo: number;
  alterado_por: string;
  data_alteracao: string;
}

export const useB2BParameters = () => {
  const queryClient = useQueryClient();

  // Get B2B configuration from centralized table
  const { data: config, isLoading, error } = useQuery({
    queryKey: ['b2b-parameters'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('b2b_parameters')
        .select('*')
        .eq('id', 1)
        .single();

      if (error) throw error;
      return data;
    },
  });

  // Map to old parameter format for backwards compatibility
  const parameters = config ? [
    { id: '1', nome_parametro: 'T_BASE_EUR', valor: config.t_base_eur, alterado_por: config.updated_by || '', data_alteracao: config.updated_at },
    { id: '2', nome_parametro: 'MARGEM_MAXIMA_PARCEIRO', valor: config.max_margin_partner, alterado_por: config.updated_by || '', data_alteracao: config.updated_at },
    { id: '3', nome_parametro: 'MARGEM_MINIMA_KAM', valor: config.min_margin_kam, alterado_por: config.updated_by || '', data_alteracao: config.updated_at },
    { id: '4', nome_parametro: 'CMA_MINIMO_KWH', valor: config.min_cma_kwh, alterado_por: config.updated_by || '', data_alteracao: config.updated_at },
    { id: '5', nome_parametro: 'LIMIAR_ALERTA_CONSUMO', valor: config.alert_threshold_kwh, alterado_por: config.updated_by || '', data_alteracao: config.updated_at },
  ] as DirectionParameter[] : undefined;

  // Get parameter history
  const { data: history, isLoading: isLoadingHistory } = useQuery({
    queryKey: ['b2b-parameters-history'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('parametros_historico')
        .select(`
          id,
          parametro_id,
          nome_parametro,
          valor_antigo,
          valor_novo,
          alterado_por,
          data_alteracao
        `)
        .order('data_alteracao', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as ParameterHistory[];
    },
  });

  // Update parameter
  const updateParameter = useMutation({
    mutationFn: async ({ id, valor }: { id: string; valor: number }) => {
      const { data, error } = await supabase
        .from('parametros_direcao')
        .update({ 
          valor,
          alterado_por: (await supabase.auth.getUser()).data.user?.id 
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast.success(`Parâmetro ${data.nome_parametro} atualizado com sucesso!`);
      queryClient.invalidateQueries({ queryKey: ['b2b-parameters'] });
      queryClient.invalidateQueries({ queryKey: ['b2b-parameters-history'] });
      queryClient.invalidateQueries({ queryKey: ['direction-parameters'] }); // Refresh for other components
    },
    onError: (error) => {
      console.error('Error updating parameter:', error);
      toast.error('Erro ao atualizar parâmetro');
    },
  });

  // Helper functions to get specific parameters with safe defaults
  const getParameter = (key: string, defaultValue?: number) => {
    if (!config) return defaultValue;
    
    switch (key) {
      case 'T_BASE_EUR':
        return config.t_base_eur ?? defaultValue;
      case 'MARGEM_MAXIMA_PARCEIRO':
        return config.max_margin_partner ?? defaultValue;
      case 'MARGEM_MINIMA_KAM':
        return config.min_margin_kam ?? defaultValue;
      case 'CMA_MINIMO_KWH':
        return config.min_cma_kwh ?? defaultValue;
      case 'LIMIAR_ALERTA_CONSUMO':
        return config.alert_threshold_kwh ?? defaultValue;
      default:
        return defaultValue;
    }
  };

  const getTBaseValue = () => {
    return getParameter('T_BASE_EUR', 0.12);
  };

  const getMaxPartnerMargin = () => {
    return getParameter('MARGEM_MAXIMA_PARCEIRO', 30);
  };

  const getMinKamMargin = () => {
    return getParameter('MARGEM_MINIMA_KAM', 10);
  };

  const getMinCMA = () => {
    return getParameter('CMA_MINIMO_KWH', 12000);
  };

  const getConsumptionThreshold = () => {
    return getParameter('LIMIAR_ALERTA_CONSUMO', 1000);
  };

  return {
    parameters,
    history,
    isLoading,
    isLoadingHistory,
    error,
    updateParameter,
    isUpdating: updateParameter.isPending,
    getParameter,
    getTBaseValue,
    getMaxPartnerMargin,
    getMinKamMargin,
    getMinCMA,
    getConsumptionThreshold,
  };
};