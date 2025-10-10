import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';

interface RealtimeGlobalOptions {
  userId?: string;
  onUpdate?: () => void;
  tables?: string[];
}

/**
 * Hook global para subscrever eventos realtime em múltiplas tabelas
 * Atualiza automaticamente quando há alterações em qualquer tabela subscrita
 */
export const useRealtimeGlobal = ({
  userId,
  onUpdate,
  tables = [
    'b2b_contratos',
    'registos_diarios',
    'missoes_estrategicas',
    'campanhas',
    'missoes_progresso',
    'campanhas_progresso',
    'conquistas',
    'clube_premium_extras',
  ],
}: RealtimeGlobalOptions) => {
  useEffect(() => {
    if (!userId || !onUpdate) return;

    const channels: RealtimeChannel[] = [];

    // Criar canal para cada tabela
    tables.forEach((table) => {
      const channel = supabase
        .channel(`realtime:${table}:${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: table,
          },
          (payload) => {
            console.log(`Realtime update on ${table}:`, payload);
            onUpdate();
          }
        )
        .subscribe();

      channels.push(channel);
    });

    // Cleanup: remover todos os canais ao desmontar
    return () => {
      channels.forEach((channel) => {
        supabase.removeChannel(channel);
      });
    };
  }, [userId, onUpdate, tables]);
};
