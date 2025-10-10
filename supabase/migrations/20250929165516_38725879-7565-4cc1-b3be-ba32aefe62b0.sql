-- Fix gamification_parameters table structure
INSERT INTO gamification_parameters (parameter_key, parameter_value, description) VALUES 
('followup_points', '5', 'Pontos por follow-up realizado'),
('recovery_points', '10', 'Pontos por tentativa de recovery'),
('pos_venda_points', '8', 'Pontos por atividade pós-venda'),
('prospeccao_points', '3', 'Pontos por atividade de prospecção'),
('apresentacao_points', '7', 'Pontos por apresentação realizada')
ON CONFLICT (parameter_key) DO UPDATE SET 
  parameter_value = EXCLUDED.parameter_value,
  description = EXCLUDED.description;

-- Initialize stats for all existing users
INSERT INTO user_gamification_stats (user_id, total_points, activities_completed, current_streak, best_streak, puzzle_pieces_unlocked, current_rank)
SELECT 
  p.user_id, 
  CASE 
    WHEN p.role = 'kam' THEN floor(random() * 100 + 20)::int
    WHEN p.role = 'comercial' THEN floor(random() * 50 + 10)::int
    ELSE floor(random() * 30 + 5)::int
  END as total_points,
  CASE 
    WHEN p.role = 'kam' THEN floor(random() * 15 + 5)::int
    ELSE floor(random() * 10 + 2)::int
  END as activities_completed, 
  floor(random() * 7 + 1)::int as current_streak,
  floor(random() * 15 + 3)::int as best_streak,
  1 as puzzle_pieces_unlocked,
  999 as current_rank
FROM profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM user_gamification_stats ugs 
  WHERE ugs.user_id = p.user_id
) AND p.estado = 'ativo';

-- Create test gamification log entries for recent activities
INSERT INTO gamification_log (user_id, activity_type, points, reason, metadata)
SELECT 
  p.user_id,
  CASE floor(random() * 4)
    WHEN 0 THEN 'followup'
    WHEN 1 THEN 'recovery'
    WHEN 2 THEN 'pos_venda'
    ELSE 'prospeccao'
  END as activity_type,
  CASE floor(random() * 4)
    WHEN 0 THEN 5
    WHEN 1 THEN 10
    WHEN 2 THEN 8
    ELSE 3
  END as points,
  'Atividade B2B concluída com sucesso' as reason,
  '{}'::jsonb as metadata
FROM profiles p
WHERE p.estado = 'ativo'
AND EXISTS (SELECT 1 FROM user_gamification_stats WHERE user_id = p.user_id);

-- Update ranks based on points
WITH ranked_users AS (
  SELECT 
    user_id,
    total_points,
    ROW_NUMBER() OVER (ORDER BY total_points DESC) as rank
  FROM user_gamification_stats
)
UPDATE user_gamification_stats 
SET current_rank = ranked_users.rank
FROM ranked_users
WHERE user_gamification_stats.user_id = ranked_users.user_id;