-- Fix b2c_tasks foreign key constraint error by validating comercial_id exists before inserting tasks

-- Drop and recreate create_initial_b2c_task function with validation
CREATE OR REPLACE FUNCTION public.create_initial_b2c_task()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  -- Only create task if comercial_id exists in profiles and contact is new
  IF (NEW.estado = 'prospeccao' OR NEW.estado IS NULL OR NEW.estado = 'nao_contactado') AND
     EXISTS (SELECT 1 FROM profiles WHERE user_id = NEW.comercial_id) THEN
    INSERT INTO b2c_tasks (
      contacto_id,
      comercial_id,
      descricao,
      tipo,
      prazo
    ) VALUES (
      NEW.id,
      NEW.comercial_id,
      'Contacto inicial: ' || NEW.nome,
      'chamada',
      now() + interval '48 hours'
    );
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Drop and recreate handle_b2c_contact_status_change function with validation
CREATE OR REPLACE FUNCTION public.handle_b2c_contact_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  -- Only create tasks if comercial_id exists in profiles
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE user_id = NEW.comercial_id) THEN
    RETURN NEW;
  END IF;
  
  -- When contact is converted, create expansion task
  IF NEW.estado = 'contrato' AND OLD.estado != 'contrato' THEN
    INSERT INTO b2c_tasks (
      contacto_id,
      comercial_id,
      descricao,
      tipo,
      prazo
    ) VALUES (
      NEW.id,
      NEW.comercial_id,
      'Expansão MGM: Pedir novos contactos a ' || NEW.nome,
      'expansao_mgm',
      now() + interval '7 days'
    );
  END IF;
  
  -- When contact is marked as no interest, create recovery task
  IF NEW.estado = 'sem_interesse' AND OLD.estado != 'sem_interesse' THEN
    INSERT INTO b2c_tasks (
      contacto_id,
      comercial_id,
      descricao,
      tipo,
      prazo
    ) VALUES (
      NEW.id,
      NEW.comercial_id,
      'Reciclagem: Reagendar contacto com ' || NEW.nome,
      'reciclagem',
      now() + interval '30 days'
    );
  END IF;
  
  RETURN NEW;
END;
$function$;