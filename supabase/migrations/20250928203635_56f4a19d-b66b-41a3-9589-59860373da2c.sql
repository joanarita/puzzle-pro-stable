-- Create notifications table
CREATE TABLE public.b2b_notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL, -- 'alert_prospeccao', 'alert_proposta', 'lembrete_pos_venda', 'lembrete_reabordagem'
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  user_id UUID NOT NULL, -- KAM que recebe a notificação
  related_id UUID, -- ID do parceiro ou contrato relacionado
  related_type TEXT, -- 'partner' ou 'contract'
  priority TEXT NOT NULL DEFAULT 'normal', -- 'low', 'normal', 'high', 'critical'
  status TEXT NOT NULL DEFAULT 'unread', -- 'unread', 'read', 'dismissed', 'acted'
  channels JSONB NOT NULL DEFAULT '["in_app"]', -- ['in_app', 'email', 'sms']
  metadata JSONB DEFAULT '{}',
  email_sent_at TIMESTAMP WITH TIME ZONE,
  email_status TEXT DEFAULT 'pending', -- 'pending', 'sent', 'failed'
  action_taken_at TIMESTAMP WITH TIME ZONE,
  action_type TEXT, -- 'contacted', 'updated', 'converted', 'dismissed'
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Create alert configurations table
CREATE TABLE public.b2b_alert_configs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL UNIQUE, -- 'prospeccao_stalled', 'proposta_stalled', 'pos_venda', 'reabordagem'
  name TEXT NOT NULL,
  description TEXT,
  enabled BOOLEAN NOT NULL DEFAULT true,
  days_threshold INTEGER NOT NULL,
  priority TEXT NOT NULL DEFAULT 'normal',
  channels JSONB NOT NULL DEFAULT '["in_app", "email"]',
  target_roles JSONB NOT NULL DEFAULT '["kam"]', -- ['kam', 'coordenacao', 'direcao']
  frequency_hours INTEGER DEFAULT 24, -- How often to check (in hours)
  conditions JSONB DEFAULT '{}', -- Additional conditions
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID -- Allow NULL for system-created configs
);

-- Create alert metrics table
CREATE TABLE public.b2b_alert_metrics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  notification_id UUID NOT NULL REFERENCES b2b_notifications(id) ON DELETE CASCADE,
  metric_type TEXT NOT NULL, -- 'generated', 'viewed', 'acted', 'converted', 'dismissed'
  value NUMERIC DEFAULT 1,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.b2b_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_alert_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_alert_metrics ENABLE ROW LEVEL SECURITY;

-- RLS Policies for notifications
CREATE POLICY "Users can view own notifications" ON public.b2b_notifications
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications" ON public.b2b_notifications
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Coordination can view all notifications" ON public.b2b_notifications
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coordenacao'
  ));

CREATE POLICY "System can create notifications" ON public.b2b_notifications
  FOR INSERT WITH CHECK (true);

-- RLS Policies for alert configs
CREATE POLICY "Coordination can manage alert configs" ON public.b2b_alert_configs
  FOR ALL USING (EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ));

CREATE POLICY "All authenticated users can read alert configs" ON public.b2b_alert_configs
  FOR SELECT USING (auth.role() = 'authenticated');

-- RLS Policies for alert metrics
CREATE POLICY "Coordination can view all metrics" ON public.b2b_alert_metrics
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ));

CREATE POLICY "System can create metrics" ON public.b2b_alert_metrics
  FOR INSERT WITH CHECK (true);

-- Insert default alert configurations (created_by will be NULL for system configs)
INSERT INTO public.b2b_alert_configs (type, name, description, days_threshold, priority, channels, target_roles, created_by) VALUES
('prospeccao_stalled', 'Prospecção Parada', 'Alerta quando um parceiro fica em prospecção por muito tempo', 30, 'high', '["in_app", "email"]', '["kam", "coordenacao"]', NULL),
('proposta_stalled', 'Proposta Parada', 'Alerta quando um negócio fica em proposta por muito tempo', 15, 'high', '["in_app", "email"]', '["kam"]', NULL),
('pos_venda', 'Pós-Venda', 'Lembrete de contacto pós-venda para negócios ganhos', 90, 'normal', '["in_app", "email"]', '["kam"]', NULL),
('reabordagem', 'Reabordagem', 'Lembrete para reabordar negócios perdidos', 180, 'normal', '["in_app"]', '["kam"]', NULL);