import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';

export interface KAMAlertPreferences {
  id?: string;
  user_id: string;
  channel_prefs: {
    in_app: boolean;
    telegram: boolean;
    telegram_chat_id?: string;
    email: boolean;
    sms: boolean;
  };
  dnd: {
    enabled: boolean;
    start_time: string; // HH:mm format
    end_time: string; // HH:mm format
  };
  snooze_until: string | null;
  enabled: boolean;
  digest_prefs: {
    daily_enabled: boolean;
    daily_time: string; // HH:mm format
    weekly_enabled: boolean;
    weekly_day: number; // 0-6 (Sunday-Saturday)
    weekly_time: string; // HH:mm format
  };
}

const defaultPreferences: Omit<KAMAlertPreferences, 'user_id'> = {
  channel_prefs: {
    in_app: true,
    telegram: false,
    email: true,
    sms: false,
  },
  dnd: {
    enabled: false,
    start_time: '22:00',
    end_time: '08:00',
  },
  snooze_until: null,
  enabled: true,
  digest_prefs: {
    daily_enabled: false,
    daily_time: '09:00',
    weekly_enabled: false,
    weekly_day: 1, // Monday
    weekly_time: '09:00',
  },
};

export const useKAMAlertPreferences = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Fetch KAM preferences
  const { data: preferences, isLoading, error } = useQuery({
    queryKey: ['kam-alert-preferences', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('b2b_alert_overrides')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      // Return existing data or default preferences
      if (data) {
        return {
          ...data,
          channel_prefs: data.channel_prefs as any,
          dnd: data.dnd as any,
          digest_prefs: data.digest_prefs as any || defaultPreferences.digest_prefs,
        } as KAMAlertPreferences;
      }

      // Return default preferences if none exist
      return {
        ...defaultPreferences,
        user_id: user.id,
      } as KAMAlertPreferences;
    },
    enabled: !!user?.id,
  });

  // Update preferences
  const updatePreferences = useMutation({
    mutationFn: async (updates: Partial<KAMAlertPreferences>) => {
      if (!user?.id) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('b2b_alert_overrides')
        .upsert({
          user_id: user.id,
          channel_prefs: updates.channel_prefs || preferences?.channel_prefs,
          dnd: updates.dnd || preferences?.dnd,
          digest_prefs: updates.digest_prefs || preferences?.digest_prefs,
          snooze_until: updates.snooze_until !== undefined ? updates.snooze_until : preferences?.snooze_until,
          enabled: updates.enabled !== undefined ? updates.enabled : preferences?.enabled,
        })
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kam-alert-preferences'] });
      toast({
        title: 'Preferências atualizadas',
        description: 'As suas preferências de alertas foram guardadas.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao atualizar',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Quick snooze functions
  const snoozeFor1Hour = () => {
    const snoozeUntil = new Date();
    snoozeUntil.setHours(snoozeUntil.getHours() + 1);
    updatePreferences.mutate({ snooze_until: snoozeUntil.toISOString() });
  };

  const snoozeUntilTomorrow = () => {
    const snoozeUntil = new Date();
    snoozeUntil.setDate(snoozeUntil.getDate() + 1);
    snoozeUntil.setHours(9, 0, 0, 0); // 9 AM tomorrow
    updatePreferences.mutate({ snooze_until: snoozeUntil.toISOString() });
  };

  const clearSnooze = () => {
    updatePreferences.mutate({ snooze_until: null });
  };

  return {
    preferences,
    isLoading,
    error,
    updatePreferences: updatePreferences.mutate,
    isUpdating: updatePreferences.isPending,
    snoozeFor1Hour,
    snoozeUntilTomorrow,
    clearSnooze,
  };
};
