import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface HighMarginAlertRequest {
  partner_margin: number;
  total_commission: number;
  consumo_mensal_kwh: number;
  duracao_meses: number;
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

    const { partner_margin, total_commission, consumo_mensal_kwh, duracao_meses }: HighMarginAlertRequest = await req.json();

    // Get current user info
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      throw new Error("User not authenticated");
    }

    // Get user profile info
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('nome')
      .eq('user_id', user.id)
      .single();

    if (profileError) {
      throw new Error("Could not fetch user profile");
    }

    // Get coordination users
    const { data: coordinationUsers, error: coordError } = await supabaseClient
      .from('profiles')
      .select('user_id, nome, email')
      .eq('role', 'coordenacao')
      .eq('estado', 'ativo');

    if (coordError) {
      throw new Error("Could not fetch coordination users");
    }

    // Create notifications for coordination users
    const notifications = coordinationUsers.map(coord => ({
      user_id: coord.user_id,
      type: 'high_margin_alert',
      title: 'Margem Elevada de Parceiro',
      message: `O KAM ${profile.nome} atribuiu uma margem de ${partner_margin}% a um parceiro (Comissão: €${total_commission.toLocaleString()}). Rever estratégia de partilha.`,
      priority: 'alta',
      channels: ['in_app', 'email'],
      metadata: {
        kam_user_id: user.id,
        kam_nome: profile.nome,
        partner_margin,
        total_commission,
        consumo_mensal_kwh,
        duracao_meses
      }
    }));

    // Insert notifications
    const { error: notificationError } = await supabaseClient
      .from('b2b_notifications')
      .insert(notifications);

    if (notificationError) {
      throw notificationError;
    }

    console.log(`High margin alert sent to ${coordinationUsers.length} coordination users`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Alert sent to ${coordinationUsers.length} coordination users` 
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
    console.error("Error in send-high-margin-alert function:", error);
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