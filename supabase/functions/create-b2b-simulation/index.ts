import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface CreateSimulationRequest {
  consumo_mensal_kwh: number;
  duracao_meses: number;
  valores_k: number[];
  scenarios_tested?: any[];
  has_partner?: boolean;
  partner_margin?: number;
  partner_value?: number;
  kam_value?: number;
  total_commission?: number;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        auth: {
          persistSession: false,
        },
      }
    );

    // Get the authorization header
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      supabaseClient.auth.setSession({
        access_token: authHeader.replace("Bearer ", ""),
        refresh_token: "",
      });
    }

    const {
      consumo_mensal_kwh,
      duracao_meses,
      valores_k,
      scenarios_tested,
      has_partner,
      partner_margin,
      partner_value,
      kam_value,
      total_commission,
    }: CreateSimulationRequest = await req.json();

    // Get current user
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      throw new Error("User not authenticated");
    }

    // Calculate CMA
    const cma_kwh = consumo_mensal_kwh * duracao_meses;

    // Get active T parameters
    const { data: tParametros, error: tError } = await supabaseClient
      .from('b2b_parametros_t')
      .select('id, versao')
      .eq('ativo', true)
      .order('created_at', { ascending: false })
      .limit(1);

    if (tError) {
      console.warn('Could not fetch T parameters:', tError);
    }

    // Create simulation record
    const simulationData = {
      kam_id: user.id,
      consumo_mensal_kwh,
      duracao_meses,
      cma_kwh,
      valores_k,
      resultados: {
        selected_k: valores_k[0],
        total_commission,
        commission_distribution: {
          has_partner,
          partner_margin,
          partner_value,
          kam_value,
        },
        scenarios_tested: scenarios_tested || [],
        t_parametros_version: tParametros?.[0]?.versao || 'unknown',
      },
      t_parametros_id: tParametros?.[0]?.id || null,
    };

    const { data: simulation, error: simulationError } = await supabaseClient
      .from('b2b_simulacoes')
      .insert([simulationData])
      .select()
      .single();

    if (simulationError) {
      throw simulationError;
    }

    console.log('B2B simulation created with scenarios:', {
      simulation_id: simulation.id,
      scenarios_count: scenarios_tested?.length || 0,
      has_multiple_scenarios: scenarios_tested && scenarios_tested.length > 1,
    });

    return new Response(
      JSON.stringify({
        success: true,
        simulation_id: simulation.id,
        scenarios_tested: scenarios_tested?.length || 0,
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );
  } catch (error: any) {
    console.error("Error in create-b2b-simulation function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);