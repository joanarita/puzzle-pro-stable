-- Create b2b_activities table for the pipeline activities (simplified)
CREATE TABLE IF NOT EXISTS public.b2b_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL,
  deal_type TEXT NOT NULL CHECK (deal_type IN ('partner', 'direct')),
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'em_andamento', 'concluida')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Create enum for alert types
CREATE TYPE b2b_alert_type AS ENUM ('expira_hoje', 'atrasada', 'a_vencer');

-- Create b2b_activity_alerts table
CREATE TABLE public.b2b_activity_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.b2b_activities(id) ON DELETE CASCADE,
  alert_type b2b_alert_type NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  kam_id UUID REFERENCES auth.users(id),
  UNIQUE(activity_id, alert_type)
);

-- Enable Row Level Security
ALTER TABLE public.b2b_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_activity_alerts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for b2b_activities
-- KAM can manage their own activities
CREATE POLICY "KAM can manage own activities" ON public.b2b_activities
FOR ALL USING (created_by = auth.uid());

-- Coordination can view all activities
CREATE POLICY "Coordination can view all activities" ON public.b2b_activities
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM profiles p 
    WHERE p.user_id = auth.uid() 
    AND p.role IN ('coordenacao', 'direcao')
  )
);

-- Direction can manage all activities
CREATE POLICY "Direction can manage all activities" ON public.b2b_activities
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM profiles p 
    WHERE p.user_id = auth.uid() 
    AND p.role = 'direcao'
  )
);

-- RLS Policies for b2b_activity_alerts
-- KAM can view their own alerts
CREATE POLICY "KAM can view own alerts" ON public.b2b_activity_alerts
FOR SELECT USING (kam_id = auth.uid());

-- Coordination can view all alerts
CREATE POLICY "Coordination can view all alerts" ON public.b2b_activity_alerts
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM profiles p 
    WHERE p.user_id = auth.uid() 
    AND p.role IN ('coordenacao', 'direcao')
  )
);

-- System can create and update alerts
CREATE POLICY "System can manage alerts" ON public.b2b_activity_alerts
FOR ALL USING (true);

-- Create indexes for performance
CREATE INDEX idx_b2b_activities_deal ON public.b2b_activities(deal_id, deal_type);
CREATE INDEX idx_b2b_activities_due_date ON public.b2b_activities(due_date, status);
CREATE INDEX idx_b2b_activities_kam ON public.b2b_activities(created_by);
CREATE INDEX idx_b2b_activity_alerts_kam ON public.b2b_activity_alerts(kam_id);
CREATE INDEX idx_b2b_activity_alerts_type ON public.b2b_activity_alerts(alert_type, created_at);

-- Create trigger for updated_at
CREATE TRIGGER update_b2b_activities_updated_at
  BEFORE UPDATE ON public.b2b_activities
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();