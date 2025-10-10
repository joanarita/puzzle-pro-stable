-- ============================================
-- Remover funções antigas e criar novas
-- ============================================

-- Remover funções antigas se existirem
DROP FUNCTION IF EXISTS public.calcular_comissao_comercial(INTEGER);
DROP FUNCTION IF EXISTS public.calcular_comissao_kam(INTEGER);

-- Função para calcular comissão de Comerciais
-- Limiar mínimo: 55 contratos
CREATE OR REPLACE FUNCTION public.calcular_comissao_comercial(contratos INTEGER)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE 
  valor NUMERIC := 0;
BEGIN
  IF contratos < 55 THEN 
    RETURN 0; 
  END IF;
  
  valor := 64 * 1;
  
  IF contratos > 64 THEN 
    valor := valor + (LEAST(contratos, 84) - 64) * 5; 
  END IF;
  
  IF contratos > 84 THEN 
    valor := valor + (LEAST(contratos, 104) - 84) * 7.5; 
  END IF;
  
  IF contratos > 104 THEN 
    valor := valor + (LEAST(contratos, 154) - 104) * 10; 
  END IF;
  
  IF contratos > 154 THEN 
    valor := valor + (contratos - 154) * 15; 
  END IF;
  
  RETURN valor;
END;
$$;

-- Função para calcular comissão de KAMs
-- Limiar mínimo: 50 contratos
CREATE OR REPLACE FUNCTION public.calcular_comissao_kam(contratos INTEGER)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE 
  valor NUMERIC := 0;
BEGIN
  IF contratos < 50 THEN 
    RETURN 0; 
  END IF;
  
  valor := 64 * 1;
  
  IF contratos > 64 THEN 
    valor := valor + (LEAST(contratos, 84) - 64) * 5; 
  END IF;
  
  IF contratos > 84 THEN 
    valor := valor + (LEAST(contratos, 104) - 84) * 7.5; 
  END IF;
  
  IF contratos > 104 THEN 
    valor := valor + (LEAST(contratos, 154) - 104) * 10; 
  END IF;
  
  IF contratos > 154 THEN 
    valor := valor + (contratos - 154) * 15; 
  END IF;
  
  RETURN valor;
END;
$$;

COMMENT ON FUNCTION public.calcular_comissao_comercial(INTEGER) IS 
  'Calcula comissão para Comerciais com limiar mínimo de 55 contratos';

COMMENT ON FUNCTION public.calcular_comissao_kam(INTEGER) IS 
  'Calcula comissão para KAMs com limiar mínimo de 50 contratos';