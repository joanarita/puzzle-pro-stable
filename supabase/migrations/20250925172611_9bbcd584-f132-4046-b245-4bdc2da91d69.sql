-- Criar tabela de lojas
CREATE TABLE public.lojas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  localizacao TEXT NOT NULL,
  contacto TEXT,
  estado TEXT NOT NULL DEFAULT 'ativa' CHECK (estado IN ('ativa', 'inativa')),
  meta_mensal INTEGER DEFAULT 0,
  producao_atual INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela de associação lojas-colaboradores
CREATE TABLE public.lojas_colaboradores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loja_id UUID NOT NULL REFERENCES public.lojas(id) ON DELETE CASCADE,
  colaborador_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('comercial', 'kam')),
  data_inicio TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  data_fim TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(loja_id, colaborador_id, role, data_inicio)
);

-- Enable RLS on both tables
ALTER TABLE public.lojas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lojas_colaboradores ENABLE ROW LEVEL SECURITY;

-- RLS policies for lojas table
-- Coordenação e Direção podem ver todas as lojas
CREATE POLICY "Coordenacao and Direcao can view all stores"
ON public.lojas FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('coordenacao', 'direcao')
  )
);

-- Direção pode fazer tudo, Coordenação pode atualizar (não criar/deletar)
CREATE POLICY "Direcao can manage all stores"
ON public.lojas FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role = 'direcao'
  )
);

CREATE POLICY "Coordenacao can update stores"
ON public.lojas FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role = 'coordenacao'
  )
);

-- RLS policies for lojas_colaboradores table
CREATE POLICY "Coordenacao and Direcao can view store assignments"
ON public.lojas_colaboradores FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('coordenacao', 'direcao')
  )
);

CREATE POLICY "Coordenacao and Direcao can manage assignments"
ON public.lojas_colaboradores FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('coordenacao', 'direcao')
  )
);

-- Add trigger for updated_at on lojas
CREATE TRIGGER update_lojas_updated_at
  BEFORE UPDATE ON public.lojas
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert some sample data
INSERT INTO public.lojas (nome, localizacao, contacto, estado, meta_mensal, producao_atual) VALUES
('Loja Centro', 'Rua Principal, 123 - Lisboa', '210123456', 'ativa', 50, 45),
('Loja Norte', 'Av. da República, 456 - Porto', '220987654', 'ativa', 40, 52),
('Loja Sul', 'Largo do Município, 789 - Faro', '289456123', 'ativa', 30, 25),
('Loja Oeste', 'Rua das Flores, 321 - Cascais', '214789456', 'inativa', 35, 0);