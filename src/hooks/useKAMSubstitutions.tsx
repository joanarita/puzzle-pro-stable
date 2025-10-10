import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface KAMSubstitution {
  id: string;
  kam_origem: string;
  kam_destino: string | null;
  data_inicio: string;
  data_fim: string | null;
  motivo: string;
  tipo: 'pausa_total' | 'transferencia_criticas';
  status: 'ativa' | 'finalizada';
  atividades_pausadas: number;
  atividades_transferidas: number;
  created_by: string;
  created_at: string;
  updated_at: string;
  kam_origem_profile?: {
    nome: string;
    email: string;
  };
  kam_destino_profile?: {
    nome: string;
    email: string;
  };
}

export interface KAMProfile {
  user_id: string;
  nome: string;
  email: string;
  role: string;
  estado: string;
}

export interface ActivitySummary {
  total_activities: number;
  critical_activities: number; // < 3 days
  paused_activities: number;
  transferred_activities: number;
}

export const useKAMSubstitutions = () => {
  const { user, profile } = useAuth();
  const [substitutions, setSubstitutions] = useState<KAMSubstitution[]>([]);
  const [availableKAMs, setAvailableKAMs] = useState<KAMProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSubstitutions = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      let query = supabase
        .from('b2b_kam_substitutions')
        .select(`
          *,
          kam_origem_profile:profiles!kam_origem (
            nome,
            email
          ),
          kam_destino_profile:profiles!kam_destino (
            nome,
            email
          )
        `)
        .order('created_at', { ascending: false });

      // If user is KAM, only show their substitutions
      if (profile?.role === 'kam') {
        query = query.or(`kam_origem.eq.${user.id},kam_destino.eq.${user.id}`);
      }

      const { data, error } = await query;

      if (error) throw error;
      setSubstitutions((data || []) as KAMSubstitution[]);
    } catch (error) {
      console.error('Error fetching substitutions:', error);
      toast.error('Erro ao carregar substituições');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableKAMs = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, nome, email, role, estado')
        .eq('role', 'kam')
        .eq('estado', 'ativo')
        .order('nome');

      if (error) throw error;
      setAvailableKAMs(data || []);
    } catch (error) {
      console.error('Error fetching KAMs:', error);
      toast.error('Erro ao carregar lista de KAMs');
    }
  };

  const getActivitySummary = async (kamId: string): Promise<ActivitySummary> => {
    try {
      const { data: activities, error } = await supabase
        .from('b2b_activities')
        .select('id, due_date, status, is_paused, temporary_assigned_to')
        .eq('assigned_to', kamId)
        .eq('status', 'pendente');

      if (error) throw error;

      const now = new Date();
      const threeDaysFromNow = new Date();
      threeDaysFromNow.setDate(now.getDate() + 3);

      const summary: ActivitySummary = {
        total_activities: activities?.length || 0,
        critical_activities: activities?.filter(a => 
          new Date(a.due_date) <= threeDaysFromNow && !a.is_paused && !a.temporary_assigned_to
        ).length || 0,
        paused_activities: activities?.filter(a => a.is_paused).length || 0,
        transferred_activities: activities?.filter(a => a.temporary_assigned_to).length || 0
      };

      return summary;
    } catch (error) {
      console.error('Error getting activity summary:', error);
      return {
        total_activities: 0,
        critical_activities: 0,
        paused_activities: 0,
        transferred_activities: 0
      };
    }
  };

  const createSubstitution = async (
    kamOrigemId: string,
    dataInicio: string,
    motivo: string,
    tipo: 'pausa_total' | 'transferencia_criticas',
    kamDestinoId?: string,
    dataFim?: string
  ) => {
    try {
      const { data, error } = await supabase
        .rpc('create_kam_substitution', {
          kam_origem_id: kamOrigemId,
          data_inicio_param: dataInicio,
          motivo_param: motivo,
          tipo_param: tipo,
          kam_destino_id: kamDestinoId || null,
          data_fim_param: dataFim || null
        });

      if (error) throw error;

      toast.success('Substituição criada com sucesso');
      await fetchSubstitutions();
      return data;
    } catch (error) {
      console.error('Error creating substitution:', error);
      toast.error('Erro ao criar substituição');
      throw error;
    }
  };

  const finalizeSubstitution = async (substitutionId: string) => {
    try {
      const { data, error } = await supabase
        .rpc('finalize_kam_substitution', {
          substitution_id_param: substitutionId
        });

      if (error) throw error;

      toast.success('Substituição finalizada com sucesso');
      await fetchSubstitutions();
      return data;
    } catch (error) {
      console.error('Error finalizing substitution:', error);
      toast.error('Erro ao finalizar substituição');
      throw error;
    }
  };

  const pauseActivities = async (kamId: string, motivo?: string) => {
    try {
      const { data, error } = await supabase
        .rpc('pause_b2b_activities', {
          kam_id_param: kamId,
          motivo_param: motivo || 'Substituição em loja'
        });

      if (error) throw error;

      const result = data as any;
      toast.success(`${result.activities_paused} atividades pausadas`);
      return data;
    } catch (error) {
      console.error('Error pausing activities:', error);
      toast.error('Erro ao pausar atividades');
      throw error;
    }
  };

  const transferCriticalActivities = async (
    kamOrigemId: string,
    kamDestinoId: string,
    daysThreshold: number = 3
  ) => {
    try {
      const { data, error } = await supabase
        .rpc('transfer_critical_activities', {
          kam_origem_param: kamOrigemId,
          kam_destino_param: kamDestinoId,
          days_threshold: daysThreshold
        });

      if (error) throw error;

      const result = data as any;
      toast.success(`${result.activities_transferred} atividades críticas transferidas`);
      return data;
    } catch (error) {
      console.error('Error transferring activities:', error);
      toast.error('Erro ao transferir atividades');
      throw error;
    }
  };

  const resumeActivities = async (kamId: string) => {
    try {
      const { data, error } = await supabase
        .rpc('resume_b2b_activities', {
          kam_id_param: kamId
        });

      if (error) throw error;

      const result = data as any;
      toast.success(`${result.activities_resumed} atividades reativadas, ${result.activities_returned} atividades devolvidas`);
      return data;
    } catch (error) {
      console.error('Error resuming activities:', error);
      toast.error('Erro ao reativar atividades');
      throw error;
    }
  };

  const getActiveSubstitution = (kamId: string): KAMSubstitution | null => {
    return substitutions.find(s => 
      s.kam_origem === kamId && s.status === 'ativa'
    ) || null;
  };

  const checkKAMInSubstitution = (kamId: string): boolean => {
    return substitutions.some(s => 
      s.kam_origem === kamId && s.status === 'ativa'
    );
  };

  useEffect(() => {
    if (user) {
      fetchSubstitutions();
      fetchAvailableKAMs();
    }
  }, [user]);

  return {
    substitutions,
    availableKAMs,
    loading,
    getActivitySummary,
    createSubstitution,
    finalizeSubstitution,
    pauseActivities,
    transferCriticalActivities,
    resumeActivities,
    getActiveSubstitution,
    checkKAMInSubstitution,
    refreshData: () => {
      fetchSubstitutions();
      fetchAvailableKAMs();
    }
  };
};