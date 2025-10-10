import { useMutation, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface SimulationResult {
  k: number;
  p: number;
  c: number;
  t: number;
  comissao: number;
}

interface SimulationData {
  simulation_id: string;
  cma_kwh: number;
  consumo_mensal_kwh: number;
  duracao_meses: number;
  resultados: SimulationResult[];
  t_parametros_version: string;
}

export const useB2BSimulator = () => {
  // Get simulation history
  const { data: simulationHistory, refetch: refetchHistory } = useQuery({
    queryKey: ['b2b-simulation-history'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('b2b_simulacoes')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return data;
    },
  });

  // Create simulation
  const createSimulation = useMutation({
    mutationFn: async ({
      consumo_mensal_kwh,
      duracao_meses,
      valores_k,
      has_partner,
      partner_margin,
      partner_value,
      kam_value,
      total_commission,
      is_high_margin,
      scenarios_tested,
    }: {
      consumo_mensal_kwh: number;
      duracao_meses: number;
      valores_k: number[];
      has_partner?: boolean;
      partner_margin?: number;
      partner_value?: number;
      kam_value?: number;
      total_commission?: number;
      is_high_margin?: boolean;
      scenarios_tested?: any[];
    }) => {
      // Use edge function to create simulation with scenario data
      const { data, error } = await supabase.functions.invoke('create-b2b-simulation', {
        body: {
          consumo_mensal_kwh,
          duracao_meses,
          valores_k,
          scenarios_tested,
          has_partner,
          partner_margin,
          partner_value,
          kam_value,
          total_commission,
        }
      });

      if (error) throw error;
      
      // Log the distribution data and scenarios for future database enhancement
      console.log('Commission distribution and scenarios:', {
        has_partner,
        partner_margin,
        partner_value,
        kam_value,
        total_commission,
        is_high_margin,
        scenarios_tested
      });
      
      // Send coordination alert for high margins
      if (is_high_margin && has_partner) {
        try {
          await supabase.functions.invoke('send-high-margin-alert', {
            body: {
              partner_margin,
              total_commission,
              consumo_mensal_kwh,
              duracao_meses
            }
          });
        } catch (alertError) {
          console.warn('Failed to send high margin alert:', alertError);
        }
      }
      
      return data as unknown as SimulationData;
    },
    onSuccess: () => {
      toast.success('Simulação criada com sucesso!');
      refetchHistory();
    },
    onError: (error) => {
      console.error('Error creating simulation:', error);
      toast.error('Erro ao criar simulação');
    },
  });

  return {
    simulationHistory,
    createSimulation,
    isCreating: createSimulation.isPending,
  };
};