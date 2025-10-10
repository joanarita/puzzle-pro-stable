import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SyncValidationResult {
  tabela: string;
  total_eventos: number;
  ultima_atualizacao: string | null;
  status: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Validação de sincronização iniciada...');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Chamar a função SQL de validação com auto-recuperação
    const { data: validationResults, error: validationError } = await supabase.rpc(
      'validar_e_recuperar_sincronizacao'
    );

    if (validationError) {
      console.error('Erro ao validar sincronização:', validationError);
      throw validationError;
    }

    const results = validationResults as SyncValidationResult[];
    console.log('Resultados da validação:', results);

    // Verificar se há tabelas com falha
    const tabelasComFalha = results.filter((r) => r.status.includes('⚠️'));
    const totalTabelas = results.length;
    const tabelasAtivas = totalTabelas - tabelasComFalha.length;

    console.log(`Status: ${tabelasAtivas}/${totalTabelas} tabelas ativas`);

    // Se houver falhas, criar alertas para coordenação e direção
    if (tabelasComFalha.length > 0) {
      console.log(`⚠️ Detectadas ${tabelasComFalha.length} tabelas com problemas!`);

      // Buscar todos os utilizadores de coordenação e direção
      const { data: managers, error: managersError } = await supabase
        .from('profiles')
        .select('user_id, nome, email, role')
        .in('role', ['coordenacao', 'direcao'])
        .eq('estado', 'ativo');

      if (managersError) {
        console.error('Erro ao buscar managers:', managersError);
      } else if (managers && managers.length > 0) {
        console.log(`Criando alertas para ${managers.length} gestores...`);

        // Criar notificações para cada gestor
        const notifications = managers.map((manager) => ({
          type: 'sync_failure',
          title: '⚠️ Falha na Sincronização Realtime',
          message: `Detectadas ${tabelasComFalha.length} tabela(s) com problemas de sincronização. Verifique a auditoria interna.`,
          user_id: manager.user_id,
          related_type: 'system',
          priority: 'high',
          metadata: {
            tabelas_com_falha: tabelasComFalha.map((t) => t.tabela),
            total_tabelas: totalTabelas,
            tabelas_ativas: tabelasAtivas,
            data_verificacao: new Date().toISOString(),
          },
          channels: ['in_app', 'email'],
        }));

        const { error: notifError } = await supabase
          .from('b2b_notifications')
          .insert(notifications);

        if (notifError) {
          console.error('Erro ao criar notificações:', notifError);
        } else {
          console.log(`✅ ${notifications.length} notificações criadas com sucesso`);
        }
      }

      // Também podemos enviar email direto (opcional)
      // ... código para enviar email via Resend ou outro serviço
    } else {
      console.log('✅ Todas as tabelas estão sincronizadas corretamente');
    }

    return new Response(
      JSON.stringify({
        success: true,
        timestamp: new Date().toISOString(),
        summary: {
          total_tabelas: totalTabelas,
          tabelas_ativas: tabelasAtivas,
          tabelas_com_falha: tabelasComFalha.length,
        },
        details: results,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Erro na validação de sincronização:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
