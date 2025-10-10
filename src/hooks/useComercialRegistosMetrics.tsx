import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ComercialMetrics {
  contratosAprovados: number;
  contratosPendentes: number;
  origens: {
    direto: number;
    mgm: number;
    social: number;
    parceiro_contrato: number;
  };
  at_total: number;
  ranking: {
    loja: number | null;
    global: number | null;
  };
  previsao: {
    contratos_ate_hoje: number;
    dias_uteis_passados: number;
    dias_uteis_mes: number;
    previsao_fim_mes: number;
    classificacao: 'abaixo_meta' | 'positivo' | 'excelente';
  } | null;
}

export function useComercialRegistosMetrics() {
  return useQuery({
    queryKey: ["comercial-registos-metrics"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      const metrics: ComercialMetrics = {
        contratosAprovados: 0,
        contratosPendentes: 0,
        origens: { direto: 0, mgm: 0, social: 0, parceiro_contrato: 0 },
        at_total: 0,
        ranking: { loja: null, global: null },
        previsao: null,
      };

      // 1. Contratos aprovados este mês
      const { data: aprovados } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .eq("user_id", user.id)
        .eq("status", "aprovado")
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
      
      metrics.contratosAprovados = aprovados?.reduce((sum, r) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0) || 0;

      // 2. Contratos pendentes este mês
      const { data: pendentes } = await supabase
        .from("registos_diarios")
        .select("id")
        .eq("user_id", user.id)
        .eq("status", "pendente")
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
      
      metrics.contratosPendentes = pendentes?.length || 0;

      // 3. Por origem (aprovados)
      const { data: origens } = await supabase
        .from("registos_diarios")
        .select("origem_direto, origem_mgm, origem_parceiro_social, origem_parceiro_contrato")
        .eq("user_id", user.id)
        .eq("status", "aprovado")
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
      
      if (origens) {
        metrics.origens = origens.reduce((acc, r) => ({
          direto: acc.direto + (r.origem_direto || 0),
          mgm: acc.mgm + (r.origem_mgm || 0),
          social: acc.social + (r.origem_parceiro_social || 0),
          parceiro_contrato: acc.parceiro_contrato + (r.origem_parceiro_contrato || 0),
        }), { direto: 0, mgm: 0, social: 0, parceiro_contrato: 0 });
      }

      // 4. AT (Alterações de Titularidade)
      const { data: ats } = await supabase
        .from("registos_diarios")
        .select("num_at")
        .eq("user_id", user.id)
        .eq("status", "aprovado")
        .gte("data_registo", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
      
      metrics.at_total = ats?.reduce((sum, r) => sum + (r.num_at || 0), 0) || 0;

      // 5. Ranking (via RPC function fn_ranking)
      const { data: rankingLoja } = await supabase
        .rpc("fn_ranking", { p_user_id: user.id, p_nivel: 'loja' });
      
      const { data: rankingGlobal } = await supabase
        .rpc("fn_ranking", { p_user_id: user.id, p_nivel: 'global' });
      
      if (rankingLoja && rankingLoja.length > 0) {
        metrics.ranking.loja = rankingLoja[0].posicao;
      }
      
      if (rankingGlobal && rankingGlobal.length > 0) {
        metrics.ranking.global = rankingGlobal[0].posicao;
      }

      // 6. Previsão mensal (via RPC function fn_calcular_previsao_mensal)
      const { data: previsaoData } = await supabase
        .rpc("fn_calcular_previsao_mensal", { p_user_id: user.id });
      
      if (previsaoData && previsaoData.length > 0) {
        const p = previsaoData[0];
        const contratosAteHoje = Math.round((p.dias_registados || 0) * (p.media_diaria || 0));
        const diasUteisMes = (p.dias_registados || 0) + (p.dias_restantes || 0);
        
        metrics.previsao = {
          contratos_ate_hoje: contratosAteHoje,
          dias_uteis_passados: p.dias_registados || 0,
          dias_uteis_mes: diasUteisMes,
          previsao_fim_mes: Math.round(p.previsao_contratos || 0),
          classificacao: p.ritmo === 'excelente' ? 'excelente' : 
                        p.ritmo === 'positivo' ? 'positivo' : 'abaixo_meta',
        };
      }

      return metrics;
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}
