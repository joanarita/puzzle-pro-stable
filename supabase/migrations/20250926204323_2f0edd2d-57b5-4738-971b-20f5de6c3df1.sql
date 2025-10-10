-- Adicionar campo origem obrigatório aos contratos diários
ALTER TABLE public.contratos_diarios 
ADD COLUMN origem TEXT CHECK (origem IN ('direto', 'mgm', 'parceiro_social', 'parceiro_contrato'));

-- Adicionar campo para linking com contacto MGM quando origem é MGM
ALTER TABLE public.contratos_diarios 
ADD COLUMN origem_contacto_mgm_id UUID REFERENCES public.rede_mgm(id);

-- Adicionar estrutura hierárquica à rede MGM
ALTER TABLE public.rede_mgm 
ADD COLUMN pai_contacto_id UUID REFERENCES public.rede_mgm(id),
ADD COLUMN nivel_hierarquia INTEGER DEFAULT 1 CHECK (nivel_hierarquia >= 1 AND nivel_hierarquia <= 5);

-- Criar índices para performance
CREATE INDEX idx_contratos_diarios_origem ON public.contratos_diarios(origem);
CREATE INDEX idx_contratos_diarios_origem_mgm ON public.contratos_diarios(origem_contacto_mgm_id);
CREATE INDEX idx_rede_mgm_hierarquia ON public.rede_mgm(pai_contacto_id, nivel_hierarquia);

-- Atualizar trigger para garantir que contratos MGM tenham contacto associado
CREATE OR REPLACE FUNCTION public.validate_mgm_contract()
RETURNS TRIGGER AS $$
BEGIN
  -- Se origem é MGM, deve ter um contacto MGM associado
  IF NEW.origem = 'mgm' AND NEW.origem_contacto_mgm_id IS NULL THEN
    RAISE EXCEPTION 'Contratos MGM devem ter um contacto associado';
  END IF;
  
  -- Se origem não é MGM, não deve ter contacto MGM
  IF NEW.origem != 'mgm' AND NEW.origem_contacto_mgm_id IS NOT NULL THEN
    NEW.origem_contacto_mgm_id = NULL;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER validate_mgm_contract_trigger
  BEFORE INSERT OR UPDATE ON public.contratos_diarios
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_mgm_contract();

-- Atualizar contratos existentes para ter origem 'direto' por padrão
UPDATE public.contratos_diarios 
SET origem = 'direto' 
WHERE origem IS NULL;