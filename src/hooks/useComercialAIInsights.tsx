import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ComercialAIInsights {
  strategic: {
    contratos_mes_atual: number;
    contratos_mes_anterior: number;
    previsao: number;
    classificacao: 'abaixo_meta' | 'positivo' | 'excelente';
    crescimento_percent: number | null;
  };
  insights: {
    incoerencias: number;
    dias_sem_registo: number;
    registos_pendentes: number;
  };
  recommendations: string[];
}

export function useComercialAIInsights() {
  return useQuery({
    queryKey: ["comercial-ai-insights"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      const insights: ComercialAIInsights = {
        strategic: {
          contratos_mes_atual: 0,
          contratos_mes_anterior: 0,
          previsao: 0,
          classificacao: 'abaixo_meta',
          crescimento_percent: null,
        },
        insights: {
          incoerencias: 0,
          dias_sem_registo: 0,
          registos_pendentes: 0,
        },
        recommendations: [],
      };

      // 1. Strategic Data - Current month
      const { data: atual } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .eq("user_id", user.id)
        .eq("status", "aprovado")
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
      
      insights.strategic.contratos_mes_atual = atual?.reduce((sum, r) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0) || 0;

      // 2. Strategic Data - Previous month
      const lastMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
      const lastMonthEnd = new Date(new Date().getFullYear(), new Date().getMonth(), 0);
      
      const { data: anterior } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .eq("user_id", user.id)
        .eq("status", "aprovado")
        .gte("data_registo", lastMonth.toISOString().split('T')[0])
        .lte("data_registo", lastMonthEnd.toISOString().split('T')[0]);
      
      insights.strategic.contratos_mes_anterior = anterior?.reduce((sum, r) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0) || 0;

      // Calculate growth percentage
      if (insights.strategic.contratos_mes_anterior > 0) {
        insights.strategic.crescimento_percent = Math.round(
          ((insights.strategic.contratos_mes_atual - insights.strategic.contratos_mes_anterior) / 
          insights.strategic.contratos_mes_anterior) * 100
        );
      }

      // 3. Get forecast from previsao_mensal function
      const { data: previsaoData } = await supabase
        .rpc("fn_calcular_previsao_mensal", { p_user_id: user.id });
      
      if (previsaoData && previsaoData.length > 0) {
        const p = previsaoData[0];
        insights.strategic.previsao = Math.round(p.previsao_contratos || 0);
        insights.strategic.classificacao = p.ritmo === 'excelente' ? 'excelente' : 
                                          p.ritmo === 'positivo' ? 'positivo' : 'abaixo_meta';
      }

      // 4. Insights - Inconsistencies
      const { count: incoerenciasCount } = await supabase
        .from("registos_diarios")
        .select("*", { count: 'exact', head: true })
        .eq("user_id", user.id)
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0])
        .or(`contratos_energia.neq.origem_direto,contratos_gas.neq.origem_mgm`);
      
      insights.insights.incoerencias = incoerenciasCount || 0;

      // 5. Insights - Days without records
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const today = new Date();
      let workdaysCount = 0;
      
      for (let d = new Date(startOfMonth); d <= today; d.setDate(d.getDate() + 1)) {
        const dayOfWeek = d.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Not Sunday (0) or Saturday (6)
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

      // 6. Insights - Pending records
      const { count: pendentesCount } = await supabase
        .from("registos_diarios")
        .select("*", { count: 'exact', head: true })
        .eq("user_id", user.id)
        .eq("status", "pendente")
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
      
      insights.insights.registos_pendentes = pendentesCount || 0;

      // 7. Generate Recommendations
      const recommendations: string[] = [];
      
      if (insights.strategic.previsao < 63) {
        recommendations.push('⚡ Estás abaixo da meta mínima (63). Precisas de acelerar esta semana.');
      } else if (insights.strategic.previsao >= 63 && insights.strategic.previsao <= 102) {
        recommendations.push('✅ Já estás em positivo. Mantém o ritmo para alcançar excelência (102).');
      } else {
        recommendations.push('🌟 Excelente! Mantém a consistência, estás acima de 102.');
      }

      if (insights.insights.registos_pendentes > 0) {
        recommendations.push(`📌 Tens ${insights.insights.registos_pendentes} registo${insights.insights.registos_pendentes > 1 ? 's' : ''} pendente${insights.insights.registos_pendentes > 1 ? 's' : ''} para validar.`);
      }

      if (insights.insights.dias_sem_registo > 0) {
        recommendations.push(`⚠️ Atenção: tens ${insights.insights.dias_sem_registo} dia${insights.insights.dias_sem_registo > 1 ? 's' : ''} sem registo este mês.`);
      }

      // Get ranking position
      const { data: rankingData } = await supabase
        .rpc("fn_ranking", { p_user_id: user.id, p_nivel: 'loja' });
      
      if (rankingData && rankingData.length > 0 && rankingData[0].posicao) {
        recommendations.push(`📊 Estás em posição #${rankingData[0].posicao} na loja.`);
      }

      // Add growth message if applicable
      if (insights.strategic.crescimento_percent !== null) {
        if (insights.strategic.crescimento_percent > 0) {
          recommendations.push(`📈 Cresceste ${insights.strategic.crescimento_percent}% vs mês anterior. Excelente!`);
        } else if (insights.strategic.crescimento_percent < 0) {
          recommendations.push(`📉 Estás ${Math.abs(insights.strategic.crescimento_percent)}% abaixo do mês anterior. Vamos recuperar!`);
        }
      }

      insights.recommendations = recommendations;

      return insights;
    },
    refetchInterval: 60000, // Refetch every minute
  });
}
