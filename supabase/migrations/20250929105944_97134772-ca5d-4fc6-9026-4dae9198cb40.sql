-- Add unique constraint for nome_parametro
ALTER TABLE parametros_direcao 
ADD CONSTRAINT unique_nome_parametro UNIQUE (nome_parametro);

-- Update table constraints to NOT NULL
ALTER TABLE parametros_direcao 
ALTER COLUMN nome_parametro SET NOT NULL,
ALTER COLUMN valor SET NOT NULL;

-- Insert required seed parameters if they don't exist
INSERT INTO parametros_direcao (nome_parametro, valor) 
SELECT 'T_BASE_EUR', 0.12
WHERE NOT EXISTS (SELECT 1 FROM parametros_direcao WHERE nome_parametro = 'T_BASE_EUR');

INSERT INTO parametros_direcao (nome_parametro, valor) 
SELECT 'MARGEM_MAXIMA_PARCEIRO', 30
WHERE NOT EXISTS (SELECT 1 FROM parametros_direcao WHERE nome_parametro = 'MARGEM_MAXIMA_PARCEIRO');

INSERT INTO parametros_direcao (nome_parametro, valor) 
SELECT 'MARGEM_MINIMA_KAM', 10
WHERE NOT EXISTS (SELECT 1 FROM parametros_direcao WHERE nome_parametro = 'MARGEM_MINIMA_KAM');

INSERT INTO parametros_direcao (nome_parametro, valor) 
SELECT 'CMA_MINIMO_KWH', 12000
WHERE NOT EXISTS (SELECT 1 FROM parametros_direcao WHERE nome_parametro = 'CMA_MINIMO_KWH');

INSERT INTO parametros_direcao (nome_parametro, valor) 
SELECT 'LIMIAR_ALERTA_CONSUMO', 1000
WHERE NOT EXISTS (SELECT 1 FROM parametros_direcao WHERE nome_parametro = 'LIMIAR_ALERTA_CONSUMO');