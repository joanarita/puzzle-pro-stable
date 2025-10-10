import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WebhookPayload {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  record: {
    id: string;
    mission_id: string;
    user_id: string;
    status: string;
    reward_awarded_eur: number;
  };
  old_record: any;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const payload: WebhookPayload = await req.json();
    console.log('Mission completed webhook received:', payload);

    const { record } = payload;

    // Só dispara quando status = approved
    if (record.status !== 'approved') {
      console.log('Mission not approved yet, skipping');
      return new Response(
        JSON.stringify({ message: 'No action needed' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Buscar dados da missão
    const { data: mission, error: missionError } = await supabase
      .from('missions')
      .select('title, reward_eur')
      .eq('id', record.mission_id)
      .single();

    if (missionError) {
      console.error('Error fetching mission:', missionError);
      throw new Error(`Failed to fetch mission: ${missionError.message}`);
    }

    console.log('Mission found:', mission);

    // Criar notificação individual
    const { error: notifError } = await supabase
      .from('notifications')
      .insert({
        user_id: record.user_id,
        scope: 'individual',
        channel: 'app',
        title: 'Missão concluída 🎯',
        message: `Concluíste a missão: ${mission.title}. Ganhaste ${mission.reward_eur}€!`,
        meta: {
          mission_id: record.mission_id,
          reward: mission.reward_eur
        }
      });

    if (notifError) {
      console.error('Error creating notification:', notifError);
    }

    // Criar peça do puzzle
    const { error: puzzleError } = await supabase
      .from('puzzle_pieces')
      .insert({
        user_id: record.user_id,
        source: 'mission',
        source_id: record.mission_id,
        color: 'green',
        shape: 'piece',
        label: mission.title
      });

    if (puzzleError) {
      console.error('Error creating puzzle piece:', puzzleError);
    }

    console.log('Mission completion processed successfully');

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Mission completion processed',
        notification_sent: !notifError,
        puzzle_created: !puzzleError
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error processing mission completion:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        details: 'Failed to process mission completion'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});