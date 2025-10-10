import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface Database {
  public: {
    Tables: {
      b2b_simulacoes: {
        Row: {
          id: string
          kam_id: string
          created_by: string
          created_at: string
          status: string
          followup_activity_id: string | null
          consumo_mensal_kwh: number
          duracao_meses: number
          cma_kwh: number
        }
      }
      b2b_activities: {
        Row: {
          id: string
          title: string
          description: string
          status: string
          assigned_to: string
          created_by: string
          deal_id: string
          deal_type: string
          activity_type: string
          due_date: string
          auto_generated: boolean
        }
      }
      profiles: {
        Row: {
          id: string
          user_id: string
          nome: string
          email: string
          role: string
        }
      }
    }
    Functions: {
      generate_followup_from_simulation: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
  }
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient<Database>(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    console.log('Starting simulation follow-up processing...')

    // Call the database function to process follow-ups
    const { error: processError } = await supabaseClient
      .rpc('generate_followup_from_simulation')

    if (processError) {
      console.error('Error processing simulation followups:', processError)
      throw processError
    }

    // Get stats for logging
    const { data: stats } = await supabaseClient
      .rpc('get_simulation_followup_stats')

    console.log('Simulation follow-up processing completed successfully')
    console.log('Current stats:', stats)

    // Send notification to KAMs with new follow-ups (if any created)
    const { data: newFollowups } = await supabaseClient
      .from('b2b_activities')
      .select(`
        id,
        title,
        description,
        assigned_to,
        deal_id,
        due_date,
        profiles!assigned_to (
          nome,
          email
        )
      `)
      .eq('activity_type', 'followup_simulacao')
      .eq('status', 'pendente')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // Last 24 hours

    if (newFollowups && newFollowups.length > 0) {
      console.log(`Found ${newFollowups.length} new simulation follow-ups to notify`)
      
      // Group by assigned KAM
      const kamGroups = newFollowups.reduce((groups, activity) => {
        const kamId = activity.assigned_to
        if (!groups[kamId]) {
          groups[kamId] = []
        }
        groups[kamId].push(activity)
        return groups
      }, {} as Record<string, any[]>)

      // Send notifications to each KAM
      for (const [kamId, activities] of Object.entries(kamGroups)) {
        try {
          await supabaseClient
            .from('b2b_notifications')
            .insert({
              type: 'simulation_followup',
              title: `${activities.length} Nova${activities.length > 1 ? 's' : ''} Atividade${activities.length > 1 ? 's' : ''} de Simulação`,
              message: `Foi${activities.length > 1 ? 'ram' : ''} criada${activities.length > 1 ? 's' : ''} ${activities.length} atividade${activities.length > 1 ? 's' : ''} automática${activities.length > 1 ? 's' : ''} para acompanhamento de simulações B2B.`,
              user_id: kamId,
              priority: 'normal',
              channels: ['in_app'],
              metadata: {
                simulation_count: activities.length,
                activities: activities.map(a => ({
                  id: a.id,
                  simulation_id: a.deal_id,
                  due_date: a.due_date
                }))
              }
            })

          console.log(`Notification sent to KAM ${kamId} for ${activities.length} activities`)
        } catch (notificationError) {
          console.error(`Error sending notification to KAM ${kamId}:`, notificationError)
        }
      }
    }

    const response = {
      success: true,
      message: 'Simulation follow-ups processed successfully',
      new_followups_created: newFollowups?.length || 0,
      stats: stats
    }

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    console.error('Error in process-simulation-followups function:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error', 
        details: errorMessage 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})