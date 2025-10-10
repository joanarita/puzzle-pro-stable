import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Notification {
  id: string;
  type: 'mission_completed' | 'campaign_started' | 'registro_validation' | 'substitution_alert' | 'premium_eligible' | 'alert';
  title: string;
  message: string;
  user_id: string;
  read: boolean;
  action_url?: string;
  metadata?: Record<string, any>;
  created_at: string;
}

export const useNotifications = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user notifications
  const { data: notifications, isLoading } = useQuery({
    queryKey: ['user-notifications'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('b2b_notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as any[];
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Mark as read
  const markAsRead = useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from('b2b_notifications')
        .update({ status: 'read' })
        .eq('id', notificationId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-notifications'] });
    },
  });

  // Mark all as read
  const markAllAsRead = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('b2b_notifications')
        .update({ status: 'read' })
        .eq('user_id', user.id)
        .eq('status', 'unread');

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-notifications'] });
      toast({
        title: 'Notificações Marcadas',
        description: 'Todas as notificações foram marcadas como lidas.',
      });
    },
  });

  // Create notification (system use)
  const createNotification = useMutation({
    mutationFn: async (notification: {
      type: string;
      title: string;
      message: string;
      user_id: string;
      related_id?: string;
      related_type?: string;
      priority?: string;
      metadata?: Record<string, any>;
      channels?: string[];
    }) => {
      const { data, error } = await supabase
        .from('b2b_notifications')
        .insert({
          ...notification,
          channels: notification.channels || ['in_app'],
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-notifications'] });
    },
  });

  const unreadCount = notifications?.filter(n => n.status === 'unread').length || 0;

  return {
    notifications,
    isLoading,
    unreadCount,
    markAsRead: markAsRead.mutate,
    markAllAsRead: markAllAsRead.mutate,
    createNotification: createNotification.mutate,
    isMarkingRead: markAsRead.isPending,
    isCreating: createNotification.isPending,
  };
};