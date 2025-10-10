-- Create function to handle KAM deactivation and mark business as pending assignment
CREATE OR REPLACE FUNCTION public.handle_kam_deactivation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Only trigger when a KAM is being deactivated
  IF NEW.role = 'kam' AND OLD.estado = 'ativo' AND NEW.estado != 'ativo' THEN
    
    -- Update partners to pending assignment status
    UPDATE b2b_parceiros 
    SET estado = 'pendente_atribuicao'
    WHERE owner_kam_id = NEW.user_id 
      AND estado NOT IN ('fechado_ganho', 'fechado_perdido');
    
    -- Update direct contracts to pending assignment status  
    UPDATE b2b_contratos
    SET estado = 'pendente_atribuicao'
    WHERE id_kam = NEW.user_id 
      AND origem = 'direto'
      AND estado NOT IN ('ganho', 'perdido');
      
    -- Log the deactivation event
    INSERT INTO b2b_portfolio_transfers (
      de_kam, 
      para_kam, 
      total_parceiros, 
      total_contratos,
      motivo, 
      created_by
    ) 
    SELECT 
      NEW.user_id,
      NULL, -- No destination KAM yet
      (SELECT COUNT(*) FROM b2b_parceiros WHERE owner_kam_id = NEW.user_id),
      (SELECT COUNT(*) FROM b2b_contratos WHERE id_kam = NEW.user_id AND origem = 'direto'),
      'KAM desativado - negócios pendentes de atribuição',
      auth.uid();
      
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for profiles table
DROP TRIGGER IF EXISTS trigger_kam_deactivation ON profiles;
CREATE TRIGGER trigger_kam_deactivation
  AFTER UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_kam_deactivation();

-- Create notification function for portfolio transfers
CREATE OR REPLACE FUNCTION public.create_transfer_notification(
  target_kam_id UUID,
  source_kam_id UUID,
  transfer_type TEXT DEFAULT 'transfer',
  total_partners INTEGER DEFAULT 0,
  total_contracts INTEGER DEFAULT 0
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  notification_id UUID;
  source_kam_name TEXT;
  target_kam_name TEXT;
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  -- Get KAM names
  SELECT nome INTO source_kam_name FROM profiles WHERE user_id = source_kam_id;
  SELECT nome INTO target_kam_name FROM profiles WHERE user_id = target_kam_id;
  
  -- Create notification title and message
  IF transfer_type = 'deactivation' THEN
    notification_title := 'Carteira Recebida por Desativação';
    notification_message := 'Recebeu ' || total_partners || ' parceiros e ' || total_contracts || ' contratos de ' || COALESCE(source_kam_name, 'KAM desativado');
  ELSE
    notification_title := 'Transferência de Carteira';
    notification_message := 'Recebeu ' || total_partners || ' parceiros e ' || total_contracts || ' contratos de ' || COALESCE(source_kam_name, 'outro KAM');
  END IF;
  
  -- For now, we'll just log this - you can enhance with actual notification table later
  -- Insert into a notifications table when you create one
  -- INSERT INTO notifications (user_id, title, message, type, data) 
  -- VALUES (target_kam_id, notification_title, notification_message, 'portfolio_transfer', 
  --         jsonb_build_object('source_kam', source_kam_id, 'partners', total_partners, 'contracts', total_contracts))
  -- RETURNING id INTO notification_id;
  
  -- For now, return a dummy UUID
  notification_id := gen_random_uuid();
  
  -- Log for debugging
  RAISE NOTICE 'Transfer notification created: % -> % (% partners, % contracts)', 
    source_kam_name, target_kam_name, total_partners, total_contracts;
    
  RETURN notification_id;
END;
$$;