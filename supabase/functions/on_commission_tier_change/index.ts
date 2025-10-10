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
    user_id: string;
    day: string;
    b2c_contracts: number;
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
    console.log('Commission tier change webhook received:', payload);

    const { record, old_record } = payload;
    const userId = record.user_id;
    const recordDate = new Date(record.day);
    const year = recordDate.getFullYear();
    const month = recordDate.getMonth() + 1;

    console.log(`Processing commission for user ${userId}, year ${year}, month ${month}`);

    // Calcular comissão atual usando a função RPC
    const { data: currentCommission, error: commissionError } = await supabase
      .rpc('calc_current_commission', { 
        p_user: userId, 
        p_year: year, 
        p_month: month 
      });

    if (commissionError) {
      console.error('Error calculating commission:', commissionError);
      throw new Error(`Failed to calculate commission: ${commissionError.message}`);
    }

    console.log(`Current commission: ${currentCommission}€`);

    // Calcular comissão anterior se for UPDATE
    let previousCommission = 0;
    let tierChanged = false;

    if (payload.type === 'UPDATE' && old_record) {
      const { data: prevCommission } = await supabase
        .rpc('calc_current_commission', { 
          p_user: userId, 
          p_year: year, 
          p_month: month 
        });
      
      previousCommission = prevCommission || 0;
      
      // Verificar se mudou de patamar (simplificado - pode ser refinado)
      tierChanged = Math.floor(currentCommission / 100) > Math.floor(previousCommission / 100);
    } else if (payload.type === 'INSERT') {
      // Novo registo, verificar se atingiu patamar mínimo
      tierChanged = currentCommission > 0;
    }

    if (!tierChanged) {
      console.log('No tier change detected');
      return new Response(
        JSON.stringify({ message: 'No tier change' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Tier change detected!');

    // Obter total de contratos do mês
    const { data: monthlyContracts } = await supabase
      .rpc('user_monthly_b2c_contracts', {
        p_user: userId,
        p_year: year,
        p_month: month
      });

    // Notificação de novo patamar
    const { error: notifError } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        scope: 'individual',
        channel: 'app',
        title: 'Novo patamar desbloqueado 🧩',
        message: `Parabéns, acabaste de subir de escalão de comissão! Comissão acumulada: ${currentCommission.toFixed(2)}€ (${monthlyContracts} contratos)`,
        meta: {
          commission: currentCommission,
          contracts: monthlyContracts,
          year,
          month
        }
      });

    if (notifError) {
      console.error('Error creating notification:', notifError);
    }

    // Peça especial dourada
    const { error: puzzleError } = await supabase
      .from('puzzle_pieces')
      .insert({
        user_id: userId,
        source: 'commission',
        source_id: null,
        color: 'gold',
        shape: 'trophy',
        label: `Patamar ${Math.floor(currentCommission / 100)}00€`
      });

    if (puzzleError) {
      console.error('Error creating puzzle piece:', puzzleError);
    }

    console.log('Commission tier change processed successfully');

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Commission tier change processed',
        current_commission: currentCommission,
        contracts: monthlyContracts,
        notification_sent: !notifError,
        puzzle_created: !puzzleError
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error processing commission tier change:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        details: 'Failed to process commission tier change'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});