-- Drop all test automation and audit functions/tables that reference obsolete columns

-- Drop test execution function
DROP FUNCTION IF EXISTS public.executar_testes_fluxo() CASCADE;

-- Drop audit functions
DROP FUNCTION IF EXISTS public.auditoria_dados_orfaos() CASCADE;
DROP FUNCTION IF EXISTS public.auditoria_visual_check() CASCADE;
DROP FUNCTION IF EXISTS public.verificar_dados_invalidos() CASCADE;
DROP FUNCTION IF EXISTS public.corrigir_dados_invalidos() CASCADE;
DROP FUNCTION IF EXISTS public.validar_e_recuperar_sincronizacao() CASCADE;
DROP FUNCTION IF EXISTS public.validar_sincronizacao() CASCADE;

-- Drop validation flow functions that reference old columns
DROP FUNCTION IF EXISTS public.validate_comercial_contract_flow() CASCADE;
DROP FUNCTION IF EXISTS public.validate_kam_partner_flow() CASCADE;
DROP FUNCTION IF EXISTS public.validate_coordination_mission_flow() CASCADE;
DROP FUNCTION IF EXISTS public.validate_direction_alert_rules_flow() CASCADE;
DROP FUNCTION IF EXISTS public.detect_placeholder_texts() CASCADE;

-- Drop test and audit tables
DROP TABLE IF EXISTS public.testes_fluxo CASCADE;
DROP TABLE IF EXISTS public.auditoria_dados_invalidos CASCADE;
DROP TABLE IF EXISTS public.auditoria_realtime CASCADE;

-- Clean up any pg_cron jobs related to audits
SELECT cron.unschedule('verificar-dados-invalidos') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'verificar-dados-invalidos'
);