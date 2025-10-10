-- Create contracts daily registration table
CREATE TABLE public.contratos_diarios (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  comercial_id UUID NOT NULL,
  data_registo DATE NOT NULL DEFAULT CURRENT_DATE,
  energia INTEGER DEFAULT 0,
  gas INTEGER DEFAULT 0,
  at INTEGER DEFAULT 0,
  solares INTEGER DEFAULT 0,
  modulos_solares INTEGER DEFAULT 0,
  pessoas_atendidas INTEGER DEFAULT 0,
  estado TEXT DEFAULT 'pendente' CHECK (estado IN ('pendente', 'aprovado', 'rejeitado')),
  observacoes TEXT,
  validado_por UUID,
  data_validacao TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create MGM network contacts table
CREATE TABLE public.rede_mgm (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  comercial_id UUID NOT NULL,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  email TEXT,
  origem_comercial_id UUID, -- Reference to who recommended this contact
  estado TEXT DEFAULT 'ativo' CHECK (estado IN ('ativo', 'contactado', 'convertido', 'inativo')),
  data_contacto TIMESTAMP WITH TIME ZONE,
  observacoes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create contract origins table
CREATE TABLE public.origem_contratos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  contrato_diario_id UUID NOT NULL REFERENCES public.contratos_diarios(id) ON DELETE CASCADE,
  tipo_origem TEXT NOT NULL CHECK (tipo_origem IN ('direto', 'mgm', 'parceiro_social', 'parceiro_contrato')),
  contacto_mgm_id UUID REFERENCES public.rede_mgm(id),
  detalhes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create commercial tasks table
CREATE TABLE public.tarefas_comerciais (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  comercial_id UUID NOT NULL,
  titulo TEXT NOT NULL,
  descricao TEXT,
  tipo TEXT NOT NULL CHECK (tipo IN ('contactar_mgm', 'seguimento_contrato', 'registo_diario')),
  contacto_mgm_id UUID REFERENCES public.rede_mgm(id),
  prazo TIMESTAMP WITH TIME ZONE NOT NULL,
  estado TEXT DEFAULT 'pendente' CHECK (estado IN ('pendente', 'concluida', 'expirada')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Create system configurations table
CREATE TABLE public.configuracoes_sistema (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  chave TEXT UNIQUE NOT NULL,
  valor JSONB NOT NULL,
  descricao TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.contratos_diarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rede_mgm ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.origem_contratos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tarefas_comerciais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configuracoes_sistema ENABLE ROW LEVEL SECURITY;

-- RLS Policies for contratos_diarios
CREATE POLICY "Comerciais can manage their own daily contracts" 
ON public.contratos_diarios 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.profiles 
  WHERE profiles.user_id = auth.uid() 
  AND (profiles.id = contratos_diarios.comercial_id OR profiles.role IN ('coordenacao', 'direcao'))
));

-- RLS Policies for rede_mgm
CREATE POLICY "Comerciais can manage their own MGM network" 
ON public.rede_mgm 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.profiles 
  WHERE profiles.user_id = auth.uid() 
  AND (profiles.id = rede_mgm.comercial_id OR profiles.role IN ('coordenacao', 'direcao', 'kam'))
));

-- RLS Policies for origem_contratos
CREATE POLICY "Users can manage contract origins" 
ON public.origem_contratos 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.profiles 
  WHERE profiles.user_id = auth.uid() 
  AND profiles.role IN ('comercial', 'coordenacao', 'direcao')
));

-- RLS Policies for tarefas_comerciais
CREATE POLICY "Comerciais can manage their own tasks" 
ON public.tarefas_comerciais 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.profiles 
  WHERE profiles.user_id = auth.uid() 
  AND (profiles.id = tarefas_comerciais.comercial_id OR profiles.role IN ('coordenacao', 'direcao'))
));

-- RLS Policies for configuracoes_sistema
CREATE POLICY "Only direction can manage system configurations" 
ON public.configuracoes_sistema 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.profiles 
  WHERE profiles.user_id = auth.uid() 
  AND profiles.role = 'direcao'
));

-- Create indexes for performance
CREATE INDEX idx_contratos_diarios_comercial_data ON public.contratos_diarios(comercial_id, data_registo);
CREATE INDEX idx_rede_mgm_comercial ON public.rede_mgm(comercial_id);
CREATE INDEX idx_tarefas_comerciais_comercial_prazo ON public.tarefas_comerciais(comercial_id, prazo);

-- Create triggers for updated_at columns
CREATE TRIGGER update_contratos_diarios_updated_at
  BEFORE UPDATE ON public.contratos_diarios
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_rede_mgm_updated_at
  BEFORE UPDATE ON public.rede_mgm
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_configuracoes_sistema_updated_at
  BEFORE UPDATE ON public.configuracoes_sistema
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to automatically create MGM contact task
CREATE OR REPLACE FUNCTION public.create_mgm_contact_task()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.tarefas_comerciais (
    comercial_id,
    titulo,
    descricao,
    tipo,
    contacto_mgm_id,
    prazo
  ) VALUES (
    NEW.comercial_id,
    'Contactar ' || NEW.nome,
    'Contacto MGM: ' || NEW.nome || ' - ' || NEW.telefone,
    'contactar_mgm',
    NEW.id,
    NOW() + INTERVAL '48 hours'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger to auto-create tasks when MGM contact is added
CREATE TRIGGER trigger_create_mgm_contact_task
  AFTER INSERT ON public.rede_mgm
  FOR EACH ROW
  EXECUTE FUNCTION public.create_mgm_contact_task();

-- Insert initial system configurations
INSERT INTO public.configuracoes_sistema (chave, valor, descricao) VALUES
('pontos_contrato_direto', '10', 'Pontos por contrato direto'),
('pontos_contrato_mgm', '15', 'Pontos por contrato via MGM'),
('pontos_contacto_mgm_prazo', '5', 'Pontos por contactar MGM no prazo'),
('minimo_contactos_mgm_semana', '2', 'Mínimo de contactos MGM por semana');