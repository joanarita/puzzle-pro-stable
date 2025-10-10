import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface KAMAIInsights {
  strategic: {
    contratos_mes_atual: number;
    contratos_mes_anterior: number;
    contratos_substituicoes: number;
    contratos_mgm: number;
    previsao: number;
    classificacao: 'abaixo_meta' | 'positivo' | 'excelente';
    crescimento_percent: number | null;
  };
  insights: {
    incoerencias: number;
    dias_sem_registo: number;
    registos_pendentes: number;
    contribuicao_mgm: number;
  };
  recommendations: string[];
}

export function useKAMAIInsights() {
  return useQuery({
    queryKey: ["kam-ai-insights"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      const insights: KAMAIInsights = {
        strategic: {
          contratos_mes_atual: 0,
          contratos_mes_anterior: 0,
          contratos_substituicoes: 0,
          contratos_mgm: 0,
          previsao: 0,
          classificacao: 'abaixo_meta',
          crescimento_percent: null,
        },
        insights: {
          incoerencias: 0,
          dias_sem_registo: 0,
          registos_pendentes: 0,
          contribuicao_mgm: 0,
        },
        recommendations: [],
      };

      // 1. Strategic Data - Current month (all contracts including substitutions)
      const { data: atual } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares, num_at")
        .eq("user_id", user.id)
        .eq("status", "aprovado")
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
      
      insights.strategic.contratos_mes_atual = atual?.reduce((sum, r) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0) + (r.num_at || 0), 0) || 0;

      // 2. Strategic Data - Previous month
      const lastMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
      const lastMonthEnd = new Date(new Date().getFullYear(), new Date().getMonth(), 0);
      
      const { data: anterior } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares, num_at")
        .eq("user_id", user.id)
        .eq("status", "aprovado")
        .gte("data_registo", lastMonth.toISOString().split('T')[0])
        .lte("data_registo", lastMonthEnd.toISOString().split('T')[0]);
      
      insights.strategic.contratos_mes_anterior = anterior?.reduce((sum, r) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0) + (r.num_at || 0), 0) || 0;

      // Calculate growth percentage
      if (insights.strategic.contratos_mes_anterior > 0) {
        insights.strategic.crescimento_percent = Math.round(
          ((insights.strategic.contratos_mes_atual - insights.strategic.contratos_mes_anterior) / 
          insights.strategic.contratos_mes_anterior) * 100
        );
      }

      // 3. Get MGM contribution
      const { data: mgmData } = await supabase
        .from("registos_diarios")
        .select("origem_mgm")
        .eq("user_id", user.id)
        .eq("status", "aprovado")
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
      
      insights.strategic.contratos_mgm = mgmData?.reduce((sum, r) => sum + (r.origem_mgm || 0), 0) || 0;
      insights.insights.contribuicao_mgm = insights.strategic.contratos_mgm;

      // 4. Get substitutions production
      const { data: subsData } = await supabase
        .from("registos_diarios")
        .select("*, substituicoes!inner(*)")
        .eq("substituicoes.id_kam_substituto", user.id)
        .eq("status", "aprovado")
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
      
      insights.strategic.contratos_substituicoes = subsData?.reduce((sum, r: any) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0) + (r.num_at || 0), 0) || 0;

      // 5. Get forecast from previsao_mensal function
      const { data: previsaoData } = await supabase
        .rpc("fn_calcular_previsao_mensal", { p_user_id: user.id });
      
      if (previsaoData && previsaoData.length > 0) {
        const p = previsaoData[0];
        insights.strategic.previsao = Math.round(p.previsao_contratos || 0);
        // KAM thresholds: 50/75
        insights.strategic.classificacao = insights.strategic.previsao >= 75 ? 'excelente' : 
                                          insights.strategic.previsao >= 50 ? 'positivo' : 'abaixo_meta';
      }

      // 6. Insights - Inconsistencies
      const { count: incoerenciasCount } = await supabase
        .from("registos_diarios")
        .select("*", { count: 'exact', head: true })
        .eq("user_id", user.id)
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0])
        .or(`contratos_energia.neq.origem_direto,contratos_gas.neq.origem_mgm`);
      
      insights.insights.incoerencias = incoerenciasCount || 0;

      // 7. Insights - Days without records
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const today = new Date();
      let workdaysCount = 0;
      
      for (let d = new Date(startOfMonth); d <= today; d.setDate(d.getDate() + 1)) {
        const dayOfWeek = d.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          workdaysCount++;
        }
      }

      const { data: registeredDays } = await supabase
        .from("registos_diarios")
        .select("data_registo")
        .eq("user_id", user.id)
        .gte("data_registo", startOfMonth.toISOString().split('T')[0])
        .lte("data_registo", today.toISOString().split('T')[0]);
      
      const uniqueDays = new Set(registeredDays?.map(r => r.data_registo) || []);
      insights.insights.dias_sem_registo = workdaysCount - uniqueDays.size;

      // 8. Insights - Pending records
      const { count: pendentesCount } = await supabase
        .from("registos_diarios")
        .select("*", { count: 'exact', head: true })
        .eq("user_id", user.id)
        .eq("status", "pendente")
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
      
      insights.insights.registos_pendentes = pendentesCount || 0;

      // 9. Generate Recommendations (KAM thresholds: 50/75)
      const recommendations: string[] = [];
      
      // Recomendação 1: Based on forecast
      if (insights.strategic.previsao < 50) {
        recommendations.push('⚠️ Estás abaixo da meta mínima (50). Precisamos acelerar já esta semana.');
      } else if (insights.strategic.previsao >= 50 && insights.strategic.previsao < 75) {
        recommendations.push('✅ Já estás em positivo. Mantém o ritmo e tenta chegar à excelência (75).');
      } else {
        recommendations.push('🌟 Excelente! Estás acima de 75 contratos. Mantém consistência.');
      }

      // Recomendação 2: Pending registrations
      recommendations.push(`📌 Tens ${insights.insights.registos_pendentes} registos pendentes para validar.`);

      // Recomendação 3: Global ranking
      const { data: rankingData } = await supabase
        .rpc("fn_ranking", { p_user_id: user.id, p_nivel: 'global' });
      
      if (rankingData && rankingData.length > 0 && rankingData[0].posicao) {
        recommendations.push(`📊 Estás em posição ${rankingData[0].posicao} no ranking global dos KAMs.`);
      }

      insights.recommendations = recommendations;

      return insights;
    },
    refetchInterval: 60000, // Refetch every minute
  });
}
