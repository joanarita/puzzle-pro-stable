import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface AlertRule {
  id: string;
  store_id?: string;
  rule_key: string;
  enabled: boolean;
  params: any;
  severity: 'critical' | 'warning' | 'info';
  escalate_after_hours?: number;
  escalate_to?: 'coord' | 'direction';
}

export interface AlertChannel {
  id: string;
  store_id?: string;
  channel: 'in_app' | 'telegram' | 'email' | 'sms';
  enabled: boolean;
  params: any;
}

export interface ServiceCalendar {
  id: string;
  store_id?: string;
  timezone: string;
  business_hours: any;
  quiet_hours: any;
  holidays: any[];
}

export interface AlertTemplate {
  id: string;
  rule_key: string;
  channel: string;
  template_subject?: string;
  template_body: string;
}

export function useAlertConfiguration() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch alert rules
  const { data: rules, isLoading: rulesLoading } = useQuery({
    queryKey: ['alert-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('b2b_alert_rules')
        .select('*')
        .order('rule_key');
      
      if (error) throw error;
      return data as AlertRule[];
    }
  });

  // Fetch alert channels
  const { data: channels, isLoading: channelsLoading } = useQuery({
    queryKey: ['alert-channels'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('b2b_alert_channels')
        .select('*')
        .order('channel');
      
      if (error) throw error;
      return data as AlertChannel[];
    }
  });

  // Fetch service calendar
  const { data: calendar, isLoading: calendarLoading } = useQuery({
    queryKey: ['service-calendar'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('b2b_service_calendar')
        .select('*')
        .limit(1)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      return data as ServiceCalendar | null;
    }
  });

  // Fetch alert templates
  const { data: templates, isLoading: templatesLoading } = useQuery({
    queryKey: ['alert-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('b2b_alert_templates')
        .select('*')
        .order('rule_key');
      
      if (error) throw error;
      return data as AlertTemplate[];
    }
  });

  // Upsert alert rule
  const upsertRule = useMutation({
    mutationFn: async (rule: Partial<AlertRule>) => {
      const { data, error } = await supabase
        .from('b2b_alert_rules')
        .upsert([rule] as any)
        .select()
        .single();
      
      if (error) throw error;
      return data;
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

  // Upsert alert channel
  const upsertChannel = useMutation({
    mutationFn: async (channel: Partial<AlertChannel>) => {
      const { data, error } = await supabase
        .from('b2b_alert_channels')
        .upsert([channel] as any)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-channels'] });
      toast({
        title: "Canal guardado",
        description: "O canal de notificação foi guardado com sucesso."
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao guardar canal",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Upsert service calendar
  const upsertCalendar = useMutation({
    mutationFn: async (cal: Partial<ServiceCalendar>) => {
      const { data, error } = await supabase
        .from('b2b_service_calendar')
        .upsert([cal] as any)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-calendar'] });
      toast({
        title: "Calendário guardado",
        description: "O calendário de serviço foi guardado com sucesso."
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao guardar calendário",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Upsert template
  const upsertTemplate = useMutation({
    mutationFn: async (template: Partial<AlertTemplate>) => {
      const { data, error } = await supabase
        .from('b2b_alert_templates')
        .upsert([template] as any)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-templates'] });
      toast({
        title: "Template guardado",
        description: "O template de mensagem foi guardado com sucesso."
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao guardar template",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  return {
    rules,
    channels,
    calendar,
    templates,
    isLoading: rulesLoading || channelsLoading || calendarLoading || templatesLoading,
    upsertRule,
    upsertChannel,
    upsertCalendar,
    upsertTemplate
  };
}
