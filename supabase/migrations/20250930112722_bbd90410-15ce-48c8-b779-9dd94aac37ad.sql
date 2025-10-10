-- Verificar e corrigir funções restantes sem search_path
-- Listar todas as funções no schema public e garantir search_path

DO $$
DECLARE
    func RECORD;
BEGIN
    -- Iterar sobre todas as funções no schema public
    FOR func IN 
        SELECT 
            n.nspname as schema_name,
            p.proname as function_name,
            pg_get_function_identity_arguments(p.oid) as args
        FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE n.nspname = 'public'
          AND p.prokind IN ('f', 'p')  -- funções e procedimentos
    LOOP
        -- Tentar definir search_path para cada função
        BEGIN
            EXECUTE format(
                'ALTER FUNCTION %I.%I(%s) SET search_path = public',
                func.schema_name,
                func.function_name,
                func.args
            );
            RAISE NOTICE 'Search path definido para: %.%(%)', func.schema_name, func.function_name, func.args;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Não foi possível definir search_path para %.%(%): %', func.schema_name, func.function_name, func.args, SQLERRM;
        END;
    END LOOP;
END $$;

-- Verificar extensões restantes no schema public e movê-las
DO $$
DECLARE
    ext RECORD;
BEGIN
    FOR ext IN 
        SELECT extname 
        FROM pg_extension 
        WHERE extnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
          AND extname NOT IN ('plpgsql')  -- Não mover plpgsql
    LOOP
        BEGIN
            EXECUTE format('ALTER EXTENSION %I SET SCHEMA extensions', ext.extname);
            RAISE NOTICE 'Extensão % movida para schema extensions', ext.extname;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Não foi possível mover extensão %: %', ext.extname, SQLERRM;
        END;
    END LOOP;
END $$;

-- Garantir que o schema extensions existe e tem as permissões corretas
GRANT USAGE ON SCHEMA extensions TO public;

-- Comentário final
COMMENT ON SCHEMA extensions IS 'Schema dedicado para extensões PostgreSQL - todas as extensões devem residir aqui para melhor segurança e organização';