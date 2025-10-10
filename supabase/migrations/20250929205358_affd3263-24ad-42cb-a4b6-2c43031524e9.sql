-- Create b2b_parameters table with single global record
CREATE TABLE IF NOT EXISTS public.b2b_parameters (
  id bigint PRIMARY KEY DEFAULT 1,
  min_margin_kam integer NOT NULL DEFAULT 10,
  max_margin_partner integer NOT NULL DEFAULT 30,
  t_base_eur numeric NOT NULL DEFAULT 0.12,
  min_cma_kwh integer NOT NULL DEFAULT 12000,
  alert_threshold_kwh integer NOT NULL DEFAULT 1000,
  notification_channels jsonb NOT NULL DEFAULT '{"inapp": true, "telegram": true, "email": false, "sms": false}'::jsonb,
  trigger_rules jsonb NOT NULL DEFAULT '{"automatic": true, "manual": true, "hybrid": true}'::jsonb,
  alert_timings jsonb NOT NULL DEFAULT '{"alert_48h": true, "alert_72h": true, "alert_overdue": true}'::jsonb,
  updated_at timestamp with time zone DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id),
  CONSTRAINT single_config_row CHECK (id = 1)
);

-- Enable RLS
ALTER TABLE public.b2b_parameters ENABLE ROW LEVEL SECURITY;

-- Insert default configuration
INSERT INTO public.b2b_parameters (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- RLS Policies
CREATE POLICY "Everyone can read b2b_parameters"
ON public.b2b_parameters
FOR SELECT
USING (true);

CREATE POLICY "Coordination can update b2b_parameters"
ON public.b2b_parameters
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() 
    AND role IN ('coordenacao', 'direcao')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() 
    AND role IN ('coordenacao', 'direcao')
  )
);

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION public.update_b2b_parameters_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  NEW.updated_by = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER update_b2b_parameters_updated_at
BEFORE UPDATE ON public.b2b_parameters
FOR EACH ROW
EXECUTE FUNCTION public.update_b2b_parameters_timestamp();