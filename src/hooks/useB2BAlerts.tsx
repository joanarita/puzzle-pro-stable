import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

export interface B2BAlert {
  id: string;
  id_kam: string;
  id_negocio?: string;
  negocio_tipo?: 'parceiro' | 'contrato' | 'geral';
  tipo: 'pipeline' | 'pos_venda' | 'estrategico' | 'coordenacao';
  mensagem_texto: string;
  sugestao_acao: string;
  severidade: 'baixa' | 'media' | 'alta' | 'critica';
  status: 'pendente' | 'resolvido' | 'ignorado';
  metadata: any;
  data_criacao: string;
  data_resolucao?: string;
  resolvido_por?: string;
  created_at: string;
  updated_at: string;
}

export function useB2BAlerts(kam_id?: string) {
  const [alerts, setAlerts] = useState<B2BAlert[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const { profile } = useAuth();

  const fetchAlerts = useCallback(async () => {
    if (!profile?.user_id) return;
    
    setIsLoading(true);
    try {
      let query = supabase
        .from('b2b_alertas')
        .select('*')
        .order('data_criacao', { ascending: false });

      // Filter by KAM if specified, otherwise get user's alerts
      if (kam_id) {
        query = query.eq('id_kam', kam_id);
      } else if (profile.role === 'kam') {
        query = query.eq('id_kam', profile.user_id);
      }
      // Coordination/Direction see all alerts (no additional filter needed)

      const { data, error } = await query;

      if (error) throw error;
      setAlerts((data as B2BAlert[]) || []);
    } catch (error) {
      console.error('Error fetching alerts:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar alertas",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [profile?.user_id, profile?.role, kam_id, toast]);

  const resolveAlert = useCallback(async (alertId: string, status: 'resolvido' | 'ignorado', notes?: string) => {
    try {
      const { data, error } = await supabase.rpc('resolve_b2b_alert', {
        p_alert_id: alertId,
        p_status: status,
        p_resolucao_notas: notes
      });

      if (error) throw error;

      if (data) {
        await fetchAlerts(); // Refresh alerts
        toast({
          title: "Alerta Atualizado",
          description: `Alerta marcado como ${status}`,
        });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error resolving alert:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar alerta",
        variant: "destructive",
      });
      return false;
    }
  }, [fetchAlerts, toast]);

  const processAlerts = useCallback(async () => {
    if (profile?.role !== 'coordenacao' && profile?.role !== 'direcao') {
      toast({
        title: "Acesso Negado",
        description: "Apenas coordenação pode processar alertas",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const { data, error } = await supabase.rpc('process_b2b_alerts');

      if (error) throw error;

      await fetchAlerts(); // Refresh alerts
      
      toast({
        title: "Alertas Processados",
        description: `${data || 0} novos alertas criados`,
      });
    } catch (error) {
      console.error('Error processing alerts:', error);
      toast({
        title: "Erro",
        description: "Erro ao processar alertas",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [profile?.role, fetchAlerts, toast]);

  // Auto-fetch on mount and when dependencies change
  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  // Real-time subscription to alerts
  useEffect(() => {
    if (!profile?.user_id) return;

    const channel = supabase
      .channel('b2b-alerts')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'b2b_alertas',
          filter: profile.role === 'kam' ? `id_kam=eq.${profile.user_id}` : undefined
        },
        () => {
          fetchAlerts(); // Refresh when new alert is created
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'b2b_alertas',
          filter: profile.role === 'kam' ? `id_kam=eq.${profile.user_id}` : undefined
        },
        () => {
          fetchAlerts(); // Refresh when alert is updated
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.user_id, profile?.role, fetchAlerts]);

  // Filter helpers
  const getAlertsByType = (type: B2BAlert['tipo']) => {
    return (alerts ?? []).filter(alert => alert.tipo === type);
  };

  const getAlertsBySeverity = (severity: B2BAlert['severidade']) => {
    return (alerts ?? []).filter(alert => alert.severidade === severity && alert.status === 'pendente');
  };

  const getActiveAlerts = () => {
    return (alerts ?? []).filter(alert => alert.status === 'pendente');
  };

  const getResolvedAlerts = () => {
    return (alerts ?? []).filter(alert => alert.status !== 'pendente');
  };

  const getCriticalAlerts = () => {
    return (alerts ?? []).filter(alert => 
      (alert.severidade === 'critica' || alert.severidade === 'alta') && 
      alert.status === 'pendente'
    );
  };

  return {
    alerts,
    isLoading,
    isProcessing,
    fetchAlerts,
    resolveAlert,
    processAlerts,
    getAlertsByType,
    getAlertsBySeverity,
    getActiveAlerts,
    getResolvedAlerts,
    getCriticalAlerts
  };
}