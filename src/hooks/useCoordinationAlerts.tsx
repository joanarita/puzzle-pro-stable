import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

export interface AlertAggregate {
  titulo: string;
  prioridade: 'baixa' | 'media' | 'alta' | 'critica';
  total: number;
  exemplo: string;
}

export interface AlertSummary {
  alertas_equipa: number;
  tarefas_vencidas: number;
  colaboradores_alerta: number;
}

export interface AlertDetail {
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

export function useCoordinationAlerts(lojaId?: string) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const userId = profile?.user_id;

  // Fetch summary
  const { data: summary, isLoading: summaryLoading } = useQuery<AlertSummary>({
    queryKey: ['coordination-alerts-summary', lojaId],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc('alertas_gerados_resumo_coordenacao', { p_loja: lojaId || null });
      
      if (error) throw error;
      const result = data?.[0] || { alertas_equipa: 0, tarefas_vencidas: 0, colaboradores_alerta: 0 };
      return result as AlertSummary;
    },
    enabled: !!profile,
  });

  // Fetch aggregated alerts
  const { data: aggregates = [], isLoading: aggregatesLoading } = useQuery<AlertAggregate[]>({
    queryKey: ['coordination-alerts-aggregates', lojaId],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc('alertas_gerados_lista_agregada_loja', { p_loja: lojaId || null });
      
      if (error) throw error;
      return (data || []) as AlertAggregate[];
    },
    enabled: !!profile,
  });

  // Fetch detailed alerts by title
  const fetchDetailsByTitle = async (titulo: string) => {
    const { data, error } = await supabase
      .rpc('alertas_gerados_detalhes_por_titulo', { 
        p_titulo: titulo, 
        p_loja: lojaId || null 
      });
    
    if (error) throw error;
    return (data || []) as AlertDetail[];
  };

  // Mark alerts as resolved by title
  const resolveByTitle = useMutation({
    mutationFn: async (titulo: string) => {
      if (!userId) throw new Error('No user ID');
      
      const { data, error } = await supabase
        .rpc('alertas_gerados_resolver_por_titulo', { 
          p_titulo: titulo, 
          p_loja: lojaId || null,
          p_resolvido_por: userId
        });
      
      if (error) throw error;
      return data;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ['coordination-alerts-summary'] });
      queryClient.invalidateQueries({ queryKey: ['coordination-alerts-aggregates'] });
      toast({
        title: "Alertas marcados como vistos",
        description: `${count} alerta(s) marcado(s) como visto(s).`
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao marcar alertas",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Create notification for team member
  const notifyCollaborator = useMutation({
    mutationFn: async ({ userId, titulo, mensagem }: { userId: string, titulo: string, mensagem: string }) => {
      const { error } = await supabase
        .from('alertas_gerados')
        .insert({
          titulo,
          mensagem,
          utilizador_destino: userId,
          loja_id: lojaId,
          tipo: 'notificacao',
          prioridade: 'media',
          nivel_visibilidade: 'comercial',
          estado: 'ativo'
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Notificação enviada",
        description: "O colaborador foi notificado com sucesso."
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao notificar",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Setup realtime subscription
  useEffect(() => {
    if (!profile) return;

    const channel = supabase
      .channel('alertas-gerados-coordination')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'alertas_gerados',
          filter: lojaId ? `loja_id=eq.${lojaId}` : undefined
        },
        () => {
          // Refresh queries on any change
          queryClient.invalidateQueries({ queryKey: ['coordination-alerts-summary'] });
          queryClient.invalidateQueries({ queryKey: ['coordination-alerts-aggregates'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile, lojaId, queryClient]);

  return {
    summary,
    aggregates,
    isLoading: summaryLoading || aggregatesLoading,
    fetchDetailsByTitle,
    resolveByTitle: resolveByTitle.mutate,
    notifyCollaborator: notifyCollaborator.mutate,
    isResolving: resolveByTitle.isPending,
    isNotifying: notifyCollaborator.isPending,
  };
}
