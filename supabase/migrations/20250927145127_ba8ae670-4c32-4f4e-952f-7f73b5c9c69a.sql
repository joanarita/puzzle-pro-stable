-- Create function to transfer MGM network subtree
CREATE OR REPLACE FUNCTION public.transfer_mgm_subtree(
  root_contact_id uuid,
  new_owner_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  affected_contacts integer := 0;
  affected_tasks integer := 0;
  old_owner_id uuid;
  coordinator_role text;
BEGIN
  -- Check if current user is coordinator or direção
  SELECT role INTO coordinator_role
  FROM profiles
  WHERE user_id = auth.uid();
  
  IF coordinator_role NOT IN ('coordenacao', 'direcao') THEN
    RAISE EXCEPTION 'Apenas coordenação e direção podem transferir redes MGM';
  END IF;
  
  -- Get old owner
  SELECT comercial_id INTO old_owner_id
  FROM rede_mgm
  WHERE id = root_contact_id;
  
  -- Update the root contact and all its descendants
  WITH RECURSIVE mgm_tree AS (
    -- Base case: root contact
    SELECT id, comercial_id, pai_contacto_id, 0 as level
    FROM rede_mgm
    WHERE id = root_contact_id
    
    UNION ALL
    
    -- Recursive case: children
    SELECT r.id, r.comercial_id, r.pai_contacto_id, mt.level + 1
    FROM rede_mgm r
    INNER JOIN mgm_tree mt ON r.pai_contacto_id = mt.id
    WHERE mt.level < 10 -- Prevent infinite recursion
  ),
  contact_update AS (
    UPDATE rede_mgm
    SET 
      comercial_id = new_owner_user_id,
      updated_at = now()
    WHERE id IN (SELECT id FROM mgm_tree)
    RETURNING id
  )
  SELECT COUNT(*) INTO affected_contacts FROM contact_update;
  
  -- Update related tasks
  WITH task_update AS (
    UPDATE tarefas_comerciais
    SET 
      comercial_id = new_owner_user_id,
      updated_at = now()
    WHERE contacto_mgm_id IN (
      WITH RECURSIVE mgm_tree AS (
        SELECT id FROM rede_mgm WHERE id = root_contact_id
        UNION ALL
        SELECT r.id FROM rede_mgm r
        INNER JOIN mgm_tree mt ON r.pai_contacto_id = mt.id
      )
      SELECT id FROM mgm_tree
    )
    AND estado IN ('pendente')
    RETURNING id
  )
  SELECT COUNT(*) INTO affected_tasks FROM task_update;
  
  -- Log the transfer (optional - create table if needed)
  -- INSERT INTO mgm_transfer_events (root_id, old_owner_id, new_owner_id, by_user_id)
  -- VALUES (root_contact_id, old_owner_id, new_owner_user_id, auth.uid());
  
  RETURN jsonb_build_object(
    'success', true,
    'affected_contacts', affected_contacts,
    'affected_tasks', affected_tasks,
    'old_owner_id', old_owner_id,
    'new_owner_id', new_owner_user_id
  );
END;
$$;