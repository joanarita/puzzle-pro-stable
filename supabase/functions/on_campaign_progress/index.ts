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
    campaign_id: string;
    user_id: string;
    progress_count: number;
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
    console.log('Campaign progress webhook received:', payload);

    const { record } = payload;

    // Verificar se desbloqueou escalão
    const { data: tiers, error: tiersError } = await supabase
      .from('campaign_tiers')
      .select('*')
      .eq('campaign_id', record.campaign_id)
      .order('threshold', { ascending: true });

    if (tiersError) {
      console.error('Error fetching tiers:', tiersError);
      throw new Error(`Failed to fetch campaign tiers: ${tiersError.message}`);
    }

    console.log(`Campaign tiers found: ${tiers?.length || 0}`);

    // Encontrar o escalão mais alto atingido
    const achieved = tiers?.filter(t => record.progress_count >= t.threshold).pop();
    
    if (!achieved) {
      console.log('No milestone achieved yet');
      return new Response(
        JSON.stringify({ message: 'No milestone achieved' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Milestone achieved:', achieved);

    // Buscar nome da campanha
    const { data: campaign } = await supabase
      .from('campaigns')
      .select('name')
      .eq('id', record.campaign_id)
      .single();

    // Notificação coletiva (grupo Telegram)
    const { error: notifError } = await supabase
      .from('notifications')
      .insert({
        scope: 'group',
        channel: 'telegram',
        title: 'Campanha coletiva 🚀',
        message: `A equipa atingiu o escalão de ${achieved.threshold} contratos na campanha "${campaign?.name}"! Prémio: ${achieved.reward_eur}€`,
        meta: {
          campaign_id: record.campaign_id,
          threshold: achieved.threshold,
          reward: achieved.reward_eur
        }
      });

    if (notifError) {
      console.error('Error creating group notification:', notifError);
    }

    // Criar peças do puzzle para todos os participantes
    const { data: participants, error: participantsError } = await supabase
      .from('campaign_participation')
      .select('user_id')
      .eq('campaign_id', record.campaign_id);

    if (participantsError) {
      console.error('Error fetching participants:', participantsError);
    }

    let puzzleCreated = false;
    if (participants && participants.length > 0) {
      const puzzleRows = participants.map(p => ({
        user_id: p.user_id,
        source: 'campaign',
        source_id: record.campaign_id,
        color: 'blue',
        shape: 'star',
        label: `Campanha ${achieved.threshold}`
      }));

      const { error: puzzleError } = await supabase
        .from('puzzle_pieces')
        .insert(puzzleRows);

      if (puzzleError) {
        console.error('Error creating puzzle pieces:', puzzleError);
      } else {
        puzzleCreated = true;
        console.log(`Created ${puzzleRows.length} puzzle pieces`);
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Campaign milestone processed',
        milestone: achieved.threshold,
        reward: achieved.reward_eur,
        notification_sent: !notifError,
        puzzle_pieces_created: puzzleCreated
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error processing campaign progress:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        details: 'Failed to process campaign progress'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});