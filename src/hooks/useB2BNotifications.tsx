import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface B2BNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  priority: string;
  status: string;
  related_id?: string;
  related_type?: string;
  created_at: string;
  action_type?: string;
  action_taken_at?: string;
}

interface NotificationStats {
  total: number;
  unread: number;
  high_priority: number;
}

export function useB2BNotifications() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<B2BNotification[]>([]);
  const [stats, setStats] = useState<NotificationStats>({ total: 0, unread: 0, high_priority: 0 });
  const [isLoading, setIsLoading] = useState(false);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      
      const { data, error } = await supabase
        .from('b2b_notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const notifications = data || [];
      setNotifications(notifications);

      // Calculate stats
      const stats = {
        total: notifications.length,
        unread: notifications.filter(n => n.status === 'unread').length,
        high_priority: notifications.filter(n => n.priority === 'high' || n.priority === 'critical').length
      };
      setStats(stats);

    } catch (error: any) {
      console.error('Error fetching notifications:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar notificações",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, toast]);

  // Mark notification as read
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('b2b_notifications')
        .update({ 
          status: 'read',
          updated_at: new Date().toISOString()
        })
        .eq('id', notificationId)
        .eq('user_id', user?.id);

      if (error) throw error;

      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId 
            ? { ...n, status: 'read' }
            : n
        )
      );

      // Update stats
      setStats(prev => ({
        ...prev,
        unread: Math.max(0, prev.unread - 1)
      }));

      // Create viewed metric
      await supabase
        .from('b2b_alert_metrics')
        .insert({
          notification_id: notificationId,
          metric_type: 'viewed'
        });

    } catch (error: any) {
      console.error('Error marking notification as read:', error);
    }
  }, [user?.id]);

  // Mark notification as acted upon
  const markAsActed = useCallback(async (notificationId: string, actionType: string) => {
    try {
      const { error } = await supabase.rpc('mark_notification_action', {
        notification_id: notificationId,
        action_type: actionType
      });

      if (error) throw error;

      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId 
            ? { 
                ...n, 
                status: 'acted',
                action_type: actionType,
                action_taken_at: new Date().toISOString()
              }
            : n
        )
      );

      toast({
        title: "Ação Registada",
        description: "Ação registada com sucesso",
      });

    } catch (error: any) {
      console.error('Error marking notification as acted:', error);
      toast({
        title: "Erro",
        description: "Erro ao registar ação",
        variant: "destructive",
      });
    }
  }, [toast]);

  // Dismiss notification
  const dismissNotification = useCallback(async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('b2b_notifications')
        .update({ 
          status: 'dismissed',
          updated_at: new Date().toISOString()
        })
        .eq('id', notificationId)
        .eq('user_id', user?.id);

      if (error) throw error;

      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId 
            ? { ...n, status: 'dismissed' }
            : n
        )
      );

      // Create dismissed metric
      await supabase
        .from('b2b_alert_metrics')
        .insert({
          notification_id: notificationId,
          metric_type: 'dismissed'
        });

      toast({
        title: "Notificação Dispensada",
        description: "A notificação foi dispensada",
      });

    } catch (error: any) {
      console.error('Error dismissing notification:', error);
      toast({
        title: "Erro",
        description: "Erro ao dispensar notificação",
        variant: "destructive",
      });
    }
  }, [user?.id, toast]);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('b2b_notifications')
        .update({ 
          status: 'read',
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('status', 'unread');

      if (error) throw error;

      // Update local state
      setNotifications(prev => 
        prev.map(n => ({ ...n, status: 'read' }))
      );

      setStats(prev => ({
        ...prev,
        unread: 0
      }));

      toast({
        title: "Sucesso",
        description: "Todas as notificações marcadas como lidas",
      });

    } catch (error: any) {
      console.error('Error marking all as read:', error);
      toast({
        title: "Erro",
        description: "Erro ao marcar todas como lidas",
        variant: "destructive",
      });
    }
  }, [user, toast]);

  // Set up real-time subscription
  useEffect(() => {
    if (!user) return;

    fetchNotifications();

    // Subscribe to new notifications
    const channel = supabase
      .channel('b2b-notifications-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'b2b_notifications',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          const newNotification = payload.new as B2BNotification;
          setNotifications(prev => [newNotification, ...prev]);
          setStats(prev => ({
            total: prev.total + 1,
            unread: prev.unread + 1,
            high_priority: prev.high_priority + (newNotification.priority === 'high' || newNotification.priority === 'critical' ? 1 : 0)
          }));

          // Show toast for new high priority notifications
          if (newNotification.priority === 'high' || newNotification.priority === 'critical') {
            toast({
              title: newNotification.title,
              description: newNotification.message,
              variant: newNotification.priority === 'critical' ? 'destructive' : 'default',
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchNotifications, toast]);

  return {
    notifications,
    stats,
    isLoading,
    fetchNotifications,
    markAsRead,
    markAsActed,
    dismissNotification,
    markAllAsRead,
  };
}