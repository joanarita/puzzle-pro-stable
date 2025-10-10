import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface ActivityNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  user_id: string;
  related_id: string;
  related_type: string;
  priority: 'low' | 'normal' | 'high';
  status: 'unread' | 'read' | 'acted' | 'dismissed';
  channels: string[];
  metadata: any;
  created_at: string;
  updated_at: string;
  telegram_sent_at?: string;
  telegram_status?: string;
}

interface ActivityStats {
  total_notifications: number;
  unread_notifications: number;
  due_soon_activities: number;
  overdue_activities: number;
  paused_activities: number;
}

interface KAMActivityStats {
  kam_id: string;
  kam_name: string;
  total_activities: number;
  pending_activities: number;
  overdue_activities: number;
  due_soon_activities: number;
  completion_rate: number;
}

export const useActivityNotifications = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get user's activity notifications
  const { 
    data: notifications, 
    isLoading: notificationsLoading,
    refetch: refetchNotifications 
  } = useQuery({
    queryKey: ['activity-notifications', profile?.user_id],
    queryFn: async () => {
      if (!profile?.user_id) return [];

      const { data, error } = await supabase
        .from('b2b_notifications')
        .select('*')
        .eq('user_id', profile.user_id)
        .in('type', [
          'activity_assigned',
          'activity_due_soon',
          'activity_overdue',
          'activity_paused',
          'activity_resumed',
          'activity_transferred'
        ])
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as ActivityNotification[];
    },
    enabled: !!profile?.user_id,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Get activity statistics (for KAMs)
  const { 
    data: activityStats, 
    isLoading: statsLoading 
  } = useQuery({
    queryKey: ['activity-stats', profile?.user_id],
    queryFn: async () => {
      if (!profile?.user_id || profile.role !== 'kam') return null;

      // Get user's activity counts
      const { data: activities, error } = await supabase
        .from('b2b_activities')
        .select('id, status, due_date, is_paused')
        .or(`assigned_to.eq.${profile.user_id},temporary_assigned_to.eq.${profile.user_id}`);

      if (error) throw error;

      const now = new Date();
      const in48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);

      const stats = {
        total_activities: activities.length,
        pending_activities: activities.filter(a => a.status === 'pendente').length,
        overdue_activities: activities.filter(a => 
          a.status === 'pendente' && new Date(a.due_date) < now
        ).length,
        due_soon_activities: activities.filter(a => 
          a.status === 'pendente' && 
          new Date(a.due_date) > now && 
          new Date(a.due_date) <= in48Hours
        ).length,
        paused_activities: activities.filter(a => a.is_paused).length
      };

      return stats;
    },
    enabled: !!profile?.user_id && profile.role === 'kam',
    refetchInterval: 60000, // Refetch every minute
  });

  // Get all KAM activity statistics (for coordination)
  const { 
    data: kamStats, 
    isLoading: kamStatsLoading 
  } = useQuery({
    queryKey: ['kam-activity-stats'],
    queryFn: async () => {
      if (!profile?.user_id || !['coordenacao', 'direcao'].includes(profile.role || '')) {
        return [];
      }

      const { data, error } = await supabase.rpc('get_activity_stats_by_kam');
      if (error) throw error;
      return data as KAMActivityStats[];
    },
    enabled: !!profile?.user_id && ['coordenacao', 'direcao'].includes(profile.role || ''),
    refetchInterval: 60000,
  });

  // Mark notification as read
  const markAsRead = useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from('b2b_notifications')
        .update({ status: 'read', updated_at: new Date().toISOString() })
        .eq('id', notificationId)
        .eq('user_id', profile?.user_id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activity-notifications'] });
    },
    onError: (error) => {
      console.error('Error marking notification as read:', error);
      toast({
        title: "Erro",
        description: "Erro ao marcar notificação como lida",
        variant: "destructive",
      });
    },
  });

  // Mark notification as acted upon
  const markAsActed = useMutation({
    mutationFn: async ({ notificationId, actionType }: { notificationId: string; actionType: string }) => {
      const { error } = await supabase.rpc('mark_notification_action', {
        notification_id: notificationId,
        action_type: actionType
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activity-notifications'] });
      toast({
        title: "Sucesso",
        description: "Ação registrada com sucesso",
      });
    },
    onError: (error) => {
      console.error('Error marking notification action:', error);
      toast({
        title: "Erro",
        description: "Erro ao registrar ação",
        variant: "destructive",
      });
    },
  });

  // Dismiss notification
  const dismissNotification = useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from('b2b_notifications')
        .update({ status: 'dismissed', updated_at: new Date().toISOString() })
        .eq('id', notificationId)
        .eq('user_id', profile?.user_id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activity-notifications'] });
    },
    onError: (error) => {
      console.error('Error dismissing notification:', error);
      toast({
        title: "Erro",
        description: "Erro ao dispensar notificação",
        variant: "destructive",
      });
    },
  });

  // Process pending notifications (for coordination/admin use)
  const processNotifications = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('process-activity-notifications');
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['activity-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['kam-activity-stats'] });
      toast({
        title: "Sucesso",
        description: `Processadas ${data.notifications_created || 0} notificações`,
      });
    },
    onError: (error) => {
      console.error('Error processing notifications:', error);
      toast({
        title: "Erro",
        description: "Erro ao processar notificações",
        variant: "destructive",
      });
    },
  });

  // Get unread count
  const unreadCount = notifications?.filter(n => n.status === 'unread').length || 0;

  // Get high priority unread count
  const highPriorityCount = notifications?.filter(n => 
    n.status === 'unread' && n.priority === 'high'
  ).length || 0;

  // Get activity notifications by type
  const getNotificationsByType = (type: string) => {
    return notifications?.filter(n => n.type === type) || [];
  };

  // Get critical notifications (overdue activities)
  const criticalNotifications = notifications?.filter(n => 
    n.type === 'activity_overdue' && n.status === 'unread'
  ) || [];

  return {
    // Data
    notifications: notifications || [],
    activityStats,
    kamStats: kamStats || [],
    
    // Counts
    unreadCount,
    highPriorityCount,
    criticalCount: criticalNotifications.length,
    
    // Loading states
    notificationsLoading,
    statsLoading,
    kamStatsLoading,
    
    // Mutations
    markAsRead,
    markAsActed,
    dismissNotification,
    processNotifications,
    
    // Utils
    getNotificationsByType,
    criticalNotifications,
    
    // Refetch
    refetchNotifications,
  };
};