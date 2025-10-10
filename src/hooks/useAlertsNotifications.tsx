import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useEffect } from 'react';

export interface AlertNotification {
  id: string;
  tipo: string;
  titulo: string;
  descricao: string;
  prioridade: string;
  nivel: string;
  created_at: string;
  read_at: string | null;
  assigned_user_id: string | null;
}

export const useAlertsNotifications = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current user
  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  // Fetch unread count
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['alerts-unread-count', user?.id],
    queryFn: async () => {
      if (!user?.id) return 0;
      
      const { data, error } = await supabase.rpc('alerts_unread_count', {
        p_user: user.id
      });

      if (error) throw error;
      return data || 0;
    },
    enabled: !!user?.id,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch latest 10 alerts
  const { data: notifications = [] } = useQuery({
    queryKey: ['alerts-notifications', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .or(`assigned_user_id.eq.${user.id},and(assigned_user_id.is.null,nivel.neq.direcao)`)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return (data || []) as AlertNotification[];
    },
    enabled: !!user?.id,
  });

  // Mark all as read mutation
  const markAllAsRead = useMutation({
    mutationFn: async () => {
      if (!user?.id) return;

      const { error } = await supabase
        .from('alerts')
        .update({ read_at: new Date().toISOString() })
        .or(`assigned_user_id.eq.${user.id},assigned_user_id.is.null`)
        .is('read_at', null);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts-unread-count'] });
      queryClient.invalidateQueries({ queryKey: ['alerts-notifications'] });
      toast({
        title: 'Notificações Marcadas',
        description: 'Todas as notificações foram marcadas como lidas.',
      });
    },
  });

  // Mark single as read
  const markAsRead = useMutation({
    mutationFn: async (alertId: string) => {
      const { error } = await supabase
        .from('alerts')
        .update({ read_at: new Date().toISOString() })
        .eq('id', alertId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts-unread-count'] });
      queryClient.invalidateQueries({ queryKey: ['alerts-notifications'] });
    },
  });

  // Setup Realtime subscription
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel('alerts-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'alerts',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['alerts-unread-count'] });
          queryClient.invalidateQueries({ queryKey: ['alerts-notifications'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, queryClient]);

  return {
    notifications,
    unreadCount,
    markAsRead: markAsRead.mutate,
    markAllAsRead: markAllAsRead.mutate,
    isMarkingRead: markAsRead.isPending,
    isMarkingAllRead: markAllAsRead.isPending,
  };
};
