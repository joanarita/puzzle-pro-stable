-- Update historical data: set role_origin based on user's current role in profiles

UPDATE public.rede_mgm
SET role_origin = CASE 
  WHEN p.role = 'kam' THEN 'kam'::mgm_role_origin
  ELSE 'comercial'::mgm_role_origin
END
FROM public.profiles p
WHERE rede_mgm.comercial_id = p.user_id
  AND rede_mgm.role_origin = 'comercial'; -- Only update records that still have default value

-- Log results
DO $$
DECLARE
  updated_count INTEGER;
  comercial_count INTEGER;
  kam_count INTEGER;
BEGIN
  -- Count updated records
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  -- Count by role_origin
  SELECT COUNT(*) INTO comercial_count 
  FROM rede_mgm 
  WHERE role_origin = 'comercial';
  
  SELECT COUNT(*) INTO kam_count 
  FROM rede_mgm 
  WHERE role_origin = 'kam';
  
  RAISE NOTICE 'Updated % records. Current totals: Comercial=%, KAM=%', 
    updated_count, comercial_count, kam_count;
END $$;