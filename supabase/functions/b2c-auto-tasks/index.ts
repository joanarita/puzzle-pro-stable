import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        auth: {
          persistSession: false,
        },
      }
    );

    console.log('Starting B2C task automation...');

    // 1. Check for expired tasks without follow-up
    const { data: expiredTasks, error: expiredError } = await supabaseClient
      .from('b2c_tasks')
      .select('*, rede_mgm!inner(nome, comercial_id)')
      .eq('status', 'pendente')
      .lt('prazo', new Date().toISOString());

    if (expiredError) {
      console.error('Error fetching expired tasks:', expiredError);
    } else if (expiredTasks && expiredTasks.length > 0) {
      console.log(`Found ${expiredTasks.length} expired tasks`);

      for (const task of expiredTasks) {
        // Mark as failed
        await supabaseClient
          .from('b2c_tasks')
          .update({ status: 'falhada', updated_at: new Date().toISOString() })
          .eq('id', task.id);

        // Create follow-up task
        await supabaseClient
          .from('b2c_tasks')
          .insert({
            contacto_id: task.contacto_id,
            comercial_id: task.comercial_id,
            descricao: `Follow-up urgente: ${task.rede_mgm.nome}`,
            tipo: 'follow_up',
            prazo: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24h from now
            auto_generated: true,
          });

        console.log(`Created follow-up for expired task: ${task.id}`);
      }
    }

    // 2. Check for contacts without recent activity (>7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    
    const { data: inactiveContacts, error: inactiveError } = await supabaseClient
      .from('rede_mgm')
      .select('id, nome, comercial_id, updated_at')
      .eq('estado', 'em_contacto')
      .lt('updated_at', sevenDaysAgo.toISOString());

    if (inactiveError) {
      console.error('Error fetching inactive contacts:', inactiveError);
    } else if (inactiveContacts && inactiveContacts.length > 0) {
      console.log(`Found ${inactiveContacts.length} inactive contacts`);

      for (const contact of inactiveContacts) {
        // Check if there's already a pending task for this contact
        const { data: existingTasks } = await supabaseClient
          .from('b2c_tasks')
          .select('id')
          .eq('contacto_id', contact.id)
          .eq('status', 'pendente');

        if (!existingTasks || existingTasks.length === 0) {
          // Create reactivation task
          await supabaseClient
            .from('b2c_tasks')
            .insert({
              contacto_id: contact.id,
              comercial_id: contact.comercial_id,
              descricao: `Reativar contacto: ${contact.nome} (sem atividade >7 dias)`,
              tipo: 'follow_up',
              prazo: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(), // 48h from now
              auto_generated: true,
            });

          console.log(`Created reactivation task for: ${contact.nome}`);
        }
      }
    }

    // 3. Send summary statistics
    const { data: taskStats } = await supabaseClient
      .from('b2c_task_analytics')
      .select('*');

    return new Response(
      JSON.stringify({
        success: true,
        processed: {
          expired_tasks: expiredTasks?.length || 0,
          inactive_contacts: inactiveContacts?.length || 0,
        },
        task_stats: taskStats,
        timestamp: new Date().toISOString(),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in b2c-auto-tasks:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
