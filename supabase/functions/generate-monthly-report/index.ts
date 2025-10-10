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
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { periodo, tipo, loja_id } = await req.json();
    
    console.log('Generating report:', { periodo, tipo, loja_id });

    // Get the previous month if no period specified
    const targetPeriod = periodo || new Date(new Date().setMonth(new Date().getMonth() - 1));
    const firstDayOfMonth = new Date(targetPeriod);
    firstDayOfMonth.setDate(1);
    firstDayOfMonth.setHours(0, 0, 0, 0);
    
    const lastDayOfMonth = new Date(firstDayOfMonth);
    lastDayOfMonth.setMonth(lastDayOfMonth.getMonth() + 1);
    lastDayOfMonth.setDate(0);
    lastDayOfMonth.setHours(23, 59, 59, 999);

    // Collect data for report
    const reportData: any = {
      periodo: firstDayOfMonth.toISOString().split('T')[0],
      tipo,
      loja_id,
    };

    // 1. Get contracts data
    const { data: contratos } = await supabaseClient
      .from('contratos')
      .select('*')
      .gte('data_registo', firstDayOfMonth.toISOString())
      .lte('data_registo', lastDayOfMonth.toISOString());

    // 2. Get B2B contracts
    const { data: b2bContratos } = await supabaseClient
      .from('b2b_contratos')
      .select('*')
      .gte('created_at', firstDayOfMonth.toISOString())
      .lte('created_at', lastDayOfMonth.toISOString());

    // 3. Get MGM data
    const { data: mgmData } = await supabaseClient
      .from('rede_mgm')
      .select('*')
      .gte('created_at', firstDayOfMonth.toISOString())
      .lte('created_at', lastDayOfMonth.toISOString());

    // 4. Get Premium Club members
    const { data: premiumMembers } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('clube_premium', true)
      .eq('estado', 'ativo');

    // 5. Get conquistas/achievements
    const { data: conquistas } = await supabaseClient
      .from('conquistas')
      .select('*')
      .gte('data_conquista', firstDayOfMonth.toISOString())
      .lte('data_conquista', lastDayOfMonth.toISOString());

    // Calculate metrics
    reportData.resumo_global = {
      total_contratos: (contratos?.length || 0) + (b2bContratos?.length || 0),
      contratos_b2c: contratos?.length || 0,
      contratos_b2b: b2bContratos?.length || 0,
      rede_mgm: mgmData?.length || 0,
    };

    reportData.clube_premium = {
      total_membros: premiumMembers?.length || 0,
      distribuicao: premiumMembers?.reduce((acc: any, m: any) => {
        const pct = m.percentagem_premium || 0.25;
        if (pct >= 0.35) acc.nivel_35++;
        else if (pct >= 0.30) acc.nivel_30++;
        else acc.nivel_25++;
        return acc;
      }, { nivel_25: 0, nivel_30: 0, nivel_35: 0 }),
    };

    reportData.conquistas = conquistas?.length || 0;

    // Generate HTML content for the report
    const htmlContent = generateReportHTML(reportData);

    // For now, we'll store the HTML content as metadata
    // In production, you'd generate actual PDF/Excel files here
    const { data: savedReport, error: saveError } = await supabaseClient
      .from('relatorios_mensais')
      .insert({
        periodo: reportData.periodo,
        tipo,
        loja_id,
        metadata: reportData,
        generated_by: null, // System generated
      })
      .select()
      .single();

    if (saveError) throw saveError;

    // TODO: Send email notification using Resend when package is available
    // For now, just log success
    console.log('Report generated successfully. Email notifications disabled temporarily.');
    
    // Get recipients for logging
    let recipients: string[] = [];
    if (tipo === 'direcao') {
      const { data: direcaoUsers } = await supabaseClient
        .from('profiles')
        .select('email')
        .eq('role', 'direcao')
        .eq('estado', 'ativo');
      recipients = direcaoUsers?.map((u: any) => u.email).filter(Boolean) || [];
    } else if (tipo === 'coordenacao') {
      const { data: coordUsers } = await supabaseClient
        .from('profiles')
        .select('email')
        .eq('role', 'coordenacao')
        .eq('estado', 'ativo');
      recipients = coordUsers?.map((u: any) => u.email).filter(Boolean) || [];
    }

    // Update with recipients info
    await supabaseClient
      .from('relatorios_mensais')
      .update({ recipients: recipients })
      .eq('id', savedReport.id);

    console.log('Report generated successfully:', savedReport.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        report: savedReport,
        recipients: recipients.length 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error: any) {
    console.error('Error generating report:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});

function generateReportHTML(data: any): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Relatório Mensal</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; }
        h1 { color: #2563eb; }
        .section { margin: 30px 0; }
        .metric { display: inline-block; margin: 10px 20px; }
        .metric-value { font-size: 2em; font-weight: bold; color: #059669; }
      </style>
    </head>
    <body>
      <h1>Relatório Mensal - ${new Date(data.periodo).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })}</h1>
      
      <div class="section">
        <h2>Resumo Global</h2>
        <div class="metric">
          <div class="metric-value">${data.resumo_global.total_contratos}</div>
          <div>Total Contratos</div>
        </div>
        <div class="metric">
          <div class="metric-value">${data.clube_premium.total_membros}</div>
          <div>Membros Premium</div>
        </div>
      </div>
    </body>
    </html>
  `;
}