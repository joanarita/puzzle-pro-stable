import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

export interface GlobalAlertsSummary {
  ativos: number;
  alta: number;
  escalados: number;
  resolvidos: number;
}

export interface GlobalAlert {
  id: string;
  tipo: string;
  titulo: string;
  mensagem: string | null;
  prioridade: string;
  estado: string;
  nivel_visibilidade: string;
  criado_em: string;
  utilizador_destino: string | null;
  loja_id: string | null;
  resolvido_em: string | null;
  resolvido_por: string | null;
}

export interface AlertRule {
  id: string;
  nome: string;
  descricao: string | null;
  metrica: string;
  condicao: string;
  valor: number;
  periodo: string;
  filtro_nivel: string;
  filtro_publico: string;
  filtro_loja: string | null;
  prioridade: 'baixa' | 'media' | 'alta' | 'critica';
  ativo: boolean;
  created_at: string;
}

export function useDirectionAlerts() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch global summary
  const { data: summary, isLoading: summaryLoading } = useQuery<GlobalAlertsSummary>({
    queryKey: ['direction-alerts-summary'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('alerts_globais');
      
      if (error) throw error;
      return data?.[0] || { ativos: 0, alta: 0, escalados: 0, resolvidos: 0 };
    },
    enabled: !!profile,
  });

  // Fetch global active alerts
  const { data: alerts = [], isLoading: alertsLoading } = useQuery<GlobalAlert[]>({
    queryKey: ['direction-alerts-global'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('alertas_gerados')
        .select('*')
        .eq('estado', 'ativo')
        .in('nivel_visibilidade', ['coordenacao', 'direcao'])
        .order('prioridade', { ascending: false })
        .order('criado_em', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!profile,
  });

  // Fetch alert rules
  const { data: rules = [], isLoading: rulesLoading } = useQuery<AlertRule[]>({
    queryKey: ['alert-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('alert_rules')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!profile,
  });

  // Resolve alert
  const resolveAlert = useMutation({
    mutationFn: async (alertId: string) => {
      const { error } = await supabase
        .from('alertas_gerados')
        .update({ 
          estado: 'resolvido',
          resolvido_em: new Date().toISOString(),
          resolvido_por: profile?.user_id
        })
        .eq('id', alertId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['direction-alerts-summary'] });
      queryClient.invalidateQueries({ queryKey: ['direction-alerts-global'] });
      toast({
        title: "Alerta resolvido",
        description: "O alerta foi marcado como resolvido."
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao resolver alerta",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Escalate alert
  const escalateAlert = useMutation({
    mutationFn: async (alert: GlobalAlert) => {
      // Update priority
      const { error: updateError } = await supabase
        .from('alertas_gerados')
        .update({ prioridade: 'alta' })
        .eq('id', alert.id);
      
      if (updateError) throw updateError;

      // Create notification for coordinators
      const { data: coordinators, error: coordError } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('role', 'coordenacao')
        .eq('estado', 'ativo');
      
      if (coordError) throw coordError;

      const notifications = coordinators?.map(coord => ({
        tipo: 'notificacao',
        titulo: `Alerta Escalado: ${alert.titulo}`,
        mensagem: alert.mensagem || 'Alerta escalado pela direção',
        nivel_visibilidade: 'coordenacao',
        prioridade: 'alta',
        utilizador_destino: coord.user_id,
        estado: 'ativo'
      })) || [];

      if (notifications.length > 0) {
        const { error: notifError } = await supabase
          .from('alertas_gerados')
          .insert(notifications);
        
        if (notifError) throw notifError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['direction-alerts-global'] });
      toast({
        title: "Alerta escalado",
        description: "O alerta foi escalado e os coordenadores foram notificados."
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao escalar alerta",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Create or update rule
  const saveRule = useMutation({
    mutationFn: async (rule: Partial<AlertRule>) => {
      if (rule.id) {
        const { error } = await supabase
          .from('alert_rules')
          .update({
            nome: rule.nome,
            descricao: rule.descricao,
            metrica: rule.metrica,
            condicao: rule.condicao,
            valor: rule.valor,
            periodo: rule.periodo,
            filtro_nivel: rule.filtro_nivel as any,
            filtro_publico: rule.filtro_publico,
            filtro_loja: rule.filtro_loja,
            prioridade: rule.prioridade,
            ativo: rule.ativo,
          })
          .eq('id', rule.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('alert_rules')
          .insert({
            nome: rule.nome!,
            descricao: rule.descricao,
            metrica: rule.metrica!,
            condicao: rule.condicao!,
            valor: rule.valor!,
            periodo: rule.periodo!,
            filtro_nivel: rule.filtro_nivel as any,
            filtro_publico: rule.filtro_publico,
            filtro_loja: rule.filtro_loja,
            prioridade: rule.prioridade!,
            ativo: rule.ativo!,
          });
        
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-rules'] });
      toast({
        title: "Regra guardada",
        description: "A regra de alerta foi guardada com sucesso."
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao guardar regra",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Delete rule
  const deleteRule = useMutation({
    mutationFn: async (ruleId: string) => {
      const { error } = await supabase
        .from('alert_rules')
        .delete()
        .eq('id', ruleId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-rules'] });
      toast({
        title: "Regra eliminada",
        description: "A regra de alerta foi eliminada."
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao eliminar regra",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Run alert rules
  const runRules = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('run_alert_rules');
      
      if (error) throw error;
      return data as { success: boolean; total_alerts_created: number; rules_processed: number; details: any };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['direction-alerts-summary'] });
      queryClient.invalidateQueries({ queryKey: ['direction-alerts-global'] });
      toast({
        title: "Regras executadas",
        description: `${data.total_alerts_created} alertas criados`
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao executar regras",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Setup realtime subscriptions
  useEffect(() => {
    if (!profile) return;

    const alertsChannel = supabase
      .channel('direction-alerts-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'alertas_gerados',
          filter: `nivel_visibilidade=in.(coordenacao,direcao)`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['direction-alerts-summary'] });
          queryClient.invalidateQueries({ queryKey: ['direction-alerts-global'] });
        }
      )
      .subscribe();

    const rulesChannel = supabase
      .channel('alert-rules-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'alert_rules'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['alert-rules'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(alertsChannel);
      supabase.removeChannel(rulesChannel);
    };
  }, [profile, queryClient]);

  return {
    summary,
    alerts,
    rules,
    isLoading: summaryLoading || alertsLoading || rulesLoading,
    resolveAlert: resolveAlert.mutate,
    escalateAlert: escalateAlert.mutate,
    saveRule: saveRule.mutate,
    deleteRule: deleteRule.mutate,
    runRules: runRules.mutate,
    isResolving: resolveAlert.isPending,
    isEscalating: escalateAlert.isPending,
    isSavingRule: saveRule.isPending,
    isDeletingRule: deleteRule.isPending,
    isRunningRules: runRules.isPending,
  };
}
