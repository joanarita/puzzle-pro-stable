import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

/**
 * Hook to subscribe to realtime mission updates
 * Automatically invalidates queries when missions are assigned or updated
 */
export const useRealtimeMissions = () => {
  const queryClient = useQueryClient();
  const { profile } = useAuth();

  useEffect(() => {
    if (!profile?.user_id) return;

    console.log('🔄 Setting up realtime subscription for missions...');

    // Subscribe to missoes_visiveis for new mission assignments
    const missoesChannel = supabase
      .channel('missoes-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'missoes_visiveis',
          filter: `user_id=eq.${profile.user_id}`,
        },
        (payload) => {
          console.log('✅ New mission assigned:', payload);
          // Invalidate missions queries to refetch
          queryClient.invalidateQueries({ queryKey: ['missoes-ativas'] });
          queryClient.invalidateQueries({ queryKey: ['active-missions'] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'missoes_estrategicas',
        },
        (payload) => {
          console.log('🔄 Mission updated:', payload);
          // Invalidate missions queries to refetch
          queryClient.invalidateQueries({ queryKey: ['missoes-ativas'] });
          queryClient.invalidateQueries({ queryKey: ['active-missions'] });
          queryClient.invalidateQueries({ queryKey: ['strategic-missions'] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'progresso_missoes',
          filter: `user_id=eq.${profile.user_id}`,
        },
        (payload) => {
          console.log('📊 Mission progress updated:', payload);
          // Invalidate queries to show updated progress
          queryClient.invalidateQueries({ queryKey: ['missoes-ativas'] });
          queryClient.invalidateQueries({ queryKey: ['active-missions'] });
        }
      )
      .subscribe((status) => {
        console.log('📡 Realtime subscription status:', status);
      });

    return () => {
      console.log('🔌 Unsubscribing from realtime missions...');
      supabase.removeChannel(missoesChannel);
    };
  }, [profile?.user_id, queryClient]);

  return null;
};
