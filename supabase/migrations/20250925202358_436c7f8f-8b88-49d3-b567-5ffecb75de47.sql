-- Criar tabela de missões diárias para comerciais
CREATE TABLE public.missoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  titulo TEXT NOT NULL,
  descricao TEXT,
  tipo TEXT NOT NULL DEFAULT 'contato', -- contato, proposta, follow-up, etc
  estado TEXT NOT NULL DEFAULT 'pendente', -- pendente, em_progresso, concluida
  prioridade TEXT NOT NULL DEFAULT 'normal', -- baixa, normal, alta, urgente
  data_limite DATE,
  pontos INTEGER DEFAULT 10, -- pontos gamificados
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.missoes ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso para missões
CREATE POLICY "Users can view their own missions"
ON public.missoes 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.id = missoes.user_id
  )
);

CREATE POLICY "Users can create their own missions"
ON public.missoes 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.id = missoes.user_id
  )
);

CREATE POLICY "Users can update their own missions"
ON public.missoes 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.id = missoes.user_id
  )
);

-- Coordenação e Direção podem ver todas as missões
CREATE POLICY "Management can view all missions"
ON public.missoes 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('coordenacao', 'direcao')
  )
);

-- Criar tabela de conquistas semanais
CREATE TABLE public.conquistas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  tipo TEXT NOT NULL, -- contrato_fechado, meta_atingida, cliente_novo, etc
  titulo TEXT NOT NULL,
  descricao TEXT,
  pontos INTEGER DEFAULT 0,
  data_conquista TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  semana DATE NOT NULL DEFAULT DATE_TRUNC('week', now())::DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS para conquistas
ALTER TABLE public.conquistas ENABLE ROW LEVEL SECURITY;

-- Políticas para conquistas
CREATE POLICY "Users can view their own achievements"
ON public.conquistas 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.id = conquistas.user_id
  )
);

CREATE POLICY "System can create achievements"
ON public.conquistas 
FOR INSERT 
WITH CHECK (true); -- Permite que o sistema crie conquistas

-- Management pode ver todas as conquistas
CREATE POLICY "Management can view all achievements"
ON public.conquistas 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('coordenacao', 'direcao')
  )
);

-- Criar índices para performance
CREATE INDEX idx_missoes_user_id ON public.missoes(user_id);
CREATE INDEX idx_missoes_estado ON public.missoes(estado);
CREATE INDEX idx_missoes_data_limite ON public.missoes(data_limite);
CREATE INDEX idx_conquistas_user_id ON public.conquistas(user_id);
CREATE INDEX idx_conquistas_semana ON public.conquistas(semana);

-- Trigger para atualizar updated_at nas missões
CREATE TRIGGER update_missoes_updated_at
  BEFORE UPDATE ON public.missoes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Função para criar conquista automática quando missão é concluída
CREATE OR REPLACE FUNCTION public.handle_missao_completed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Se a missão foi marcada como concluída
  IF NEW.estado = 'concluida' AND OLD.estado != 'concluida' THEN
    -- Criar conquista automática
    INSERT INTO public.conquistas (
      user_id,
      tipo,
      titulo,
      descricao,
      pontos
    ) VALUES (
      NEW.user_id,
      'missao_concluida',
      'Missão Conquistada! 🎯',
      'Concluiu: ' || NEW.titulo,
      NEW.pontos
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger para criar conquistas automáticas
CREATE TRIGGER trigger_missao_completed
  AFTER UPDATE ON public.missoes
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_missao_completed();