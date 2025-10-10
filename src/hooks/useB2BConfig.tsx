import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface B2BParameters {
  id: number;
  min_margin_kam: number;
  max_margin_partner: number;
  t_base_eur: number;
  min_cma_kwh: number;
  alert_threshold_kwh: number;
  notification_channels: {
    inapp: boolean;
    telegram: boolean;
    email: boolean;
    sms: boolean;
  };
  trigger_rules: {
    automatic: boolean;
    manual: boolean;
    hybrid: boolean;
  };
  alert_timings: {
    alert_48h: boolean;
    alert_72h: boolean;
    alert_overdue: boolean;
  };
  updated_at: string;
  updated_by: string | null;
}

export const useB2BConfig = () => {
  const queryClient = useQueryClient();

  // Get B2B configuration
  const { data: config, isLoading, error } = useQuery({
    queryKey: ['b2b-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('b2b_parameters')
        .select('*')
        .eq('id', 1)
        .single();

      if (error) throw error;
      return data as B2BParameters;
    },
  });

  // Update configuration
  const updateConfig = useMutation({
    mutationFn: async (updates: Partial<B2BParameters>) => {
      const { data, error } = await supabase
        .from('b2b_parameters')
        .upsert({
          id: 1, // único registo global
          ...updates,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Configurações guardadas com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['b2b-config'] });
      queryClient.invalidateQueries({ queryKey: ['b2b-parameters'] }); // Refresh for other components
      queryClient.invalidateQueries({ queryKey: ['direction-parameters'] }); // Refresh for other components
    },
    onError: (error: any) => {
      console.error('Error updating config:', error);
      toast.error('Erro ao guardar configurações. Tente novamente.');
    },
  });

  // Helper functions to get specific parameters
  const getTBaseValue = () => config?.t_base_eur ?? 0.12;
  const getMaxPartnerMargin = () => config?.max_margin_partner ?? 30;
  const getMinKamMargin = () => config?.min_margin_kam ?? 10;
  const getMinCMA = () => config?.min_cma_kwh ?? 12000;
  const getAlertThreshold = () => config?.alert_threshold_kwh ?? 1000;

  return {
    config,
    isLoading,
    error,
    updateConfig,
    isUpdating: updateConfig.isPending,
    getTBaseValue,
    getMaxPartnerMargin,
    getMinKamMargin,
    getMinCMA,
    getAlertThreshold,
  };
};
