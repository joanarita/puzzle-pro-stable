import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export interface ActivityAlert {
  id: string;
  activity_id: string;
  alert_type: 'expira_hoje' | 'atrasada' | 'a_vencer';
  created_at: string;
  resolved_at?: string;
  kam_id: string;
  activity: {
    id: string;
    deal_id: string;
    deal_type: 'partner' | 'direct';
    title: string;
    description?: string;
    due_date: string;
    status: 'pendente' | 'em_andamento' | 'concluida';
  };
}

export interface ActivityMetrics {
  total_activities: number;
  completed_activities: number;
  completion_rate: number;
  overdue_count: number;
  due_today_count: number;
  due_soon_count: number;
}

export function useActivityAlerts() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [alerts, setAlerts] = useState<ActivityAlert[]>([]);
  const [allAlerts, setAllAlerts] = useState<ActivityAlert[]>([]);
  const [metrics, setMetrics] = useState<ActivityMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchKamAlerts = async () => {
    if (!profile?.user_id) return;

    try {
      const { data, error } = await supabase
        .from('b2b_activity_alerts')
        .select(`
          *,
          activity:b2b_activities(*)
        `)
        .eq('kam_id', profile.user_id)
        .is('resolved_at', null)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      setAlerts((data || []) as ActivityAlert[]);
    } catch (error) {
      console.error('Error fetching KAM alerts:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar alertas de atividades",
        variant: "destructive",
      });
    }
  };

  const fetchAllAlerts = async () => {
    if (!profile?.role || !['coordenacao', 'direcao'].includes(profile.role)) return;

    try {
      const { data, error } = await supabase
        .from('b2b_activity_alerts')
        .select(`
          *,
          activity:b2b_activities(*),
          kam:profiles!b2b_activity_alerts_kam_id_fkey(nome)
        `)
        .is('resolved_at', null)
        .order('alert_type', { ascending: false }) // atrasada, expira_hoje, a_vencer
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAllAlerts((data || []) as ActivityAlert[]);
    } catch (error) {
      console.error('Error fetching all alerts:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar alertas globais",
        variant: "destructive",
      });
    }
  };

  const fetchMetrics = async () => {
    if (!profile?.user_id) return;

    try {
      // For KAM: get their own metrics
      // For Coordination: get global metrics
      const isCoordination = ['coordenacao', 'direcao'].includes(profile.role || '');
      
      let query = supabase.from('b2b_activities').select('*');
      
      if (!isCoordination) {
        query = query.eq('created_by', profile.user_id);
      }

      const { data: activities, error } = await query;

      if (error) throw error;

      const total = activities?.length || 0;
      const completed = activities?.filter(a => a.status === 'concluida').length || 0;
      const today = new Date().toISOString().split('T')[0];
      const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const overdue = activities?.filter(a => 
        a.due_date < today && a.status !== 'concluida'
      ).length || 0;

      const dueToday = activities?.filter(a => 
        a.due_date === today && a.status !== 'concluida'
      ).length || 0;

      const dueSoon = activities?.filter(a => 
        a.due_date > today && a.due_date <= threeDaysFromNow && a.status !== 'concluida'
      ).length || 0;

      setMetrics({
        total_activities: total,
        completed_activities: completed,
        completion_rate: total > 0 ? Math.round((completed / total) * 100) : 0,
        overdue_count: overdue,
        due_today_count: dueToday,
        due_soon_count: dueSoon
      });
    } catch (error) {
      console.error('Error fetching metrics:', error);
    }
  };

  const resolveAlert = async (alertId: string) => {
    try {
      const { error } = await supabase
        .from('b2b_activity_alerts')
        .update({ resolved_at: new Date().toISOString() })
        .eq('id', alertId);

      if (error) throw error;

      // Refresh alerts
      await fetchKamAlerts();
      await fetchAllAlerts();

      toast({
        title: "Sucesso",
        description: "Alerta resolvido com sucesso",
      });
    } catch (error) {
      console.error('Error resolving alert:', error);
      toast({
        title: "Erro",
        description: "Erro ao resolver alerta",
        variant: "destructive",
      });
    }
  };

  const sendReminder = async (kamId: string, activityTitle: string) => {
    try {
      // Here you could integrate with email/notification system
      // For now, just show a success message
      toast({
        title: "Lembrete Enviado",
        description: `Lembrete enviado para o KAM sobre "${activityTitle}"`,
      });
    } catch (error) {
      console.error('Error sending reminder:', error);
      toast({
        title: "Erro",
        description: "Erro ao enviar lembrete",
        variant: "destructive",
      });
    }
  };

  const getAlertBadgeProps = (alertType: string) => {
    switch (alertType) {
      case 'atrasada':
        return { variant: 'destructive' as const, label: '⚠️ Atrasada', color: 'text-red-600' };
      case 'expira_hoje':
        return { variant: 'secondary' as const, label: '⏰ Expira Hoje', color: 'text-orange-600' };
      case 'a_vencer':
        return { variant: 'outline' as const, label: '📅 A Vencer', color: 'text-yellow-600' };
      default:
        return { variant: 'outline' as const, label: 'Alerta', color: 'text-gray-600' };
    }
  };

  const getAISuggestion = (alertType: string, activityTitle: string): string => {
    const suggestions = {
      atrasada: `Atenção, a atividade "${activityTitle}" já ultrapassou o prazo. Recomendo priorizar este contacto antes de avançar para novas prospeções.`,
      expira_hoje: `A atividade "${activityTitle}" expira hoje. É crítico finalizar para não comprometer o pipeline.`,
      a_vencer: `Prepare-se, a atividade "${activityTitle}" vence em breve. Antecipar a ação pode melhorar a taxa de fecho.`
    };
    
    return suggestions[alertType as keyof typeof suggestions] || suggestions.a_vencer;
  };

  useEffect(() => {
    if (profile?.user_id) {
      setIsLoading(true);
      Promise.all([
        fetchKamAlerts(),
        fetchAllAlerts(),
        fetchMetrics()
      ]).finally(() => setIsLoading(false));
    }
  }, [profile?.user_id]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!profile?.user_id) return;

    const alertsChannel = supabase
      .channel('activity_alerts_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'b2b_activity_alerts'
        },
        () => {
          fetchKamAlerts();
          fetchAllAlerts();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'b2b_activities'
        },
        () => {
          fetchMetrics();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(alertsChannel);
    };
  }, [profile?.user_id]);

  return {
    alerts,
    allAlerts,
    metrics,
    isLoading,
    resolveAlert,
    sendReminder,
    getAlertBadgeProps,
    getAISuggestion,
    refreshAlerts: () => Promise.all([fetchKamAlerts(), fetchAllAlerts(), fetchMetrics()])
  };
}