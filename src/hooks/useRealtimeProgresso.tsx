import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface ProgressoData {
  contratos_mes: number;
  comissao_atual: number;
  conquistas_mes: number;
  premium_valor: number;
}

/**
 * Hook para obter o progresso do utilizador em tempo real
 * Inclui: contratos do mês, comissão acumulada, conquistas e valor premium
 */
export const useRealtimeProgresso = () => {
  const { user } = useAuth();
  const [data, setData] = useState<ProgressoData>({
    contratos_mes: 0,
    comissao_atual: 0,
    conquistas_mes: 0,
    premium_valor: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setError(null);
      const { data: result, error: fetchError } = await supabase.rpc(
        'refresh_progresso',
        { p_user_id: user.id }
      );

      if (fetchError) throw fetchError;
      
      if (result && result.length > 0) {
        setData(result[0]);
      }
    } catch (err) {
      console.error('Error fetching progresso:', err);
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  // Fetch inicial
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Subscrição realtime
  useEffect(() => {
    if (!user?.id) return;

    const channels = [
      'b2b_contratos',
      'conquistas',
      'clube_premium_extras',
    ].map((table) => {
      return supabase
        .channel(`realtime:${table}:progresso:${user.id}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table },
          () => {
            console.log(`Realtime update on ${table}, refreshing progresso...`);
            fetchData();
          }
        )
        .subscribe();
    });

    return () => {
      channels.forEach((channel) => supabase.removeChannel(channel));
    };
  }, [user?.id, fetchData]);

  return { data, isLoading, error, refetch: fetchData };
};
