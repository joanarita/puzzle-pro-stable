-- ============================================
-- Funções de Cálculo do Clube Premium
-- ============================================

-- Função para calcular valor bruto partilhável do Clube Premium
-- Limiar mínimo: 64 contratos
-- Escalões: até 103 contratos (40€/contrato), acima de 103 (50€/contrato)
CREATE OR REPLACE FUNCTION public.calcular_clube_premium_bruto(contratos INTEGER)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE 
  valor NUMERIC := 0;
BEGIN
  -- Sem Clube Premium abaixo de 64 contratos
  IF contratos <= 63 THEN 
    RETURN 0; 
  END IF;
  
  -- Até 103 contratos: 40€ por contrato acima de 63
  IF contratos <= 103 THEN 
    valor := (contratos - 63) * 40;
  ELSE 
    -- Acima de 103 contratos: 50€ por contrato acima de 63
    valor := (contratos - 63) * 50; 
  END IF;
  
  RETURN valor;
END;
$$;

-- Função para calcular valor líquido do Clube Premium
-- 25% base ou 35% com extras
CREATE OR REPLACE FUNCTION public.calcular_clube_premium_liquido(
  contratos INTEGER, 
  extras BOOLEAN DEFAULT FALSE
)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE 
  bruto NUMERIC := calcular_clube_premium_bruto(contratos);
BEGIN
  -- Se não há valor bruto, não há líquido
  IF bruto = 0 THEN 
    RETURN 0; 
  END IF;
  
  -- 35% se tem extras, 25% caso contrário
  IF extras THEN 
    RETURN bruto * 0.35; 
  ELSE 
    RETURN bruto * 0.25; 
  END IF;
END;
$$;

-- Comentários para documentação
COMMENT ON FUNCTION public.calcular_clube_premium_bruto(INTEGER) IS 
  'Calcula valor bruto partilhável do Clube Premium (limiar: 64 contratos, escalões: 40€/50€)';

COMMENT ON FUNCTION public.calcular_clube_premium_liquido(INTEGER, BOOLEAN) IS 
  'Calcula valor líquido do Clube Premium (25% base, 35% com extras)';