import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface SimulationWithFollowup {
  id: string;
  kam_id: string;
  consumo_mensal_kwh: number;
  duracao_meses: number;
  cma_kwh: number;
  status: 'guardada' | 'convertida' | 'descartada';
  created_at: string;
  created_by: string;
  followup_activity_id?: string;
  followup_activity?: {
    id: string;
    title: string;
    description: string;
    status: string;
    due_date: string;
    activity_type: string;
    auto_generated: boolean;
  };
}

export interface SimulationFollowupStats {
  total_simulations: number;
  guardadas: number;
  convertidas: number;
  descartadas: number;
  with_followup: number;
  pending_followups: number;
  completed_followups: number;
  conversion_rate: number;
}

export const useSimulationFollowups = () => {
  const { user } = useAuth();
  const [simulations, setSimulations] = useState<SimulationWithFollowup[]>([]);
  const [stats, setStats] = useState<SimulationFollowupStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSimulations = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('b2b_simulacoes')
        .select(`
          id,
          kam_id,
          consumo_mensal_kwh,
          duracao_meses,
          cma_kwh,
          status,
          created_at,
          created_by,
          followup_activity_id,
          followup_activity:b2b_activities!followup_activity_id (
            id,
            title,
            description,
            status,
            due_date,
            activity_type,
            auto_generated
          )
        `)
        .eq('kam_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSimulations((data || []) as SimulationWithFollowup[]);
    } catch (error) {
      console.error('Error fetching simulations:', error);
      toast.error('Erro ao carregar simulações');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .rpc('get_simulation_followup_stats', { kam_id_param: user.id });

      if (error) throw error;
      setStats(data as unknown as SimulationFollowupStats);
    } catch (error) {
      console.error('Error fetching simulation stats:', error);
    }
  };

  const updateSimulationStatus = async (simulationId: string, status: 'guardada' | 'convertida' | 'descartada') => {
    try {
      const { error } = await supabase
        .from('b2b_simulacoes')
        .update({ status })
        .eq('id', simulationId);

      if (error) throw error;

      // If marking as discarded and has followup, complete the activity
      if (status === 'descartada') {
        const simulation = simulations.find(s => s.id === simulationId);
        if (simulation?.followup_activity_id) {
          await supabase
            .from('b2b_activities')
            .update({ status: 'concluida', updated_at: new Date().toISOString() })
            .eq('id', simulation.followup_activity_id);
        }
      }

      toast.success('Status da simulação atualizado');
      await fetchSimulations();
      await fetchStats();
    } catch (error) {
      console.error('Error updating simulation status:', error);
      toast.error('Erro ao atualizar status da simulação');
    }
  };

  const rescheduleFollowup = async (activityId: string, newDueDate: string) => {
    try {
      const { error } = await supabase
        .from('b2b_activities')
        .update({ 
          due_date: newDueDate, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', activityId);

      if (error) throw error;

      toast.success('Prazo da atividade reagendado');
      await fetchSimulations();
    } catch (error) {
      console.error('Error rescheduling followup:', error);
      toast.error('Erro ao reagendar atividade');
    }
  };

  const completeFollowup = async (activityId: string, converted: boolean = false) => {
    try {
      const { error } = await supabase
        .from('b2b_activities')
        .update({ 
          status: 'concluida', 
          updated_at: new Date().toISOString() 
        })
        .eq('id', activityId);

      if (error) throw error;

      // If converted, also update the simulation status
      if (converted) {
        const simulation = simulations.find(s => s.followup_activity_id === activityId);
        if (simulation) {
          await updateSimulationStatus(simulation.id, 'convertida');
        }
      }

      toast.success(converted ? 'Simulação convertida em contrato!' : 'Follow-up concluído');
      await fetchSimulations();
      await fetchStats();
    } catch (error) {
      console.error('Error completing followup:', error);
      toast.error('Erro ao concluir follow-up');
    }
  };

  // Process follow-ups automatically (called by background job)
  const processFollowups = async () => {
    try {
      await supabase.rpc('generate_followup_from_simulation');
      await fetchSimulations();
      await fetchStats();
    } catch (error) {
      console.error('Error processing followups:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchSimulations();
      fetchStats();
    }
  }, [user]);

  return {
    simulations,
    stats,
    loading,
    updateSimulationStatus,
    rescheduleFollowup,
    completeFollowup,
    processFollowups,
    refreshData: () => {
      fetchSimulations();
      fetchStats();
    }
  };
};