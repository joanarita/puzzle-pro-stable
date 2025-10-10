import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface TestDataRequest {
  scenario: 'patamar_0' | 'patamar_1' | 'patamar_2' | 'patamar_3' | 'patamar_4' | 'patamar_5';
  clearExisting?: boolean;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

    if (userError || !user) {
      throw new Error("Não autenticado");
    }

    const { scenario, clearExisting = true }: TestDataRequest = await req.json();

    // Limpar dados existentes se solicitado
    if (clearExisting) {
      console.log("🧹 Limpando dados de teste existentes...");
      
      // Limpar daily_production B2C do mês atual
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      
      await supabaseClient
        .from("daily_production")
        .delete()
        .eq("user_id", user.id)
        .gte("day", `${year}-${month.toString().padStart(2, '0')}-01`)
        .lt("day", `${year}-${(month + 1).toString().padStart(2, '0')}-01`);

      // Limpar puzzle pieces
      await supabaseClient
        .from("puzzle_pieces")
        .delete()
        .eq("user_id", user.id);

      // Limpar histórico de missões
      await supabaseClient
        .from("mission_history")
        .delete()
        .eq("user_id", user.id);
    }

    const contractsToCreate: Record<string, number> = {
      'patamar_0': 54,  // Abaixo do mínimo
      'patamar_1': 64,  // Patamar 1: 55-64 contratos
      'patamar_2': 75,  // Patamar 2: 65-84 contratos
      'patamar_3': 90,  // Patamar 3: 85-104 contratos
      'patamar_4': 120, // Patamar 4: 105-154 contratos
      'patamar_5': 160, // Patamar 5: ≥155 contratos
    };

    const numContracts = contractsToCreate[scenario];
    console.log(`📊 Criando ${numContracts} contratos para cenário: ${scenario}`);

    // Criar produção diária distribuída ao longo do mês
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const daysInMonth = 28; // Usar 28 dias para segurança
    
    // Distribuir contratos pelos dias do mês
    const contractsPerDay: Record<string, number> = {};
    for (let i = 0; i < numContracts; i++) {
      const day = Math.floor(Math.random() * daysInMonth) + 1;
      const dayStr = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
      contractsPerDay[dayStr] = (contractsPerDay[dayStr] || 0) + 1;
    }
    
    // Criar registos de daily_production
    const productionRecords = Object.entries(contractsPerDay).map(([day, count]) => ({
      user_id: user.id,
      day: day,
      b2c_contracts: count,
    }));

    const { error: productionError } = await supabaseClient
      .from("daily_production")
      .insert(productionRecords);

    if (productionError) {
      console.error("Erro ao criar produção diária:", productionError);
      throw productionError;
    }

    console.log(`✅ ${numContracts} contratos distribuídos em ${productionRecords.length} dias`);

    // Criar missões de teste
    console.log("🎯 Criando missões de teste...");
    
    const missions = [
      {
        title: "Missão Teste: Vender 5 contratos",
        description: "Completa 5 vendas este mês para desbloquear uma peça",
        type: "venda",
        segment: "b2c",
        reward_eur: 50,
        reward_points: 100,
        start_date: new Date().toISOString(),
        end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'ativa',
      },
      {
        title: "Missão Teste: Prospectar 10 clientes",
        description: "Adiciona 10 novos contactos à tua rede MGM",
        type: "prospeccao",
        segment: "b2c",
        reward_eur: 30,
        reward_points: 80,
        start_date: new Date().toISOString(),
        end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'ativa',
      },
      {
        title: "Missão Teste: Fidelização",
        description: "Faz follow-up com 5 clientes antigos",
        type: "followup",
        segment: "b2c",
        reward_eur: 25,
        reward_points: 60,
        start_date: new Date().toISOString(),
        end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'ativa',
      }
    ];

    const { data: createdMissions, error: missionsError } = await supabaseClient
      .from("missions")
      .insert(missions)
      .select();

    if (missionsError) {
      console.error("Erro ao criar missões:", missionsError);
    } else {
      console.log(`✅ ${createdMissions?.length} missões criadas`);
    }

    // Criar campanha de teste
    console.log("🏆 Criando campanha de teste...");
    
    const campaign = {
      name: "Campanha Teste: Meta Coletiva",
      description: "Todos juntos vendem 100 contratos este mês!",
      target_total: 100,
      current_progress: Math.floor(numContracts * 0.7), // 70% do progresso
      reward_total_eur: 500,
      starts_at: new Date().toISOString(),
      ends_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'ativa',
    };

    const { data: createdCampaign, error: campaignError } = await supabaseClient
      .from("campaigns")
      .insert(campaign)
      .select()
      .single();

    if (campaignError) {
      console.error("Erro ao criar campanha:", campaignError);
    } else {
      console.log("✅ Campanha criada com sucesso");

      // Criar participação na campanha
      await supabaseClient
        .from("campaign_participation")
        .insert({
          user_id: user.id,
          campaign_id: createdCampaign.id,
          contribution_count: Math.floor(numContracts * 0.3),
          estimated_reward_eur: 50,
        });
    }

    // Criar algumas peças de puzzle desbloqueadas por missões
    console.log("🧩 Desbloqueando peças do puzzle...");
    
    if (createdMissions && createdMissions.length > 0) {
      // Completar primeira missão e desbloquear peça
      const firstMission = createdMissions[0];
      
      await supabaseClient
        .from("mission_history")
        .insert({
          user_id: user.id,
          mission_id: firstMission.id,
          mission_title: firstMission.title,
          mission_type: firstMission.type,
          segment: firstMission.segment,
          reward_eur: firstMission.reward_eur,
          reward_points: firstMission.reward_points,
          completed_at: new Date().toISOString(),
        });

      // Desbloquear peça via RPC
      await supabaseClient.rpc('unlock_puzzle_piece', {
        p_user_id: user.id,
        p_source: 'mission',
        p_source_id: firstMission.id
      });

      console.log("✅ Primeira missão completada e peça desbloqueada");
    }

    // Calcular comissão esperada com modelo cumulativo
    const { data: commission } = await supabaseClient.rpc("calc_comercial_commission_cumulative", {
      p_num_contracts: numContracts,
    });

    // Calcular partilha se aplicável (a partir de 64 contratos)
    let shareMargin = 0;
    let sharePayout = 0;
    if (numContracts > 64) {
      const extraContracts = numContracts - 64;
      if (numContracts <= 103) {
        shareMargin = extraContracts * 40;
      } else {
        const tier1Extra = 103 - 64;
        const tier2Extra = numContracts - 103;
        shareMargin = (tier1Extra * 40) + (tier2Extra * 50);
      }
      sharePayout = shareMargin * 0.25; // 25% base
    }

    const summary = {
      scenario,
      contracts_created: numContracts,
      commission_calculated: commission,
      share_margin: shareMargin,
      share_payout: sharePayout,
      total_payout: (commission || 0) + sharePayout,
      missions_created: createdMissions?.length || 0,
      campaign_created: !!createdCampaign,
      puzzle_pieces_unlocked: 1,
      message: "✅ Dados de teste criados com sucesso! Refresca a página para ver os resultados.",
    };

    console.log("📊 Resumo:", summary);

    return new Response(
      JSON.stringify(summary),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );

  } catch (error) {
    console.error("Erro ao criar dados de teste:", error);
    const errorMessage = error instanceof Error ? error.message : "Erro desconhecido";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});
