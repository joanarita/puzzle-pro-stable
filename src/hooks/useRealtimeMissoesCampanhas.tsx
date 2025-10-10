import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface MissaoCampanha {
  tipo: string;
  id: string;
  titulo: string;
  descricao: string;
  meta_valor: number;
  progresso: number;
  concluida: boolean;
  data_inicio: string | null;
  data_fim: string | null;
}

/**
 * Hook para obter missões e campanhas em tempo real
 * Atualiza automaticamente quando há alterações nas tabelas relacionadas
 */
export const useRealtimeMissoesCampanhas = () => {
  const { user } = useAuth();
  const [data, setData] = useState<MissaoCampanha[]>([]);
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
        'refresh_missoes_campanhas',
        { p_user_id: user.id }
      );

      if (fetchError) throw fetchError;
      setData(result || []);
    } catch (err) {
      console.error('Error fetching missões/campanhas:', err);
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
      'missoes_estrategicas',
      'campanhas',
      'missoes_progresso',
      'campanhas_progresso',
    ].map((table) => {
      return supabase
        .channel(`realtime:${table}:${user.id}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table },
          () => {
            console.log(`Realtime update on ${table}, refreshing data...`);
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
