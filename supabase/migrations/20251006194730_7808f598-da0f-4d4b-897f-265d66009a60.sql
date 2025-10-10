-- Add fake column to missoes_estrategicas
ALTER TABLE missoes_estrategicas 
ADD COLUMN IF NOT EXISTS fake boolean DEFAULT false;

-- Add index for better performance on filtering
CREATE INDEX IF NOT EXISTS idx_missoes_created_by_ativa 
ON missoes_estrategicas(created_by, ativa) 
WHERE ativa = true;