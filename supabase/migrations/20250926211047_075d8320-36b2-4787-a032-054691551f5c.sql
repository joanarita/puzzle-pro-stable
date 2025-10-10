-- Primeiro, remover registros duplicados mantendo apenas o mais recente
WITH duplicates AS (
  SELECT id, 
         ROW_NUMBER() OVER (PARTITION BY comercial_id, data_registo ORDER BY created_at DESC) as rn
  FROM public.contratos_diarios
)
DELETE FROM public.contratos_diarios 
WHERE id IN (
  SELECT id FROM duplicates WHERE rn > 1
);

-- Adicionar campos para distribuição de origens no registo diário
ALTER TABLE public.contratos_diarios 
ADD COLUMN energia_direto integer DEFAULT 0,
ADD COLUMN energia_mgm integer DEFAULT 0, 
ADD COLUMN energia_parceiro_social integer DEFAULT 0,
ADD COLUMN energia_parceiro_contrato integer DEFAULT 0,
ADD COLUMN gas_direto integer DEFAULT 0,
ADD COLUMN gas_mgm integer DEFAULT 0,
ADD COLUMN gas_parceiro_social integer DEFAULT 0, 
ADD COLUMN gas_parceiro_contrato integer DEFAULT 0,
ADD COLUMN at_direto integer DEFAULT 0,
ADD COLUMN at_mgm integer DEFAULT 0,
ADD COLUMN at_parceiro_social integer DEFAULT 0,
ADD COLUMN at_parceiro_contrato integer DEFAULT 0,
ADD COLUMN solares_direto integer DEFAULT 0,
ADD COLUMN solares_mgm integer DEFAULT 0,
ADD COLUMN solares_parceiro_social integer DEFAULT 0,
ADD COLUMN solares_parceiro_contrato integer DEFAULT 0;

-- Agora adicionar constraint de unicidade
ALTER TABLE public.contratos_diarios 
ADD CONSTRAINT unique_daily_register_per_comercial 
UNIQUE (comercial_id, data_registo);

-- Função para validar totais das origens
CREATE OR REPLACE FUNCTION public.validate_origem_totals()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Apenas validar se pelo menos um dos campos de origem foi preenchido
  IF (NEW.energia > 0 AND 
      (NEW.energia_direto + NEW.energia_mgm + NEW.energia_parceiro_social + NEW.energia_parceiro_contrato) != NEW.energia) THEN
    RAISE EXCEPTION 'Total das origens de energia deve coincidir com total de energia';
  END IF;
  
  IF (NEW.gas > 0 AND 
      (NEW.gas_direto + NEW.gas_mgm + NEW.gas_parceiro_social + NEW.gas_parceiro_contrato) != NEW.gas) THEN
    RAISE EXCEPTION 'Total das origens de gás deve coincidir com total de gás';
  END IF;
  
  IF (NEW.at > 0 AND 
      (NEW.at_direto + NEW.at_mgm + NEW.at_parceiro_social + NEW.at_parceiro_contrato) != NEW.at) THEN
    RAISE EXCEPTION 'Total das origens de AT deve coincidir com total de AT';
  END IF;
  
  IF (NEW.solares > 0 AND 
      (NEW.solares_direto + NEW.solares_mgm + NEW.solares_parceiro_social + NEW.solares_parceiro_contrato) != NEW.solares) THEN
    RAISE EXCEPTION 'Total das origens de solares deve coincidir com total de solares';
  END IF;
  
  RETURN NEW;
END;
$$;

-- Aplicar trigger de validação
CREATE TRIGGER validate_origem_totals_trigger
  BEFORE INSERT OR UPDATE ON public.contratos_diarios
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_origem_totals();