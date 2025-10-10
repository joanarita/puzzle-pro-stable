import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Mission {
  id: string;
  titulo: string;
  descricao?: string;
  tipo: 'diaria' | 'semanal' | 'mensal' | 'pontual';
  publico_alvo: string;
  loja_id?: string | null;
  metrica: string;
  meta_valor: number;
  meta_tipo: string;
  recompensa_tipo: string;
  recompensa_valor?: number;
  data_inicio?: string;
  data_fim?: string;
  ativa: boolean;
  created_at: string;
}

export interface MissionProgress {
  id: string;
  missao_id: string;
  user_id: string;
  progresso_atual: number;
  concluida: boolean;
  data_conclusao?: string;
}

export const useStrategicMissions = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: missions, isLoading } = useQuery({
    queryKey: ['strategic-missions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('missoes_estrategicas')
        .select(`
          *,
          creator:profiles!missoes_estrategicas_created_by_fkey(role)
        `)
        .eq('fake', false)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Filter missions created by direction only
      const validMissions = (data || []).filter(
        (mission: any) => mission.creator?.role === 'direcao'
      );
      
      return validMissions as Mission[];
    },
  });

  const { data: activeMissions } = useQuery({
    queryKey: ['active-missions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('missoes_estrategicas')
        .select(`
          *,
          creator:profiles!missoes_estrategicas_created_by_fkey(role)
        `)
        .eq('ativa', true)
        .eq('fake', false)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Filter missions created by direction only
      const validMissions = (data || []).filter(
        (mission: any) => mission.creator?.role === 'direcao'
      );
      
      return validMissions as Mission[];
    },
  });

  const createMission = useMutation({
    mutationFn: async (mission: Omit<Mission, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('missoes_estrategicas')
        .insert([mission as any])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategic-missions'] });
      queryClient.invalidateQueries({ queryKey: ['active-missions'] });
      toast({
        title: 'Missão Criada',
        description: 'A missão foi criada com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao Criar Missão',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const updateMission = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Mission> & { id: string }) => {
      const { data, error } = await supabase
        .from('missoes_estrategicas')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategic-missions'] });
      queryClient.invalidateQueries({ queryKey: ['active-missions'] });
      toast({
        title: 'Missão Atualizada',
        description: 'A missão foi atualizada com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao Atualizar Missão',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const deleteMission = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('missoes_estrategicas')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategic-missions'] });
      queryClient.invalidateQueries({ queryKey: ['active-missions'] });
      toast({
        title: 'Missão Eliminada',
        description: 'A missão foi eliminada com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao Eliminar Missão',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    missions,
    activeMissions,
    isLoading,
    createMission: createMission.mutate,
    updateMission: updateMission.mutate,
    deleteMission: deleteMission.mutate,
    isCreating: createMission.isPending,
    isUpdating: updateMission.isPending,
    isDeleting: deleteMission.isPending,
  };
};