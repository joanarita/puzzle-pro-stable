import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

export interface Alert {
  id: string;
  regra_id: string | null;
  titulo: string;
  mensagem: string | null;
  utilizador_destino: string | null;
  loja_id: string | null;
  estado: 'ativo' | 'resolvido' | 'escalado' | 'ignorado';
  nivel_visibilidade: 'comercial' | 'kam' | 'coordenacao' | 'direcao';
  prioridade: 'baixa' | 'media' | 'alta' | 'critica';
  tipo: 'alerta' | 'tarefa' | 'notificacao';
  criado_em: string;
  resolvido_em: string | null;
  resolvido_por: string | null;
}

export interface AlertSummary {
  pendentes: number;
  vencidas: number;
  a_vencer: number;
}

export function useAlerts() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const userId = profile?.user_id;

  // Fetch summary
  const { data: summary, isLoading: summaryLoading } = useQuery<AlertSummary>({
    queryKey: ['alertas-gerados-summary', userId],
    queryFn: async () => {
      if (!userId) throw new Error('No user ID');
      
      const { data, error } = await supabase
        .rpc('alertas_gerados_resumo_user', { p_user: userId });
      
      if (error) throw error;
      return data?.[0] || { pendentes: 0, vencidas: 0, a_vencer: 0 };
    },
    enabled: !!userId,
  });

  // Fetch tasks list
  const { data: tasks = [], isLoading: tasksLoading } = useQuery<Alert[]>({
    queryKey: ['alertas-gerados-tasks', userId],
    queryFn: async () => {
      if (!userId) throw new Error('No user ID');
      
      const { data, error } = await supabase
        .rpc('alertas_gerados_lista_user', { 
          p_user: userId, 
          p_tipo: 'tarefa' 
        });
      
      if (error) throw error;
      return (data || []) as Alert[];
    },
    enabled: !!userId,
  });

  // Fetch notifications list
  const { data: notifications = [], isLoading: notificationsLoading } = useQuery<Alert[]>({
    queryKey: ['alertas-gerados-notifications', userId],
    queryFn: async () => {
      if (!userId) throw new Error('No user ID');
      
      const { data, error } = await supabase
        .rpc('alertas_gerados_lista_user', { 
          p_user: userId, 
          p_tipo: 'notificacao' 
        });
      
      if (error) throw error;
      return (data || []) as Alert[];
    },
    enabled: !!userId,
  });

  // Complete task mutation
  const completeTask = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase
        .from('alertas_gerados')
        .update({ 
          estado: 'resolvido',
          resolvido_em: new Date().toISOString(),
          resolvido_por: userId
        })
        .eq('id', taskId)
        .eq('utilizador_destino', userId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertas-gerados-summary'] });
      queryClient.invalidateQueries({ queryKey: ['alertas-gerados-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['alertas-gerados-bell'] });
      toast({
        title: "Tarefa concluída",
        description: "A tarefa foi marcada como concluída."
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao concluir tarefa",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Mark notification as read
  const markAsRead = useMutation({
    mutationFn: async (alertId: string) => {
      const { error } = await supabase
        .from('alertas_gerados')
        .update({ 
          estado: 'resolvido',
          resolvido_em: new Date().toISOString(),
          resolvido_por: userId
        })
        .eq('id', alertId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertas-gerados-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['alertas-gerados-bell'] });
      toast({
        title: "Notificação lida",
        description: "A notificação foi marcada como lida."
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao marcar como lida",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Setup realtime subscription
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('alertas-gerados-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'alertas_gerados',
          filter: `utilizador_destino=eq.${userId}`
        },
        () => {
          // Refresh all queries on any change
          queryClient.invalidateQueries({ queryKey: ['alertas-gerados-summary'] });
          queryClient.invalidateQueries({ queryKey: ['alertas-gerados-tasks'] });
          queryClient.invalidateQueries({ queryKey: ['alertas-gerados-notifications'] });
          queryClient.invalidateQueries({ queryKey: ['alertas-gerados-bell'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);

  return {
    summary,
    tasks,
    notifications,
    isLoading: summaryLoading || tasksLoading || notificationsLoading,
    completeTask: completeTask.mutate,
    markAsRead: markAsRead.mutate,
    isCompleting: completeTask.isPending,
    isMarkingRead: markAsRead.isPending,
  };
}
