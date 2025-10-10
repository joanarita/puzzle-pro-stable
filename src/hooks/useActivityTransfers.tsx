import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface ActivityTransferLog {
  id: string;
  activity_id: string;
  kam_origem: string;
  kam_destino: string;
  transferido_por: string;
  motivo: string | null;
  created_at: string;
  kam_origem_profile?: { nome: string };
  kam_destino_profile?: { nome: string };
  transferido_por_profile?: { nome: string };
  activity?: {
    title: string;
    deal_type: string;
    deal_id: string;
  };
}

interface TransferStats {
  total_transfers: number;
  last_30_days: number;
  by_kam: Array<{
    kam_origem: string;
    kam_destino: string;
    count: number;
  }>;
}

interface ActivityForTransfer {
  id: string;
  title: string;
  deal_type: string;
  deal_id: string;
  status: string;
  due_date: string;
  assigned_to: string;
  assigned_to_profile?: { nome: string };
}

export function useActivityTransfers() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [transferLogs, setTransferLogs] = useState<ActivityTransferLog[]>([]);
  const [transferStats, setTransferStats] = useState<TransferStats | null>(null);
  const [availableKAMs, setAvailableKAMs] = useState<Array<{ user_id: string; nome: string; email: string }>>([]);
  const [activitiesForTransfer, setActivitiesForTransfer] = useState<ActivityForTransfer[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch available KAMs
  const fetchAvailableKAMs = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, nome, email')
        .eq('role', 'kam')
        .eq('estado', 'ativo')
        .order('nome');

      if (error) throw error;
      setAvailableKAMs(data || []);
    } catch (error) {
      console.error('Error fetching KAMs:', error);
    }
  };

  // Fetch transfer logs
  const fetchTransferLogs = async () => {
    if (!profile?.user_id || !['coordenacao', 'direcao'].includes(profile.role || '')) return;

    try {
      const { data, error } = await supabase
        .from('b2b_activity_transfer_log')
        .select(`
          *,
          activity:b2b_activities(title, deal_type, deal_id)
        `)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      // Fetch profile names separately to avoid foreign key issues
      if (data && data.length > 0) {
        const kamOrigemIds = [...new Set(data.map(log => log.kam_origem))];
        const kamDestinoIds = [...new Set(data.map(log => log.kam_destino))];
        const transferidoPorIds = [...new Set(data.map(log => log.transferido_por))];
        const allUserIds = [...new Set([...kamOrigemIds, ...kamDestinoIds, ...transferidoPorIds])];

        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, nome')
          .in('user_id', allUserIds);

        const profilesMap = (profiles || []).reduce((acc, p) => {
          acc[p.user_id] = p;
          return acc;
        }, {} as Record<string, { nome: string }>);

        const enrichedLogs = data.map(log => ({
          ...log,
          kam_origem_profile: profilesMap[log.kam_origem],
          kam_destino_profile: profilesMap[log.kam_destino],
          transferido_por_profile: profilesMap[log.transferido_por]
        }));

        setTransferLogs(enrichedLogs as ActivityTransferLog[]);
      } else {
        setTransferLogs([]);
      }
    } catch (error) {
      console.error('Error fetching transfer logs:', error);
    }
  };

  // Fetch transfer statistics
  const fetchTransferStats = async () => {
    if (!profile?.user_id || !['coordenacao', 'direcao'].includes(profile.role || '')) return;

    try {
      const { data, error } = await supabase.rpc('get_activity_transfer_stats');
      if (error) throw error;
      setTransferStats(data as any as TransferStats);
    } catch (error) {
      console.error('Error fetching transfer stats:', error);
    }
  };

  // Fetch activities for a specific KAM
  const fetchActivitiesForKAM = async (kamId: string) => {
    try {
      const { data, error } = await supabase
        .from('b2b_activities')
        .select(`
          id,
          title,
          deal_type,
          deal_id,
          status,
          due_date,
          assigned_to
        `)
        .eq('assigned_to', kamId)
        .in('status', ['pendente', 'em_andamento'])
        .order('due_date', { ascending: true });

      if (error) throw error;

      // Fetch profile names separately
      if (data && data.length > 0) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('user_id, nome')
          .eq('user_id', kamId)
          .single();

        const enrichedActivities = data.map(activity => ({
          ...activity,
          assigned_to_profile: profile || { nome: 'Unknown' }
        }));

        setActivitiesForTransfer(enrichedActivities as ActivityForTransfer[]);
      } else {
        setActivitiesForTransfer([]);
      }
    } catch (error) {
      console.error('Error fetching activities:', error);
      setActivitiesForTransfer([]);
    }
  };

  // Transfer specific activities
  const transferSpecificActivities = async (
    kamOrigem: string,
    kamDestino: string,
    activityIds: string[],
    motivo?: string
  ) => {
    if (!profile?.user_id || !['coordenacao', 'direcao'].includes(profile.role || '')) {
      throw new Error('Acesso negado');
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.rpc('transfer_activities', {
        p_kam_origem: kamOrigem,
        p_kam_destino: kamDestino,
        p_activity_ids: activityIds,
        p_motivo: motivo
      });

      if (error) throw error;

      toast({
        title: "Transferência Concluída",
        description: `${(data as any)?.transferred_count || 0} atividades transferidas com sucesso`,
      });

      // Refresh data
      await Promise.all([
        fetchTransferLogs(),
        fetchTransferStats(),
        fetchActivitiesForKAM(kamOrigem)
      ]);

      return data;
    } catch (error: any) {
      console.error('Error transferring activities:', error);
      toast({
        title: "Erro na Transferência",
        description: error.message || "Erro ao transferir atividades",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Transfer all activities from one KAM to another
  const transferAllActivities = async (
    kamOrigem: string,
    kamDestino: string,
    motivo?: string
  ) => {
    if (!profile?.user_id || !['coordenacao', 'direcao'].includes(profile.role || '')) {
      throw new Error('Acesso negado');
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.rpc('transfer_activities', {
        p_kam_origem: kamOrigem,
        p_kam_destino: kamDestino,
        p_motivo: motivo
      });

      if (error) throw error;

      toast({
        title: "Transferência Completa",
        description: `Todas as ${(data as any)?.transferred_count || 0} atividades ativas foram transferidas`,
      });

      // Refresh data
      await Promise.all([
        fetchTransferLogs(),
        fetchTransferStats()
      ]);

      return data;
    } catch (error: any) {
      console.error('Error transferring all activities:', error);
      toast({
        title: "Erro na Transferência",
        description: error.message || "Erro ao transferir todas as atividades",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Get workload analysis for KAMs
  const getKAMWorkloadAnalysis = async () => {
    try {
      // First get all KAMs
      const { data: kams, error: kamsError } = await supabase
        .from('profiles')
        .select('user_id, nome')
        .eq('role', 'kam')
        .eq('estado', 'ativo');

      if (kamsError) throw kamsError;

      // Then get their activities
      const { data: activities, error: activitiesError } = await supabase
        .from('b2b_activities')
        .select('id, status, due_date, assigned_to')
        .in('assigned_to', (kams || []).map(k => k.user_id));

      if (activitiesError) throw activitiesError;

      return (kams || []).map(kam => {
        const kamActivities = (activities || []).filter(a => a.assigned_to === kam.user_id);
        const pendingActivities = kamActivities.filter(a => ['pendente', 'em_andamento'].includes(a.status));
        const overdueActivities = kamActivities.filter(a => 
          ['pendente', 'em_andamento'].includes(a.status) && 
          new Date(a.due_date) < new Date()
        );

        return {
          user_id: kam.user_id,
          nome: kam.nome,
          total_activities: kamActivities.length,
          pending_activities: pendingActivities.length,
          overdue_activities: overdueActivities.length,
          workload_percentage: pendingActivities.length > 0 ? (overdueActivities.length / pendingActivities.length) * 100 : 0
        };
      });
    } catch (error) {
      console.error('Error getting KAM workload analysis:', error);
      return [];
    }
  };

  useEffect(() => {
    if (profile?.user_id && ['coordenacao', 'direcao'].includes(profile.role || '')) {
      fetchAvailableKAMs();
      fetchTransferLogs();
      fetchTransferStats();
    }
  }, [profile]);

  return {
    transferLogs,
    transferStats,
    availableKAMs,
    activitiesForTransfer,
    isLoading,
    fetchActivitiesForKAM,
    transferSpecificActivities,
    transferAllActivities,
    getKAMWorkloadAnalysis,
    refreshData: () => {
      fetchTransferLogs();
      fetchTransferStats();
    }
  };
}