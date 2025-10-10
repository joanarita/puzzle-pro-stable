import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ResetStats {
  dummy_data_removed: number;
  old_alerts_removed: number;
  placeholder_missions_removed: number;
  gamification_reset: number;
  tables_affected: string[];
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🔄 Starting system data reset...');

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        auth: {
          persistSession: false,
        },
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    // Verify user is direção
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      console.error('Authentication error:', userError);
      throw new Error('Unauthorized');
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (profileError || profile?.role !== 'direcao') {
      console.error('Authorization error: User is not direção');
      throw new Error('Only direção can reset system data');
    }

    console.log('✅ User authorized as direção');

    const stats: ResetStats = {
      dummy_data_removed: 0,
      old_alerts_removed: 0,
      placeholder_missions_removed: 0,
      gamification_reset: 0,
      tables_affected: []
    };

    // 1. Remove dummy data from b2b_contratos
    console.log('🧹 Removing dummy contracts...');
    const dummyContractKeywords = ['teste', 'test', 'lorem', 'placeholder', 'dummy', 'exemplo'];
    
    for (const keyword of dummyContractKeywords) {
      const { count: deletedContracts } = await supabase
        .from('b2b_contratos')
        .delete({ count: 'exact' })
        .ilike('nome_empresa', `%${keyword}%`);
      
      if (deletedContracts && deletedContracts > 0) {
        stats.dummy_data_removed += deletedContracts;
        console.log(`  Removed ${deletedContracts} contracts with keyword: ${keyword}`);
      }
    }

    if (stats.dummy_data_removed > 0) {
      stats.tables_affected.push('b2b_contratos');
    }

    // 2. Remove dummy data from b2b_parceiros
    console.log('🧹 Removing dummy partners...');
    for (const keyword of dummyContractKeywords) {
      const { count: deletedPartners } = await supabase
        .from('b2b_parceiros')
        .delete({ count: 'exact' })
        .ilike('nome', `%${keyword}%`);
      
      if (deletedPartners && deletedPartners > 0) {
        stats.dummy_data_removed += deletedPartners;
        console.log(`  Removed ${deletedPartners} partners with keyword: ${keyword}`);
      }
    }

    if (stats.dummy_data_removed > 0 && !stats.tables_affected.includes('b2b_parceiros')) {
      stats.tables_affected.push('b2b_parceiros');
    }

    // 3. Remove old alerts (older than 90 days and resolved/dismissed)
    console.log('🧹 Removing old resolved alerts...');
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const { count: deletedAlerts } = await supabase
      .from('alerts')
      .delete({ count: 'exact' })
      .lt('created_at', ninetyDaysAgo.toISOString())
      .in('estado', ['concluido', 'cancelado']);
    
    if (deletedAlerts && deletedAlerts > 0) {
      stats.old_alerts_removed = deletedAlerts;
      stats.tables_affected.push('alerts');
      console.log(`  Removed ${deletedAlerts} old alerts`);
    }

    // 4. Remove placeholder missions
    console.log('🧹 Removing placeholder missions...');
    const missionKeywords = ['lorem', 'placeholder', 'teste', 'exemplo', 'a definir'];
    
    for (const keyword of missionKeywords) {
      const { count: deletedMissions } = await supabase
        .from('missoes_estrategicas')
        .delete({ count: 'exact' })
        .or(`titulo.ilike.%${keyword}%,descricao.ilike.%${keyword}%`);
      
      if (deletedMissions && deletedMissions > 0) {
        stats.placeholder_missions_removed += deletedMissions;
        console.log(`  Removed ${deletedMissions} missions with keyword: ${keyword}`);
      }
    }

    if (stats.placeholder_missions_removed > 0) {
      stats.tables_affected.push('missoes_estrategicas');
    }

    // 5. Remove placeholder campaigns
    console.log('🧹 Removing placeholder campaigns...');
    for (const keyword of missionKeywords) {
      const { count: deletedCampaigns } = await supabase
        .from('campanhas')
        .delete({ count: 'exact' })
        .or(`titulo.ilike.%${keyword}%,descricao.ilike.%${keyword}%`);
      
      if (deletedCampaigns && deletedCampaigns > 0) {
        stats.placeholder_missions_removed += deletedCampaigns;
        console.log(`  Removed ${deletedCampaigns} campaigns with keyword: ${keyword}`);
      }
    }

    if (stats.placeholder_missions_removed > 0 && !stats.tables_affected.includes('campanhas')) {
      stats.tables_affected.push('campanhas');
    }

    // 6. Reset gamification points (optional - commented out for safety)
    // Uncomment only if you really want to zero ALL gamification
    /*
    console.log('🧹 Resetting gamification points...');
    const { count: resetGamification } = await supabase
      .from('user_gamification_stats')
      .update({ 
        total_points: 0, 
        activities_completed: 0,
        current_streak_days: 0 
      }, { count: 'exact' })
      .neq('user_id', '00000000-0000-0000-0000-000000000000'); // Match all users
    
    if (resetGamification && resetGamification > 0) {
      stats.gamification_reset = resetGamification;
      stats.tables_affected.push('user_gamification_stats');
      console.log(`  Reset gamification for ${resetGamification} users`);
    }
    */

    // 7. Clean up old test notifications
    console.log('🧹 Removing old test notifications...');
    const { count: deletedNotifications } = await supabase
      .from('b2b_notifications')
      .delete({ count: 'exact' })
      .lt('created_at', ninetyDaysAgo.toISOString())
      .eq('status', 'dismissed');
    
    if (deletedNotifications && deletedNotifications > 0) {
      stats.old_alerts_removed += deletedNotifications;
      if (!stats.tables_affected.includes('b2b_notifications')) {
        stats.tables_affected.push('b2b_notifications');
      }
      console.log(`  Removed ${deletedNotifications} old notifications`);
    }

    // Log the operation to audit_logs
    console.log('📝 Logging reset operation to audit...');
    await supabase
      .from('audit_logs')
      .insert({
        action: 'system_reset',
        table_name: 'system_wide',
        record_id: user.id,
        user_id: user.id,
        new_value: stats,
        metadata: {
          operation: 'reset_system_data',
          timestamp: new Date().toISOString(),
          performed_by: user.email
        }
      });

    console.log('✅ System reset completed successfully');
    console.log('📊 Stats:', JSON.stringify(stats, null, 2));

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Sistema limpo com sucesso',
        stats,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('❌ Error in reset-system-data:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: error instanceof Error && error.message.includes('Unauthorized') ? 403 : 500,
      }
    );
  }
});
