import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

// Initialize Supabase client
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const openAIApiKey = Deno.env.get('OPENAI_API_KEY')!;

const supabase = createClient(supabaseUrl, supabaseKey);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Activity {
  id: string;
  deal_id: string;
  deal_type: string;
  title: string;
  due_date: string;
  status: string;
  created_by: string;
}

interface AlertData {
  activity_id: string;
  alert_type: 'expira_hoje' | 'atrasada' | 'a_vencer';
  kam_id: string;
}

async function generateAISuggestion(alertType: string, activityTitle: string): Promise<string> {
  try {
    const prompts = {
      atrasada: `Atividade "${activityTitle}" está atrasada. Gerar mensagem motivacional curta para KAM retomar urgentemente.`,
      expira_hoje: `Atividade "${activityTitle}" expira hoje. Gerar mensagem de urgência motivacional para KAM finalizar hoje.`,
      a_vencer: `Atividade "${activityTitle}" vence em breve. Gerar mensagem preventiva motivacional para KAM se preparar.`
    };

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-nano-2025-08-07',
        messages: [
          {
            role: 'system',
            content: 'És um coach comercial experiente. Gera mensagens motivacionais curtas (máximo 100 palavras) para vendedores KAM sobre gestão de atividades do pipeline. Tom profissional mas encorajador.'
          },
          {
            role: 'user',
            content: prompts[alertType as keyof typeof prompts] || prompts.a_vencer
          }
        ],
        max_completion_tokens: 150
      }),
    });

    if (!response.ok) {
      console.error('OpenAI API error:', await response.text());
      return getDefaultMessage(alertType);
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || getDefaultMessage(alertType);
  } catch (error) {
    console.error('Error generating AI suggestion:', error);
    return getDefaultMessage(alertType);
  }
}

function getDefaultMessage(alertType: string): string {
  const defaultMessages = {
    atrasada: "Atenção, esta atividade já ultrapassou o prazo. Recomendo priorizar este contacto antes de avançar para novas prospeções.",
    expira_hoje: "Esta atividade expira hoje. É crítico finalizar para não comprometer o pipeline.",
    a_vencer: "Prepare-se, esta atividade vence em breve. Antecipar a ação pode melhorar a taxa de fecho."
  };
  
  return defaultMessages[alertType as keyof typeof defaultMessages] || defaultMessages.a_vencer;
}

async function processActivityAlerts(): Promise<number> {
  console.log('Starting activity alerts processing...');
  
  const today = new Date().toISOString().split('T')[0];
  const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  
  // Fetch all pending and in-progress activities
  const { data: activities, error: activitiesError } = await supabase
    .from('b2b_activities')
    .select('*')
    .in('status', ['pendente', 'em_andamento']);

  if (activitiesError) {
    console.error('Error fetching activities:', activitiesError);
    throw activitiesError;
  }

  console.log(`Found ${activities?.length || 0} activities to check`);

  let alertsCreated = 0;
  const alertsToCreate: AlertData[] = [];

  for (const activity of activities || []) {
    const dueDate = activity.due_date;
    
    // Determine alert type
    let alertType: 'expira_hoje' | 'atrasada' | 'a_vencer' | null = null;
    
    if (dueDate < today && activity.status !== 'concluida') {
      alertType = 'atrasada';
    } else if (dueDate === today) {
      alertType = 'expira_hoje';
    } else if (dueDate <= threeDaysFromNow && dueDate > today) {
      alertType = 'a_vencer';
    }

    if (alertType) {
      // Check if alert already exists
      const { data: existingAlert } = await supabase
        .from('b2b_activity_alerts')
        .select('id')
        .eq('activity_id', activity.id)
        .eq('alert_type', alertType)
        .is('resolved_at', null)
        .single();

      if (!existingAlert) {
        alertsToCreate.push({
          activity_id: activity.id,
          alert_type: alertType,
          kam_id: activity.created_by
        });
      }
    }
  }

  // Batch create alerts
  if (alertsToCreate.length > 0) {
    const { error: alertsError } = await supabase
      .from('b2b_activity_alerts')
      .insert(alertsToCreate);

    if (alertsError) {
      console.error('Error creating alerts:', alertsError);
      throw alertsError;
    }

    alertsCreated = alertsToCreate.length;
    console.log(`Created ${alertsCreated} new activity alerts`);
  }

  // Generate AI suggestions for new alerts (optional enhancement)
  if (alertsCreated > 0) {
    console.log('Generating AI suggestions for new alerts...');
    for (const alertData of alertsToCreate) {
      const activity = activities?.find(a => a.id === alertData.activity_id);
      if (activity) {
        try {
          const suggestion = await generateAISuggestion(alertData.alert_type, activity.title);
          console.log(`AI suggestion for ${alertData.alert_type}: ${suggestion.substring(0, 50)}...`);
        } catch (error) {
          console.error('Error generating AI suggestion:', error);
        }
      }
    }
  }

  return alertsCreated;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Processing activity alerts...');
    const alertsCreated = await processActivityAlerts();
    
    const result = {
      success: true,
      alertsCreated,
      processedAt: new Date().toISOString()
    };

    console.log('Activity alerts processing completed:', result);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in process-activity-alerts function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return new Response(JSON.stringify({ 
      error: errorMessage,
      success: false 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});