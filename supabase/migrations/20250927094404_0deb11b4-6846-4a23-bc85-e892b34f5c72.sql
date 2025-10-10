-- Fix security warning: Set search_path for function
CREATE OR REPLACE FUNCTION public.calculate_contact_nivel()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- If no parent, set nivel to 1
    IF NEW.parent_contact_id IS NULL THEN
        NEW.nivel = 1;
    ELSE
        -- Get parent's nivel and add 1
        SELECT nivel + 1 INTO NEW.nivel
        FROM public.rede_mgm_contacts
        WHERE id = NEW.parent_contact_id;
        
        -- If parent not found, default to 1
        IF NEW.nivel IS NULL THEN
            NEW.nivel = 1;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$;