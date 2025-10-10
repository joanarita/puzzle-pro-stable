import { useMutation, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface DraftSimulation {
  id: string;
  kam_id: string;
  nome_cenario: string;
  consumo_mensal_kwh: number;
  duracao_meses: number;
  cma_kwh: number;
  k_margem: number;
  comissao_calculada: number;
  distribuicao_comissao: any;
  cenarios_testados: any;
  observacoes: string;
  created_at: string;
  updated_at: string;
}

interface CreateDraftSimulationData {
  nome_cenario: string;
  consumo_mensal_kwh: number;
  duracao_meses: number;
  k_margem: number;
  comissao_calculada: number;
  distribuicao_comissao?: any;
  cenarios_testados?: any;
  observacoes?: string;
}

export const useDraftSimulations = () => {
  // Get draft simulations
  const { data: draftSimulations, refetch: refetchDrafts } = useQuery({
    queryKey: ['draft-simulations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('b2b_simulacoes_rascunho')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return data as DraftSimulation[];
    },
  });

  // Create draft simulation
  const createDraftSimulation = useMutation({
    mutationFn: async (draftData: CreateDraftSimulationData) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');
      
      const cma_kwh = draftData.consumo_mensal_kwh * draftData.duracao_meses;
      
      const { data, error } = await supabase
        .from('b2b_simulacoes_rascunho')
        .insert([{
          ...draftData,
          kam_id: user.id,
          cma_kwh,
        }])
        .select()
        .single();

      if (error) throw error;
      return data as DraftSimulation;
    },
    onSuccess: () => {
      toast.success('Cenário rascunho guardado com sucesso!');
      refetchDrafts();
    },
    onError: (error) => {
      console.error('Error creating draft simulation:', error);
      toast.error('Erro ao guardar cenário rascunho');
    },
  });

  // Delete draft simulation
  const deleteDraftSimulation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('b2b_simulacoes_rascunho')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Cenário rascunho removido');
      refetchDrafts();
    },
    onError: (error) => {
      console.error('Error deleting draft simulation:', error);
      toast.error('Erro ao remover cenário rascunho');
    },
  });

  return {
    draftSimulations,
    createDraftSimulation,
    deleteDraftSimulation,
    isCreatingDraft: createDraftSimulation.isPending,
    isDeletingDraft: deleteDraftSimulation.isPending,
    refetchDrafts,
  };
};