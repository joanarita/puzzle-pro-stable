import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface StoreStrategicEvaluation {
  loja_id: string;
  contratos_mes_atual: number;
  contratos_mes_anterior: number;
  variacao_percent: number | null;
  previsao_fim_mes: number;
  classificacao: 'abaixo_meta' | 'positivo' | 'excelente';
}

export interface DirectionAIInsights {
  strategic: {
    contratos_mes_atual: number;
    contratos_mes_anterior: number;
    variacao_percent: number | null;
    previsao_global: number;
    origens: {
      direto: number;
      mgm: number;
      social: number;
      parceiro_contrato: number;
    };
    distribuicao_produtos: {
      energia: number;
      gas: number;
      solares: number;
      at: number;
    };
  };
  insights: {
    top_5_performers: Array<{
      user_id: string;
      nome: string;
      contratos: number;
    }>;
    bottom_5_performers: Array<{
      user_id: string;
      nome: string;
      contratos: number;
    }>;
    lojas_em_risco: number;
  };
  store_strategic_evaluation: {
    lojas: StoreStrategicEvaluation[];
    alertas: {
      nao_atingirao_63: string[];
      em_queda: string[];
      em_destaque: string[];
    };
  };
  recommendations: string[];
}

export function useDirectionAIInsights() {
  return useQuery({
    queryKey: ["direction-ai-insights"],
    queryFn: async () => {
      const insights: DirectionAIInsights = {
        strategic: {
          contratos_mes_atual: 0,
          contratos_mes_anterior: 0,
          variacao_percent: null,
          previsao_global: 0,
          origens: {
            direto: 0,
            mgm: 0,
            social: 0,
            parceiro_contrato: 0,
          },
          distribuicao_produtos: {
            energia: 0,
            gas: 0,
            solares: 0,
            at: 0,
          },
        },
        insights: {
          top_5_performers: [],
          bottom_5_performers: [],
          lojas_em_risco: 0,
        },
        store_strategic_evaluation: {
          lojas: [],
          alertas: {
            nao_atingirao_63: [],
            em_queda: [],
            em_destaque: [],
          },
        },
        recommendations: [],
      };

      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const startOfLastMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
      const endOfLastMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 0);

      // 1. Contratos aprovados mês atual
      const { data: atualData } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares, num_at")
        .eq("status", "aprovado")
        .gte("data_registo", startOfMonth.toISOString().split('T')[0]);
      
      insights.strategic.contratos_mes_atual = atualData?.reduce((sum, r) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0) || 0;

      insights.strategic.distribuicao_produtos.energia = atualData?.reduce((sum, r) => sum + (r.contratos_energia || 0), 0) || 0;
      insights.strategic.distribuicao_produtos.gas = atualData?.reduce((sum, r) => sum + (r.contratos_gas || 0), 0) || 0;
      insights.strategic.distribuicao_produtos.solares = atualData?.reduce((sum, r) => sum + (r.contratos_solares || 0), 0) || 0;
      insights.strategic.distribuicao_produtos.at = atualData?.reduce((sum, r) => sum + (r.num_at || 0), 0) || 0;

      // 2. Contratos aprovados mês anterior
      const { data: anteriorData } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .eq("status", "aprovado")
        .gte("data_registo", startOfLastMonth.toISOString().split('T')[0])
        .lte("data_registo", endOfLastMonth.toISOString().split('T')[0]);
      
      insights.strategic.contratos_mes_anterior = anteriorData?.reduce((sum, r) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0) || 0;

      // Calculate variation percentage
      if (insights.strategic.contratos_mes_anterior > 0) {
        insights.strategic.variacao_percent = Math.round(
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

      // 4. Contribuição por origem
      const { data: origensData } = await supabase
        .from("registos_diarios")
        .select("origem_direto, origem_mgm, origem_parceiro_social, origem_parceiro_contrato")
        .eq("status", "aprovado")
        .gte("data_registo", startOfMonth.toISOString().split('T')[0]);
      
      if (origensData) {
        insights.strategic.origens = origensData.reduce((acc, r) => ({
          direto: acc.direto + (r.origem_direto || 0),
          mgm: acc.mgm + (r.origem_mgm || 0),
          social: acc.social + (r.origem_parceiro_social || 0),
          parceiro_contrato: acc.parceiro_contrato + (r.origem_parceiro_contrato || 0),
        }), { direto: 0, mgm: 0, social: 0, parceiro_contrato: 0 });
      }

      // 5. Top 5 e Bottom 5 performers (por utilizador)
      const { data: userStats } = await supabase
        .from("registos_diarios")
        .select("user_id, contratos_energia, contratos_gas, contratos_solares")
        .eq("status", "aprovado")
        .gte("data_registo", startOfMonth.toISOString().split('T')[0]);
      
      if (userStats) {
        const userMap = new Map<string, number>();
        userStats.forEach(r => {
          const userId = r.user_id || 'unknown';
          const contratos = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
          userMap.set(userId, (userMap.get(userId) || 0) + contratos);
        });

        const sortedUsers = Array.from(userMap.entries())
          .map(([user_id, contratos]) => ({ user_id, contratos }))
          .sort((a, b) => b.contratos - a.contratos);

        // Get user names
        const userIds = sortedUsers.map(u => u.user_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, nome")
          .in("user_id", userIds);
        
        const nameMap = new Map(profiles?.map(p => [p.user_id, p.nome || 'Sem Nome']) || []);

        insights.insights.top_5_performers = sortedUsers.slice(0, 5).map(u => ({
          user_id: u.user_id,
          nome: nameMap.get(u.user_id) || 'Utilizador',
          contratos: u.contratos,
        }));

        insights.insights.bottom_5_performers = sortedUsers.slice(-5).reverse().map(u => ({
          user_id: u.user_id,
          nome: nameMap.get(u.user_id) || 'Utilizador',
          contratos: u.contratos,
        }));
      }

      // 6. Lojas em risco (users com menos de 63 contratos)
      const { data: allUsersStats } = await supabase
        .from("registos_diarios")
        .select("user_id, contratos_energia, contratos_gas, contratos_solares")
        .eq("status", "aprovado")
        .gte("data_registo", startOfMonth.toISOString().split('T')[0]);
      
      if (allUsersStats) {
        const userContractsMap = new Map<string, number>();
        allUsersStats.forEach(r => {
          const userId = r.user_id || 'unknown';
          const contratos = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
          userContractsMap.set(userId, (userContractsMap.get(userId) || 0) + contratos);
        });

        insights.insights.lojas_em_risco = Array.from(userContractsMap.values())
          .filter(contratos => contratos < 63).length;
      }

      // 7. Generate Recommendations
      const recommendations: string[] = [];

      // Variation analysis
      if (insights.strategic.variacao_percent !== null) {
        if (insights.strategic.variacao_percent < -10) {
          recommendations.push(`📉 Alerta: produção caiu ${Math.abs(insights.strategic.variacao_percent)}% vs mês anterior. Revisitar estratégia urgente.`);
        } else if (insights.strategic.variacao_percent > 10) {
          recommendations.push(`📈 Excelente: crescimento de ${insights.strategic.variacao_percent}% vs mês anterior. Manter momentum!`);
        } else {
          recommendations.push(`📊 Produção estável (${insights.strategic.variacao_percent >= 0 ? '+' : ''}${insights.strategic.variacao_percent}% vs mês anterior).`);
        }
      }

      // MGM concentration risk
      const totalOrigens = insights.strategic.origens.direto + insights.strategic.origens.mgm + 
                          insights.strategic.origens.social + insights.strategic.origens.parceiro_contrato;
      const mgmPercent = totalOrigens > 0 ? (insights.strategic.origens.mgm / totalOrigens) * 100 : 0;
      
      if (mgmPercent < 20) {
        recommendations.push(`🔗 Contribuição MGM baixa (${Math.round(mgmPercent)}%). Lançar incentivo de referidos esta semana.`);
      } else {
        recommendations.push(`✅ Contribuição MGM equilibrada (${Math.round(mgmPercent)}% do total).`);
      }

      // Risk assessment
      if (insights.insights.lojas_em_risco > 0) {
        recommendations.push(`⚠️ ${insights.insights.lojas_em_risco} utilizador${insights.insights.lojas_em_risco > 1 ? 'es' : ''} abaixo de 63 contratos. Avaliar reforço/apoio.`);
      }

      // Bottom performers
      if (insights.insights.bottom_5_performers.length > 0) {
        const worstPerformer = insights.insights.bottom_5_performers[0];
        recommendations.push(`🎯 Foco tático: apoiar ${worstPerformer.nome} (apenas ${worstPerformer.contratos} contratos este mês).`);
      }

      // Product distribution
      const totalProdutos = insights.strategic.distribuicao_produtos.energia + 
                           insights.strategic.distribuicao_produtos.gas + 
                           insights.strategic.distribuicao_produtos.solares;
      const solaresPercent = totalProdutos > 0 ? (insights.strategic.distribuicao_produtos.solares / totalProdutos) * 100 : 0;
      
      if (solaresPercent < 10 && insights.strategic.distribuicao_produtos.solares > 0) {
        recommendations.push(`☀️ Solares representam apenas ${Math.round(solaresPercent)}% do mix. Potencial de crescimento neste segmento.`);
      }

      // Overall strategic recommendation
      if (insights.strategic.previsao_global >= 102 * insights.insights.top_5_performers.length) {
        recommendations.push(`🌟 Ritmo global excelente! Previsão: ${insights.strategic.previsao_global} contratos.`);
      } else if (insights.strategic.previsao_global >= 63 * insights.insights.top_5_performers.length) {
        recommendations.push(`✅ Ritmo global positivo. Acelerar para excelência (102/comercial).`);
      } else {
        recommendations.push(`🎯 Foco: converter pendentes e fechar gap até 63 nas equipas em risco.`);
      }

      // 8. Store Strategic Evaluation - Get loja_id from profiles
      const { data: registosAtualWithLoja } = await supabase
        .from("registos_diarios")
        .select(`
          *,
          profiles!inner(loja_id, nome)
        `)
        .eq("status", "aprovado")
        .gte("data_registo", startOfMonth.toISOString().split('T')[0]);

      const { data: registosAnteriorWithLoja } = await supabase
        .from("registos_diarios")
        .select(`
          *,
          profiles!inner(loja_id, nome)
        `)
        .eq("status", "aprovado")
        .gte("data_registo", startOfLastMonth.toISOString().split('T')[0])
        .lte("data_registo", endOfLastMonth.toISOString().split('T')[0]);

      if (registosAtualWithLoja && registosAtualWithLoja.length > 0) {
        const lojaMapAtual = new Map<string, number>();
        const lojaMapAnterior = new Map<string, number>();

        // Aggregate current month
        registosAtualWithLoja.forEach((r: any) => {
          const lojaId = r.profiles?.loja_id || 'Sem Loja';
          const contratos = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0) + (r.contratos_at || 0);
          lojaMapAtual.set(lojaId, (lojaMapAtual.get(lojaId) || 0) + contratos);
        });

        // Aggregate previous month
        if (registosAnteriorWithLoja) {
          registosAnteriorWithLoja.forEach((r: any) => {
            const lojaId = r.profiles?.loja_id || 'Sem Loja';
            const contratos = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0) + (r.contratos_at || 0);
            lojaMapAnterior.set(lojaId, (lojaMapAnterior.get(lojaId) || 0) + contratos);
          });
        }

        // Calculate workdays for forecast
        const storeEvaluations: StoreStrategicEvaluation[] = [];
        const alertasNao63: string[] = [];
        const alertasQueda: string[] = [];
        const alertasDestaque: string[] = [];

        lojaMapAtual.forEach((contratosAtual, lojaId) => {
          const contratosAnterior = lojaMapAnterior.get(lojaId) || 0;
          
          // Calculate variation
          let variacaoPercent: number | null = null;
          if (contratosAnterior > 0) {
            variacaoPercent = Math.round(((contratosAtual - contratosAnterior) / contratosAnterior) * 100);
          }

          // Calculate forecast
          const mediaDiaria = workdaysPassed > 0 ? contratosAtual / workdaysPassed : 0;
          const previsao = Math.round(mediaDiaria * workdaysTotal);

          // Classification
          let classificacao: 'abaixo_meta' | 'positivo' | 'excelente';
          if (contratosAtual < 63) {
            classificacao = 'abaixo_meta';
          } else if (contratosAtual >= 63 && contratosAtual < 102) {
            classificacao = 'positivo';
          } else {
            classificacao = 'excelente';
          }

          storeEvaluations.push({
            loja_id: lojaId,
            contratos_mes_atual: contratosAtual,
            contratos_mes_anterior: contratosAnterior,
            variacao_percent: variacaoPercent,
            previsao_fim_mes: previsao,
            classificacao,
          });

          // Generate alerts
          if (previsao < 63) {
            alertasNao63.push(`Loja ${lojaId}: projeção de ${previsao} contratos (não atingirá 63)`);
          }

          if (variacaoPercent !== null && variacaoPercent < -10) {
            alertasQueda.push(`Loja ${lojaId}: queda de ${Math.abs(variacaoPercent)}% vs mês anterior`);
          }

          if (contratosAtual > 102) {
            alertasDestaque.push(`Loja ${lojaId}: destaque com ${contratosAtual} contratos (>102)`);
          }
        });

        // Sort by current contracts desc
        storeEvaluations.sort((a, b) => b.contratos_mes_atual - a.contratos_mes_atual);

        insights.store_strategic_evaluation.lojas = storeEvaluations;
        insights.store_strategic_evaluation.alertas.nao_atingirao_63 = alertasNao63;
        insights.store_strategic_evaluation.alertas.em_queda = alertasQueda;
        insights.store_strategic_evaluation.alertas.em_destaque = alertasDestaque;
      }

      insights.recommendations = recommendations;

      return insights;
    },
    refetchInterval: 60000, // Refetch every minute
  });
}
