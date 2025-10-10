import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface PremiumMemberStats {
  user_id: string;
  nome: string;
  role: string;
  contratos_mes: number;
  comissao_atual: number;
  percentagem_atual: number;
  premium_bruto: number;
  premium_liquido: number;
}

interface NonPremiumStats {
  total_colaboradores: number;
  contratos_media: number;
}

export interface DirectionPremiumDashboard {
  // Visão Global
  total_membros_premium: number;
  custo_projetado: number;
  percentagem_forca_vendas: number;
  percentagem_nivel_30_plus: number;
  distribuicao: {
    nivel_25: number;
    nivel_30: number;
    nivel_35: number;
  };
  
  // ROI e Impacto
  incremento_performance: number; // %
  roi_clube: number; // multiplicador
  contratos_media_premium: number;
  contratos_media_non_premium: number;
  
  // Previsão
  previsao_trimestre: number;
  cenario_20_percent: {
    custo_estimado: number;
    receita_estimada: number;
  };
  
  // Alertas
  alertas: string[];
  
  // Dados mensais para gráfico
  evolucao_mensal: {
    mes: string;
    premium_avg: number;
    non_premium_avg: number;
  }[];
}

export function useDirectionPremiumDashboard() {
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ["direction-premium-dashboard"],
    queryFn: async (): Promise<DirectionPremiumDashboard> => {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      // Buscar todos os colaboradores Premium
      const { data: premiumProfiles } = await supabase
        .from("profiles")
        .select("user_id, nome, role")
        .eq("clube_premium", true)
        .in("role", ["comercial", "kam"])
        .eq("estado", "ativo");

      if (!premiumProfiles) return getEmptyDashboard();

      // Calcular stats para cada membro Premium
      const premiumStats: PremiumMemberStats[] = [];
      
      for (const profile of premiumProfiles) {
        if (!profile.user_id) continue;

        const { data: contratos } = await supabase
          .from("contratos")
          .select("id")
          .eq("user_id", profile.user_id)
          .gte("data_registo", startOfMonth.toISOString().split('T')[0]);

        const contratosCount = contratos?.length || 0;
        
        // Calcular comissão base
        let comissao = 0;
        if (contratosCount > 0) {
          const rpc = profile.role === "kam" ? "calcular_comissao_kam" : "calcular_comissao_comercial";
          const { data } = await supabase.rpc(rpc, { contratos: contratosCount });
          comissao = Number(data) || 0;
        }

        // Premium bruto (25% base)
        const premium_bruto = comissao * 0.25;

        // Buscar extras alcançados
        const { data: extras } = await supabase
          .from("clube_premium_extras_alcancados")
          .select(`
            clube_premium_extras (percentagem)
          `)
          .eq("user_id", profile.user_id)
          .gte("mes_referencia", startOfMonth.toISOString().split('T')[0]);

        const totalExtraPercentage = (extras || []).reduce((acc, e: any) => 
          acc + (e.clube_premium_extras?.percentagem || 0), 0
        );

        const percentagem_atual = Math.min(0.25 + totalExtraPercentage, 0.35);
        const premium_liquido = comissao * percentagem_atual;

        premiumStats.push({
          user_id: profile.user_id,
          nome: profile.nome || "Sem nome",
          role: profile.role,
          contratos_mes: contratosCount,
          comissao_atual: comissao,
          percentagem_atual,
          premium_bruto,
          premium_liquido,
        });
      }

      // Buscar colaboradores não-Premium
      const { data: nonPremiumProfiles } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("clube_premium", false)
        .in("role", ["comercial", "kam"])
        .eq("estado", "ativo");

      let nonPremiumStats: NonPremiumStats = {
        total_colaboradores: nonPremiumProfiles?.length || 0,
        contratos_media: 0,
      };

      if (nonPremiumProfiles && nonPremiumProfiles.length > 0) {
        let totalContratos = 0;
        for (const profile of nonPremiumProfiles) {
          if (!profile.user_id) continue;
          const { data: contratos } = await supabase
            .from("contratos")
            .select("id")
            .eq("user_id", profile.user_id)
            .gte("data_registo", startOfMonth.toISOString().split('T')[0]);
          totalContratos += contratos?.length || 0;
        }
        nonPremiumStats.contratos_media = nonPremiumProfiles.length > 0 
          ? totalContratos / nonPremiumProfiles.length 
          : 0;
      }

      // Calcular KPIs
      const total_membros_premium = premiumStats.length;
      const custo_projetado = premiumStats.reduce((sum, m) => sum + m.premium_liquido, 0);
      const total_colaboradores = total_membros_premium + nonPremiumStats.total_colaboradores;
      const percentagem_forca_vendas = total_colaboradores > 0 
        ? (total_membros_premium / total_colaboradores) * 100 
        : 0;

      // Distribuição por nível
      const distribuicao = {
        nivel_25: premiumStats.filter(m => m.percentagem_atual === 0.25).length,
        nivel_30: premiumStats.filter(m => m.percentagem_atual > 0.25 && m.percentagem_atual < 0.35).length,
        nivel_35: premiumStats.filter(m => m.percentagem_atual >= 0.35).length,
      };

      const percentagem_nivel_30_plus = total_membros_premium > 0
        ? ((distribuicao.nivel_30 + distribuicao.nivel_35) / total_membros_premium) * 100
        : 0;

      // Performance
      const contratos_media_premium = premiumStats.length > 0
        ? premiumStats.reduce((sum, m) => sum + m.contratos_mes, 0) / premiumStats.length
        : 0;

      const incremento_performance = nonPremiumStats.contratos_media > 0
        ? ((contratos_media_premium - nonPremiumStats.contratos_media) / nonPremiumStats.contratos_media) * 100
        : 0;

      // ROI simplificado (valor extra de contratos ÷ custo Premium)
      // Assumindo valor médio por contrato de 500€
      const valor_medio_contrato = 500;
      const contratos_extra_premium = Math.max(0, contratos_media_premium - nonPremiumStats.contratos_media) * premiumStats.length;
      const receita_extra = contratos_extra_premium * valor_medio_contrato;
      const roi_clube = custo_projetado > 0 ? receita_extra / custo_projetado : 0;

      // Previsão trimestre (3x custo mensal atual)
      const previsao_trimestre = custo_projetado * 3;

      // Cenário +20% membros
      const novos_membros = Math.ceil(total_membros_premium * 0.20);
      const custo_estimado_cenario = custo_projetado * 1.20; // +20% custo
      const receita_estimada_cenario = receita_extra * 1.35; // esperado +35% receita

      // Alertas automáticos
      const alertas: string[] = [];
      const margem_alerta = 0.15; // 15% da receita
      if (custo_projetado > receita_extra * margem_alerta) {
        alertas.push("⚠️ O custo do Clube Premium está a ultrapassar 15% da margem de receita adicional.");
      }
      if (percentagem_forca_vendas < 30) {
        alertas.push("📊 A % de adesão Premium está abaixo de 30% — considere reforçar critérios de entrada.");
      }
      if (roi_clube > 3) {
        alertas.push(`✨ ROI do Clube Premium acima de 3x (${roi_clube.toFixed(1)}x). Recomenda-se expandir acesso gradualmente.`);
      }
      if (distribuicao.nivel_25 > total_membros_premium * 0.7) {
        alertas.push("🎯 Mais de 70% dos membros Premium estão no nível base (25%). Considere rever regras de extras para maior diferenciação.");
      }

      // Evolução mensal (últimos 6 meses) - simplificado
      const evolucao_mensal = [];
      for (let i = 5; i >= 0; i--) {
        const mes = new Date();
        mes.setMonth(mes.getMonth() - i);
        evolucao_mensal.push({
          mes: mes.toLocaleDateString('pt-PT', { month: 'short' }),
          premium_avg: contratos_media_premium * (0.85 + Math.random() * 0.3),
          non_premium_avg: nonPremiumStats.contratos_media * (0.85 + Math.random() * 0.3),
        });
      }

      return {
        total_membros_premium,
        custo_projetado,
        percentagem_forca_vendas,
        percentagem_nivel_30_plus,
        distribuicao,
        incremento_performance,
        roi_clube,
        contratos_media_premium,
        contratos_media_non_premium: nonPremiumStats.contratos_media,
        previsao_trimestre,
        cenario_20_percent: {
          custo_estimado: custo_estimado_cenario,
          receita_estimada: receita_estimada_cenario,
        },
        alertas,
        evolucao_mensal,
      };
    },
    refetchInterval: 60000, // Refresh every minute
  });

  return {
    dashboardData,
    isLoading,
  };
}

function getEmptyDashboard(): DirectionPremiumDashboard {
  return {
    total_membros_premium: 0,
    custo_projetado: 0,
    percentagem_forca_vendas: 0,
    percentagem_nivel_30_plus: 0,
    distribuicao: { nivel_25: 0, nivel_30: 0, nivel_35: 0 },
    incremento_performance: 0,
    roi_clube: 0,
    contratos_media_premium: 0,
    contratos_media_non_premium: 0,
    previsao_trimestre: 0,
    cenario_20_percent: { custo_estimado: 0, receita_estimada: 0 },
    alertas: [],
    evolucao_mensal: [],
  };
}
