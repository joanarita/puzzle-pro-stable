import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useB2BParameters } from './useB2BParameters';

interface TParameter {
  id: string;
  versao: string;
  ativo: boolean;
  created_at: string;
  created_by: string;
}

interface TEscalon {
  id: string;
  parametros_id: string;
  cma_min_kwh: number;
  cma_max_kwh: number | null;
  t_valor_eur: number;
  ordem: number;
}

interface CommissionScenario {
  scenario_name: string;
  t_valor_eur: number;
  comissao_total: number;
  cma_applicable: boolean;
}

export const useTParameters = () => {
  const { getTBaseValue } = useB2BParameters();
  // Get active T parameters
  const { data: activeParams, isLoading: isLoadingParams } = useQuery({
    queryKey: ['active-t-parameters'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('b2b_parametros_t')
        .select('*')
        .eq('ativo', true)
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) throw error;
      return data[0] as TParameter | null;
    },
  });

  // Get T escalons for active parameters
  const { data: escalons, isLoading: isLoadingEscalons } = useQuery({
    queryKey: ['t-escalons', activeParams?.id],
    queryFn: async () => {
      if (!activeParams?.id) return [];
      
      const { data, error } = await supabase
        .from('b2b_parametros_t_escaloes')
        .select('*')
        .eq('parametros_id', activeParams.id)
        .order('ordem');

      if (error) throw error;
      return data as TEscalon[];
    },
    enabled: !!activeParams?.id,
  });

  const getApplicableT = (cma_kwh: number): number => {
    // Use centralized T value from direction parameters
    return getTBaseValue();
  };

  const getAllScenarios = (cma_kwh: number, k_margem: number): CommissionScenario[] => {
    // For now, return single scenario with centralized T value
    // This can be expanded later if multiple T tiers are needed
    const t_value = getTBaseValue();
    const p = cma_kwh / 1000;
    const c = p * k_margem;
    
    return [{
      scenario_name: 'Cenário Atual',
      t_valor_eur: t_value,
      comissao_total: c * t_value,
      cma_applicable: true
    }];
  };

  const calculateCommissionWithT = (cma_kwh: number, k_margem: number): number => {
    const t = getApplicableT(cma_kwh);
    const p = cma_kwh / 1000;
    const c = p * k_margem;
    return c * t;
  };

  return {
    activeParams: null, // Deprecated in favor of centralized parameters
    escalons: null, // Deprecated in favor of centralized parameters  
    isLoading: false, // Now using centralized system
    getApplicableT,
    getAllScenarios,
    calculateCommissionWithT,
    hasMultipleScenarios: false, // Single scenario for now
  };
};