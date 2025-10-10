-- Create functions for gamification system

-- Function to calculate points for activity completion
CREATE OR REPLACE FUNCTION calculate_activity_points(activity_type_param TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  points_config JSONB;
  calculated_points INTEGER;
BEGIN
  -- Get points configuration
  SELECT parameter_value INTO points_config
  FROM gamification_parameters
  WHERE parameter_key = 'activity_points';
  
  -- Calculate points based on activity type
  calculated_points := CASE
    WHEN activity_type_param = 'followup' THEN (points_config->>'followup')::INTEGER
    WHEN activity_type_param = 'recovery' THEN (points_config->>'recovery')::INTEGER
    WHEN activity_type_param = 'pos_venda' THEN (points_config->>'pos_venda')::INTEGER
    ELSE (points_config->>'default')::INTEGER
  END;
  
  RETURN COALESCE(calculated_points, 3);
END;
$$;

-- Function to update user gamification stats
CREATE OR REPLACE FUNCTION update_user_gamification_stats(user_id_param UUID, points_to_add INTEGER)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  current_streak_days INTEGER := 0;
  last_activity_date DATE;
  today_date DATE := CURRENT_DATE;
BEGIN
  -- Check if user has stats record, create if not
  INSERT INTO user_gamification_stats (user_id, total_points, activities_completed)
  VALUES (user_id_param, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Get last activity date for streak calculation
  SELECT last_activity_completed::DATE INTO last_activity_date
  FROM user_gamification_stats
  WHERE user_id = user_id_param;
  
  -- Calculate streak
  IF last_activity_date IS NULL THEN
    current_streak_days := 1;
  ELSIF last_activity_date = today_date THEN
    -- Same day, don't change streak
    SELECT current_streak INTO current_streak_days
    FROM user_gamification_stats
    WHERE user_id = user_id_param;
  ELSIF last_activity_date = today_date - INTERVAL '1 day' THEN
    -- Consecutive day, increment streak
    SELECT current_streak + 1 INTO current_streak_days
    FROM user_gamification_stats
    WHERE user_id = user_id_param;
  ELSE
    -- Streak broken, reset to 1
    current_streak_days := 1;
  END IF;
  
  -- Update stats
  UPDATE user_gamification_stats
  SET 
    total_points = total_points + points_to_add,
    activities_completed = activities_completed + 1,
    current_streak = current_streak_days,
    best_streak = GREATEST(best_streak, current_streak_days),
    last_activity_completed = now(),
    updated_at = now()
  WHERE user_id = user_id_param;
  
  -- Update puzzle pieces unlocked based on total points
  UPDATE user_gamification_stats
  SET puzzle_pieces_unlocked = CASE
    WHEN total_points >= 500 THEN 4 -- Platinum
    WHEN total_points >= 300 THEN 3 -- Gold
    WHEN total_points >= 150 THEN 2 -- Silver
    WHEN total_points >= 50 THEN 1  -- Bronze
    ELSE 0
  END
  WHERE user_id = user_id_param;
END;
$$;

-- Trigger function for activity completion
CREATE OR REPLACE FUNCTION award_points_on_activity_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  points_awarded INTEGER;
  activity_type_detected TEXT;
  completion_reason TEXT;
BEGIN
  -- Only proceed if activity was just completed
  IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL THEN
    
    -- Determine activity type from various fields
    activity_type_detected := CASE
      WHEN NEW.activity_type IS NOT NULL THEN NEW.activity_type
      WHEN LOWER(NEW.title) LIKE '%follow%' OR LOWER(NEW.title) LIKE '%seguimento%' THEN 'followup'
      WHEN LOWER(NEW.title) LIKE '%recup%' OR LOWER(NEW.title) LIKE '%perdido%' THEN 'recovery'
      WHEN LOWER(NEW.title) LIKE '%pós%' OR LOWER(NEW.title) LIKE '%pos%' THEN 'pos_venda'
      ELSE 'default'
    END;
    
    -- Calculate points
    points_awarded := calculate_activity_points(activity_type_detected);
    
    -- Set points in the activity record
    NEW.gamification_points = points_awarded;
    
    -- Create completion reason
    completion_reason := CASE activity_type_detected
      WHEN 'followup' THEN 'Follow-up concluído'
      WHEN 'recovery' THEN 'Recuperação de negócio perdido'
      WHEN 'pos_venda' THEN 'Atividade pós-venda'
      ELSE 'Atividade B2B concluída'
    END;
    
    -- Log the points award
    INSERT INTO gamification_log (
      user_id,
      activity_id,
      points,
      reason,
      activity_type,
      metadata
    ) VALUES (
      COALESCE(NEW.completed_by, NEW.assigned_to),
      NEW.id,
      points_awarded,
      completion_reason,
      activity_type_detected,
      jsonb_build_object(
        'activity_title', NEW.title,
        'due_date', NEW.due_date,
        'completed_on_time', NEW.completed_at::DATE <= NEW.due_date
      )
    );
    
    -- Update user stats
    PERFORM update_user_gamification_stats(
      COALESCE(NEW.completed_by, NEW.assigned_to),
      points_awarded
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create the trigger
DROP TRIGGER IF EXISTS trigger_award_points_on_activity_completion ON b2b_activities;
CREATE TRIGGER trigger_award_points_on_activity_completion
  BEFORE UPDATE ON b2b_activities
  FOR EACH ROW
  EXECUTE FUNCTION award_points_on_activity_completion();