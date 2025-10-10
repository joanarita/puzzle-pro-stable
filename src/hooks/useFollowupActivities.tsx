import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface Activity {
  id: string;
  title: string;
  description: string;
  deal_type: string;
  deal_id: string;
  assigned_to: string;
  created_by: string;
  due_date: string;
  status: string;
  origin_contract_id?: string;
  auto_generated: boolean;
  activity_type?: string;
  created_at: string;
  updated_at: string;
  is_paused?: boolean;
  temporary_assigned_to?: string;
  pause_reason?: string;
  paused_at?: string;
  original_due_date?: string;
}

interface FollowupStats {
  total_auto_activities: number;
  completed_followups: number;
  pending_followups: number;
  overdue_followups: number;
  pos_venda_activities: number;
  recuperacao_activities: number;
  completion_rate: number;
}

interface KAMPerformance {
  kam_id: string;
  kam_name: string;
  total_auto_activities: number;
  completed_activities: number;
  overdue_activities: number;
  completion_rate: number;
}

export function useFollowupActivities() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [followupStats, setFollowupStats] = useState<FollowupStats | null>(null);
  const [kamPerformance, setKAMPerformance] = useState<KAMPerformance[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch activities for current user (KAM view)
  const fetchMyActivities = async () => {
    if (!profile?.user_id || profile.role !== 'kam') return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('b2b_activities')
        .select('*')
        .eq('assigned_to', profile.user_id)
        .order('due_date', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error('Error fetching activities:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar atividades",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch all auto-generated activities (Coordination view)
  const fetchAllAutoActivities = async () => {
    if (!profile?.user_id || !['coordenacao', 'direcao'].includes(profile.role || '')) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('b2b_activities')
        .select(`
          *,
          assigned_profile:profiles(nome, email)
        `)
        .eq('auto_generated', true)
        .order('due_date', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error('Error fetching auto activities:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar atividades automáticas",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch follow-up statistics
  const fetchFollowupStats = async (startDate?: string, endDate?: string) => {
    if (!profile?.user_id || !['coordenacao', 'direcao'].includes(profile.role || '')) return;

    try {
      const { data, error } = await supabase.rpc('get_followup_stats', {
        p_start_date: startDate || null,
        p_end_date: endDate || null
      });

      if (error) throw error;
      if (data && data.length > 0) {
        setFollowupStats(data[0] as FollowupStats);
      }
    } catch (error) {
      console.error('Error fetching followup stats:', error);
    }
  };

  // Fetch KAM performance data
  const fetchKAMPerformance = async () => {
    if (!profile?.user_id || !['coordenacao', 'direcao'].includes(profile.role || '')) return;

    try {
      const { data, error } = await supabase.rpc('get_kam_followup_performance');

      if (error) throw error;
      setKAMPerformance(data || []);
    } catch (error) {
      console.error('Error fetching KAM performance:', error);
    }
  };

  // Update activity status
  const updateActivityStatus = async (activityId: string, status: string, notes?: string) => {
    try {
      const updateData: any = { 
        status,
        updated_at: new Date().toISOString()
      };

      if (status === 'concluida') {
        updateData.completed_at = new Date().toISOString();
      }

      if (notes) {
        updateData.description = updateData.description + '\n\nNotas: ' + notes;
      }

      const { error } = await supabase
        .from('b2b_activities')
        .update(updateData)
        .eq('id', activityId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Estado da atividade atualizado",
      });

      // Refresh activities
      if (profile?.role === 'kam') {
        await fetchMyActivities();
      } else {
        await fetchAllAutoActivities();
      }
      
      // Refresh stats if coordination
      if (['coordenacao', 'direcao'].includes(profile?.role || '')) {
        await fetchFollowupStats();
        await fetchKAMPerformance();
      }

    } catch (error: any) {
      console.error('Error updating activity:', error);
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar atividade",
        variant: "destructive",
      });
    }
  };

  // Reschedule activity (KAM can reschedule manually)
  const rescheduleActivity = async (activityId: string, newDueDate: string) => {
    try {
      const { error } = await supabase
        .from('b2b_activities')
        .update({ 
          due_date: newDueDate,
          updated_at: new Date().toISOString()
        })
        .eq('id', activityId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Atividade reagendada com sucesso",
      });

      // Refresh activities
      if (profile?.role === 'kam') {
        await fetchMyActivities();
      } else {
        await fetchAllAutoActivities();
      }

    } catch (error: any) {
      console.error('Error rescheduling activity:', error);
      toast({
        title: "Erro",
        description: error.message || "Erro ao reagendar atividade",
        variant: "destructive",
      });
    }
  };

  // Get activities related to a specific contract
  const getContractActivities = async (contractId: string) => {
    try {
      const { data, error } = await supabase
        .from('b2b_activities')
        .select('*')
        .eq('origin_contract_id', contractId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching contract activities:', error);
      return [];
    }
  };

  // Filter activities by type
  const getFilteredActivities = (filterType?: 'auto' | 'manual' | 'pos_venda' | 'recuperacao' | 'overdue' | 'pending' | 'completed') => {
    let filtered = activities;

    switch (filterType) {
      case 'auto':
        filtered = activities.filter(a => a.auto_generated);
        break;
      case 'manual':
        filtered = activities.filter(a => !a.auto_generated);
        break;
      case 'pos_venda':
        filtered = activities.filter(a => a.activity_type === 'pos_venda');
        break;
      case 'recuperacao':
        filtered = activities.filter(a => a.activity_type === 'recuperacao');
        break;
      case 'overdue':
        filtered = activities.filter(a => a.status === 'pendente' && new Date(a.due_date) < new Date());
        break;
      case 'pending':
        filtered = activities.filter(a => a.status === 'pendente');
        break;
      case 'completed':
        filtered = activities.filter(a => a.status === 'concluida');
        break;
      default:
        break;
    }

    return filtered;
  };

  useEffect(() => {
    if (profile?.user_id) {
      if (profile.role === 'kam') {
        fetchMyActivities();
      } else if (['coordenacao', 'direcao'].includes(profile.role || '')) {
        fetchAllAutoActivities();
        fetchFollowupStats();
        fetchKAMPerformance();
      }
    }
  }, [profile]);

  return {
    activities,
    followupStats,
    kamPerformance,
    isLoading,
    fetchMyActivities,
    fetchAllAutoActivities,
    fetchFollowupStats,
    fetchKAMPerformance,
    updateActivityStatus,
    rescheduleActivity,
    getContractActivities,
    getFilteredActivities,
    refreshData: () => {
      if (profile?.role === 'kam') {
        fetchMyActivities();
      } else if (['coordenacao', 'direcao'].includes(profile?.role || '')) {
        fetchAllAutoActivities();
        fetchFollowupStats();
        fetchKAMPerformance();
      }
    }
  };
}