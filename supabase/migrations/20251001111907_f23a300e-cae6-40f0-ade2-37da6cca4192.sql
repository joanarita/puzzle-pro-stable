-- Create puzzle_progress table
CREATE TABLE public.puzzle_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  piece_number INTEGER NOT NULL CHECK (piece_number >= 1 AND piece_number <= 20),
  unlocked BOOLEAN NOT NULL DEFAULT false,
  unlocked_at TIMESTAMP WITH TIME ZONE,
  reason TEXT,
  month_year TEXT NOT NULL, -- formato: "2025-10" para controle mensal
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, piece_number, month_year)
);

-- Enable RLS
ALTER TABLE public.puzzle_progress ENABLE ROW LEVEL SECURITY;

-- Direction: full access
CREATE POLICY "Direction full access puzzle progress"
ON public.puzzle_progress
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role = 'direcao'
  )
);

-- Coordination: read only
CREATE POLICY "Coordination read puzzle progress"
ON public.puzzle_progress
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role = 'coordenacao'
  )
);

-- Comercial/KAM: own records only
CREATE POLICY "Users manage own puzzle progress"
ON public.puzzle_progress
FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Create index for better performance
CREATE INDEX idx_puzzle_progress_user_month ON public.puzzle_progress(user_id, month_year);
CREATE INDEX idx_puzzle_progress_unlocked_at ON public.puzzle_progress(unlocked_at DESC);

-- Trigger for updated_at
CREATE TRIGGER update_puzzle_progress_updated_at
BEFORE UPDATE ON public.puzzle_progress
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to initialize puzzle for current month
CREATE OR REPLACE FUNCTION public.initialize_user_puzzle_month(p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_month TEXT;
  piece_num INTEGER;
BEGIN
  current_month := TO_CHAR(NOW(), 'YYYY-MM');
  
  -- Create all 20 pieces for current month if not exists
  FOR piece_num IN 1..20 LOOP
    INSERT INTO public.puzzle_progress (user_id, piece_number, month_year, unlocked)
    VALUES (p_user_id, piece_num, current_month, false)
    ON CONFLICT (user_id, piece_number, month_year) DO NOTHING;
  END LOOP;
END;
$$;

-- Function to unlock a puzzle piece
CREATE OR REPLACE FUNCTION public.unlock_puzzle_piece(
  p_user_id UUID,
  p_piece_number INTEGER,
  p_reason TEXT
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_month TEXT;
  piece_record RECORD;
BEGIN
  current_month := TO_CHAR(NOW(), 'YYYY-MM');
  
  -- Initialize puzzle if needed
  PERFORM initialize_user_puzzle_month(p_user_id);
  
  -- Unlock the piece
  UPDATE public.puzzle_progress
  SET 
    unlocked = true,
    unlocked_at = NOW(),
    reason = p_reason,
    updated_at = NOW()
  WHERE user_id = p_user_id
    AND piece_number = p_piece_number
    AND month_year = current_month
    AND unlocked = false
  RETURNING * INTO piece_record;
  
  IF piece_record IS NULL THEN
    -- Already unlocked or doesn't exist
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Peça já desbloqueada ou não encontrada'
    );
  END IF;
  
  RETURN jsonb_build_object(
    'success', true,
    'piece_number', piece_record.piece_number,
    'unlocked_at', piece_record.unlocked_at,
    'reason', piece_record.reason
  );
END;
$$;

-- Function to get current month puzzle status
CREATE OR REPLACE FUNCTION public.get_user_puzzle_status(p_user_id UUID)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_month TEXT;
  puzzle_data jsonb;
  total_unlocked INTEGER;
  completed_rows INTEGER[];
  completed_cols INTEGER[];
BEGIN
  current_month := TO_CHAR(NOW(), 'YYYY-MM');
  
  -- Initialize if needed
  PERFORM initialize_user_puzzle_month(p_user_id);
  
  -- Get all pieces
  SELECT 
    jsonb_agg(
      jsonb_build_object(
        'piece_number', piece_number,
        'unlocked', unlocked,
        'unlocked_at', unlocked_at,
        'reason', reason
      ) ORDER BY piece_number
    ) INTO puzzle_data
  FROM public.puzzle_progress
  WHERE user_id = p_user_id
    AND month_year = current_month;
  
  -- Count unlocked pieces
  SELECT COUNT(*) INTO total_unlocked
  FROM public.puzzle_progress
  WHERE user_id = p_user_id
    AND month_year = current_month
    AND unlocked = true;
  
  -- Check completed rows (4 pieces each, 5 rows total)
  SELECT ARRAY_AGG(row_num) INTO completed_rows
  FROM (
    SELECT 
      CEIL(piece_number::decimal / 4) as row_num,
      COUNT(*) as unlocked_count
    FROM public.puzzle_progress
    WHERE user_id = p_user_id
      AND month_year = current_month
      AND unlocked = true
    GROUP BY CEIL(piece_number::decimal / 4)
    HAVING COUNT(*) = 4
  ) rows;
  
  -- Check completed columns (5 pieces each, 4 columns total)
  SELECT ARRAY_AGG(col_num) INTO completed_cols
  FROM (
    SELECT 
      ((piece_number - 1) % 4) + 1 as col_num,
      COUNT(*) as unlocked_count
    FROM public.puzzle_progress
    WHERE user_id = p_user_id
      AND month_year = current_month
      AND unlocked = true
    GROUP BY ((piece_number - 1) % 4) + 1
    HAVING COUNT(*) = 5
  ) cols;
  
  RETURN jsonb_build_object(
    'pieces', puzzle_data,
    'total_unlocked', total_unlocked,
    'total_pieces', 20,
    'progress_percent', ROUND((total_unlocked::decimal / 20) * 100, 2),
    'completed_rows', COALESCE(completed_rows, ARRAY[]::integer[]),
    'completed_cols', COALESCE(completed_cols, ARRAY[]::integer[]),
    'month', current_month
  );
END;
$$;