-- Adicionar constraint de CHECK para validar os tipos de tarefas (incluindo valores existentes)
ALTER TABLE tarefas_comerciais DROP CONSTRAINT IF EXISTS tarefas_comerciais_tipo_check;

ALTER TABLE tarefas_comerciais 
ADD CONSTRAINT tarefas_comerciais_tipo_check 
CHECK (tipo IN (
  'contactar_mgm', 
  'follow_up', 
  'primeiro_contacto', 
  'fecho', 
  'registo_diario', 
  'seguimento_contrato',
  'outro', 
  'validacao'
));

-- Garantir que a função create_mgm_contact_task usa um tipo válido
CREATE OR REPLACE FUNCTION public.create_mgm_contact_task()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Only create task if comercial_id is provided
  IF NEW.comercial_id IS NOT NULL THEN
    INSERT INTO public.tarefas_comerciais (
      comercial_id,
      titulo,
      descricao,
      tipo,
      contacto_mgm_id,
      prazo
    ) VALUES (
      NEW.comercial_id,
      'Contactar ' || NEW.nome,
      'Contacto MGM: ' || NEW.nome || COALESCE(' - ' || NEW.telefone, ''),
      'contactar_mgm',
      NEW.id,
      NOW() + INTERVAL '48 hours'
    );
  END IF;
  
  RETURN NEW;
END;
$function$;