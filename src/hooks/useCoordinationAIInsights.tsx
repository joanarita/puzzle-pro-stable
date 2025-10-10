import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface StoreEvaluation {
  loja_id: string;
  contratos_aprovados: number;
  pendentes: number;
  rejeitados: number;
  previsao_fim_mes: number;
  classificacao: 'abaixo_meta' | 'positivo' | 'excelente';
}

export interface CoordinationAIInsights {
  strategic: {
    contratos_mes_atual: number;
    contratos_mes_anterior: number;
    previsao_global: number;
    crescimento_percent: number | null;
    lojas_abaixo_minimo: Array<{
      loja_id: string;
      contratos: number;
      faltam_para_positivo: number;
      faltam_para_excelente: number;
    }>;
  };
  insights: {
    pendentes_por_loja: Array<{
      loja_id: string;
      pendentes: number;
    }>;
    incoerencias_por_user: Array<{
      user_id: string;
      loja_id: string;
      incoerencias: number;
    }>;
    users_sem_registo: Array<{
      user_id: string;
      dias_sem_registo: number;
    }>;
  };
  store_evaluation: {
    resumo_por_loja: StoreEvaluation[];
    top_5: StoreEvaluation[];
    bottom_5: StoreEvaluation[];
    status_ia_por_loja: string[];
  };
  recommendations: string[];
}

export function useCoordinationAIInsights() {
  return useQuery({
    queryKey: ["coordination-ai-insights"],
    queryFn: async () => {
      const insights: CoordinationAIInsights = {
        strategic: {
          contratos_mes_atual: 0,
          contratos_mes_anterior: 0,
          previsao_global: 0,
          crescimento_percent: null,
          lojas_abaixo_minimo: [],
        },
        insights: {
          pendentes_por_loja: [],
          incoerencias_por_user: [],
          users_sem_registo: [],
        },
        store_evaluation: {
          resumo_por_loja: [],
          top_5: [],
          bottom_5: [],
          status_ia_por_loja: [],
        },
        recommendations: [],
      };

      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const startOfLastMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
      const endOfLastMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 0);

      // 1. Contratos aprovados mês atual (global)
      const { data: atualData } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .eq("status", "aprovado")
        .gte("data_registo", startOfMonth.toISOString().split('T')[0]);
      
      insights.strategic.contratos_mes_atual = atualData?.reduce((sum, r) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0) || 0;

      // 2. Contratos aprovados mês anterior (global)
      const { data: anteriorData } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .eq("status", "aprovado")
        .gte("data_registo", startOfLastMonth.toISOString().split('T')[0])
        .lte("data_registo", endOfLastMonth.toISOString().split('T')[0]);
      
      insights.strategic.contratos_mes_anterior = anteriorData?.reduce((sum, r) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0) || 0;

      // Calculate growth percentage
      if (insights.strategic.contratos_mes_anterior > 0) {
        insights.strategic.crescimento_percent = Math.round(
          ((insights.strategic.contratos_mes_atual - insights.strategic.contratos_mes_anterior) / 
          insights.strategic.contratos_mes_anterior) * 100
        );
      }

      // 3. Previsão global (simplificada baseada em dias úteis)
      const today = new Date();
      let workdaysTotal = 0;
      let workdaysPassed = 0;
      
      const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);
      
      for (let d = new Date(startOfMonth); d <= endOfMonth; d.setDate(d.getDate() + 1)) {
        const dayOfWeek = d.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          workdaysTotal++;
          if (d <= today) workdaysPassed++;
        }
      }

      if (workdaysPassed > 0) {
        const mediaDiaria = insights.strategic.contratos_mes_atual / workdaysPassed;
        insights.strategic.previsao_global = Math.round(mediaDiaria * workdaysTotal);
      }

      // 4. Skip lojas analysis since loja_id doesn't exist in registos_diarios
      // This would need to be fetched from profiles or another table with loja data

      // 5. Total pendentes (without loja breakdown since field doesn't exist)
      const { count: totalPendentes } = await supabase
        .from("registos_diarios")
        .select("*", { count: 'exact', head: true })
        .eq("status", "pendente")
        .gte("data_registo", startOfMonth.toISOString().split('T')[0]);
      
      if (totalPendentes && totalPendentes > 0) {
        insights.insights.pendentes_por_loja = [{
          loja_id: 'Global',
          pendentes: totalPendentes
        }];
      }

      // 6. Incoerências por utilizador
      const { data: registosData } = await supabase
        .from("registos_diarios")
        .select("user_id, contratos_energia, contratos_gas, contratos_solares, origem_direto, origem_mgm, origem_parceiro_social, origem_parceiro_contrato")
        .gte("data_registo", startOfMonth.toISOString().split('T')[0]);
      
      if (registosData) {
        const incoerenciasMap = new Map<string, number>();
        registosData.forEach(r => {
          const totalContratos = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
          const totalOrigens = (r.origem_direto || 0) + (r.origem_mgm || 0) + (r.origem_parceiro_social || 0) + (r.origem_parceiro_contrato || 0);

          if (totalContratos !== totalOrigens) {
            const key = r.user_id || 'Sem User';
            incoerenciasMap.set(key, (incoerenciasMap.get(key) || 0) + 1);
          }
        });

        insights.insights.incoerencias_por_user = Array.from(incoerenciasMap.entries())
          .map(([user_id, incoerencias]) => ({ user_id, loja_id: 'N/A', incoerencias }))
          .sort((a, b) => b.incoerencias - a.incoerencias);
      }

      // 7. Utilizadores sem registo (dias úteis)
      const { data: usersData } = await supabase
        .from("profiles")
        .select("user_id")
        .in("role", ["comercial", "kam"])
        .eq("estado", "ativo");
      
      if (usersData) {
        for (const user of usersData) {
          const { data: registos } = await supabase
            .from("registos_diarios")
            .select("data_registo")
            .eq("user_id", user.user_id)
            .gte("data_registo", startOfMonth.toISOString().split('T')[0]);
          
          const registeredDates = new Set(registos?.map(r => r.data_registo) || []);
          let diasSemRegisto = 0;

          for (let d = new Date(startOfMonth); d <= today; d.setDate(d.getDate() + 1)) {
            const dayOfWeek = d.getDay();
            const dateStr = d.toISOString().split('T')[0];
            if (dayOfWeek !== 0 && dayOfWeek !== 6 && !registeredDates.has(dateStr)) {
              diasSemRegisto++;
            }
          }

          if (diasSemRegisto > 0) {
            insights.insights.users_sem_registo.push({
              user_id: user.user_id,
              dias_sem_registo: diasSemRegisto,
            });
          }
        }

        insights.insights.users_sem_registo.sort((a, b) => b.dias_sem_registo - a.dias_sem_registo);
      }

      // 8. Generate Recommendations
      const recommendations: string[] = [];

      if (insights.strategic.contratos_mes_atual < insights.strategic.contratos_mes_anterior) {
        recommendations.push(`📉 Atenção: produção global está ${Math.abs(insights.strategic.crescimento_percent || 0)}% abaixo do mês anterior.`);
      } else if (insights.strategic.crescimento_percent && insights.strategic.crescimento_percent > 0) {
        recommendations.push(`📈 Excelente! Produção global cresceu ${insights.strategic.crescimento_percent}% vs mês anterior.`);
      }

      if (insights.insights.pendentes_por_loja.length > 0) {
        const totalPendentes = insights.insights.pendentes_por_loja[0].pendentes;
        recommendations.push(`📌 Existem ${totalPendentes} registos pendentes para validar.`);
      }

      if (insights.insights.incoerencias_por_user.length > 0) {
        recommendations.push(`🔁 Rever registos com incoerência antes de sexta (${insights.insights.incoerencias_por_user.length} utilizadores afetados).`);
      }

      if (insights.insights.users_sem_registo.length > 0) {
        recommendations.push(`⚠️ ${insights.insights.users_sem_registo.length} utilizador${insights.insights.users_sem_registo.length > 1 ? 'es' : ''} com dias sem registo este mês.`);
      }

      if (insights.strategic.previsao_global < 63) {
        recommendations.push(`🎯 Meta global: ritmo atual projeta ${insights.strategic.previsao_global} contratos → reforçar ação para atingir 63.`);
      } else if (insights.strategic.previsao_global >= 63 && insights.strategic.previsao_global < 102) {
        recommendations.push(`✅ Ritmo global positivo (previsão: ${insights.strategic.previsao_global}). Acelerar para excelência (102).`);
      } else {
        recommendations.push(`🌟 Ritmo excelente! Previsão global: ${insights.strategic.previsao_global} contratos.`);
      }

      // 9. Store Evaluation - Get loja_id from profiles
      const { data: registosWithLoja } = await supabase
        .from("registos_diarios")
        .select(`
          *,
          profiles!inner(loja_id, nome)
        `)
        .gte("data_registo", startOfMonth.toISOString().split('T')[0]);

      if (registosWithLoja && registosWithLoja.length > 0) {
        const lojaMap = new Map<string, {
          aprovados: number;
          pendentes: number;
          rejeitados: number;
          total_workdays: number;
          workdays_passed: number;
        }>();

        // Calculate workdays for forecast
        const today = new Date();
        let workdaysTotal = 0;
        let workdaysPassed = 0;
        const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);
        
        for (let d = new Date(startOfMonth); d <= endOfMonth; d.setDate(d.getDate() + 1)) {
          const dayOfWeek = d.getDay();
          if (dayOfWeek !== 0 && dayOfWeek !== 6) {
            workdaysTotal++;
            if (d <= today) workdaysPassed++;
          }
        }

        // Aggregate by loja_id
        registosWithLoja.forEach((r: any) => {
          const lojaId = r.profiles?.loja_id || 'Sem Loja';
          if (!lojaMap.has(lojaId)) {
            lojaMap.set(lojaId, {
              aprovados: 0,
              pendentes: 0,
              rejeitados: 0,
              total_workdays: workdaysTotal,
              workdays_passed: workdaysPassed,
            });
          }

          const loja = lojaMap.get(lojaId)!;
          const contratos = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0) + (r.contratos_at || 0);

          if (r.status === 'aprovado') {
            loja.aprovados += contratos;
          } else if (r.status === 'pendente') {
            loja.pendentes += 1;
          } else if (r.status === 'rejeitado') {
            loja.rejeitados += 1;
          }
        });

        // Build store evaluations
        const storeEvaluations: StoreEvaluation[] = [];
        const statusMessages: string[] = [];

        lojaMap.forEach((data, lojaId) => {
          const mediaDiaria = data.workdays_passed > 0 ? data.aprovados / data.workdays_passed : 0;
          const previsao = Math.round(mediaDiaria * data.total_workdays);
          
          let classificacao: 'abaixo_meta' | 'positivo' | 'excelente';
          if (data.aprovados < 63) {
            classificacao = 'abaixo_meta';
          } else if (data.aprovados >= 63 && data.aprovados < 102) {
            classificacao = 'positivo';
          } else {
            classificacao = 'excelente';
          }

          storeEvaluations.push({
            loja_id: lojaId,
            contratos_aprovados: data.aprovados,
            pendentes: data.pendentes,
            rejeitados: data.rejeitados,
            previsao_fim_mes: previsao,
            classificacao,
          });

          // Generate status messages
          if (data.aprovados < 63) {
            const gap = 63 - data.aprovados;
            statusMessages.push(`Loja ${lojaId}: ${data.aprovados} contratos → faltam ${gap} para positivo (63).`);
          } else if (data.aprovados >= 63 && data.aprovados < 102) {
            const gap = 102 - data.aprovados;
            statusMessages.push(`Loja ${lojaId}: já está em positivo (${data.aprovados}). Faltam ${gap} para excelência.`);
          } else {
            statusMessages.push(`Loja ${lojaId}: excelente! (${data.aprovados} contratos)`);
          }
        });

        // Sort by contratos_aprovados
        storeEvaluations.sort((a, b) => b.contratos_aprovados - a.contratos_aprovados);

        insights.store_evaluation.resumo_por_loja = storeEvaluations;
        insights.store_evaluation.top_5 = storeEvaluations.slice(0, 5);
        insights.store_evaluation.bottom_5 = storeEvaluations.slice(-5).reverse();
        insights.store_evaluation.status_ia_por_loja = statusMessages;
      }

      insights.recommendations = recommendations;

      return insights;
    },
    refetchInterval: 60000, // Refetch every minute
  });
}
