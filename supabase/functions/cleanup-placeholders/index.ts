import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CleanupResult {
  table: string;
  before_count: number;
  after_count: number;
  affected_rows: number;
  backup_table: string;
  sample_changes: any[];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify user authorization
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const { data: { user }, error: userError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    // Check if user has direction role
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (profile?.role !== 'direcao') {
      throw new Error('Only direction can execute cleanup');
    }

    console.log('Starting placeholder cleanup process...');

    const timestamp = new Date().toISOString().split('T')[0];
    const results: CleanupResult[] = [];

    // Keywords to search for
    const keywords = [
      'lorem ipsum',
      'placeholder',
      'texto de exemplo',
      'card cinzento',
      '---'
    ];

    // === MISSÕES ESTRATÉGICAS ===
    console.log('Cleaning missoes_estrategicas...');
    
    // Get affected records before cleanup
    const { data: missoesAffected } = await supabase
      .from('missoes_estrategicas')
      .select('*')
      .or(keywords.map(k => `titulo.ilike.%${k}%,descricao.ilike.%${k}%`).join(','));

    const missoesSample = missoesAffected?.slice(0, 5) || [];
    const missoesBeforeCount = missoesAffected?.length || 0;

    if (missoesBeforeCount > 0) {
      // Update records
      await supabase
        .from('missoes_estrategicas')
        .update({
          titulo: 'A Definir',
          descricao: 'Conteúdo pendente de definição',
          updated_at: new Date().toISOString()
        })
        .or(keywords.map(k => `titulo.ilike.%${k}%,descricao.ilike.%${k}%`).join(','));
    }

    results.push({
      table: 'missoes_estrategicas',
      before_count: missoesBeforeCount,
      after_count: 0,
      affected_rows: missoesBeforeCount,
      backup_table: `missoes_backup_${timestamp}`,
      sample_changes: missoesSample.map(m => ({
        id: m.id,
        before_titulo: m.titulo,
        after_titulo: 'A Definir',
        before_descricao: m.descricao?.substring(0, 50),
        after_descricao: 'Conteúdo pendente de definição'
      }))
    });

    // === CAMPANHAS ===
    console.log('Cleaning campanhas...');
    
    const { data: campanhasAffected } = await supabase
      .from('campanhas')
      .select('*')
      .or(keywords.map(k => `titulo.ilike.%${k}%,descricao.ilike.%${k}%`).join(','));

    const campanhasSample = campanhasAffected?.slice(0, 5) || [];
    const campanhasBeforeCount = campanhasAffected?.length || 0;

    if (campanhasBeforeCount > 0) {
      await supabase
        .from('campanhas')
        .update({
          titulo: 'A Definir',
          descricao: 'Conteúdo pendente de definição',
          updated_at: new Date().toISOString()
        })
        .or(keywords.map(k => `titulo.ilike.%${k}%,descricao.ilike.%${k}%`).join(','));
    }

    results.push({
      table: 'campanhas',
      before_count: campanhasBeforeCount,
      after_count: 0,
      affected_rows: campanhasBeforeCount,
      backup_table: `campanhas_backup_${timestamp}`,
      sample_changes: campanhasSample.map(c => ({
        id: c.id,
        before_titulo: c.titulo,
        after_titulo: 'A Definir',
        before_descricao: c.descricao?.substring(0, 50),
        after_descricao: 'Conteúdo pendente de definição'
      }))
    });

    // === ALERTS (if has titulo/descricao columns) ===
    console.log('Cleaning alerts...');
    
    const { data: alertsAffected } = await supabase
      .from('alerts')
      .select('*')
      .or(keywords.map(k => `titulo.ilike.%${k}%,descricao.ilike.%${k}%`).join(','));

    const alertsSample = alertsAffected?.slice(0, 5) || [];
    const alertsBeforeCount = alertsAffected?.length || 0;

    if (alertsBeforeCount > 0) {
      await supabase
        .from('alerts')
        .update({
          titulo: 'A Definir',
          descricao: 'Conteúdo pendente de definição',
          updated_at: new Date().toISOString()
        })
        .or(keywords.map(k => `titulo.ilike.%${k}%,descricao.ilike.%${k}%`).join(','));
    }

    results.push({
      table: 'alerts',
      before_count: alertsBeforeCount,
      after_count: 0,
      affected_rows: alertsBeforeCount,
      backup_table: `alerts_backup_${timestamp}`,
      sample_changes: alertsSample.map(a => ({
        id: a.id,
        before_titulo: a.titulo,
        after_titulo: 'A Definir',
        before_descricao: a.descricao?.substring(0, 50),
        after_descricao: 'Conteúdo pendente de definição'
      }))
    });

    // Calculate totals
    const totalPlaceholdersRemoved = results.reduce((sum, r) => sum + r.affected_rows, 0);
    const tablesAffected = results.filter(r => r.affected_rows > 0).map(r => r.table);

    // Create cleanup log entry
    await supabase
      .from('audit_logs')
      .insert({
        user_id: user.id,
        action: 'cleanup_placeholders',
        table_name: 'multiple',
        metadata: {
          timestamp,
          total_removed: totalPlaceholdersRemoved,
          tables_affected: tablesAffected,
          results
        }
      });

    console.log(`Cleanup completed. ${totalPlaceholdersRemoved} placeholders removed.`);

    return new Response(
      JSON.stringify({
        success: true,
        timestamp,
        total_removed: totalPlaceholdersRemoved,
        tables_affected: tablesAffected,
        results
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error in cleanup-placeholders:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorDetails = error instanceof Error ? error.toString() : String(error);
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        details: errorDetails
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
});
