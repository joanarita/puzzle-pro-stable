import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface PremiumMemberData {
  user_id: string;
  nome: string;
  loja_nome: string;
  contratos_mes: number;
  premium_bruto: number;
  percentagem_atual: number;
  premium_liquido: number;
  extras_alcancados: string[];
  status: 'atrasado' | 'ativo' | 'destaque';
}

export interface PremiumDistribution {
  nivel_25: number;
  nivel_30: number;
  nivel_35: number;
}

export interface PremiumGlobalStats {
  total_membros: number;
  distribuicao: PremiumDistribution;
  valor_total_projetado: number;
  top3: PremiumMemberData[];
}

export function usePremiumCoordinationDashboard() {
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ["premium-coordination-dashboard"],
    queryFn: async (): Promise<{ members: PremiumMemberData[]; stats: PremiumGlobalStats }> => {
      // Fetch all Premium members
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, nome, clube_premium, id, role")
        .eq("clube_premium", true)
        .in("role", ["comercial", "kam"])
        .eq("estado", "ativo")
        .order("nome");

      if (!profiles || profiles.length === 0) {
        return {
          members: [],
          stats: {
            total_membros: 0,
            distribuicao: { nivel_25: 0, nivel_30: 0, nivel_35: 0 },
            valor_total_projetado: 0,
            top3: [],
          },
        };
      }

      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const members: PremiumMemberData[] = [];
      let distribuicao = { nivel_25: 0, nivel_30: 0, nivel_35: 0 };
      let valorTotalProjetado = 0;

      for (const profile of profiles) {
        if (!profile.user_id) continue;

        // Get store name
        let lojaName = "Sem loja";
        const lojaColabResult = await supabase
          .from("lojas_colaboradores")
          .select("loja_id")
          .eq("colaborador_id", profile.id)
          .is("data_fim", null)
          .limit(1)
          .maybeSingle();

        if (lojaColabResult.data?.loja_id) {
          const lojaResult = await supabase
            .from("lojas")
            .select("nome")
            .eq("id", lojaColabResult.data.loja_id)
            .single();
          if (lojaResult.data) lojaName = lojaResult.data.nome;
        }

        // Count contracts for the month
        const contractsResult = await (supabase as any)
          .from("contratos")
          .select("id")
          .eq("user_id", profile.user_id)
          .gte("data_registo", startOfMonth.toISOString().split('T')[0]);
        
        const contractsCount = contractsResult.data?.length || 0;

        // Calculate base commission
        let baseComission = 0;
        if (contractsCount > 0) {
          const rpc = profile.role === "kam" ? "calcular_comissao_kam" : "calcular_comissao_comercial";
          const { data } = await supabase.rpc(rpc, { contratos: contractsCount });
          baseComission = Number(data) || 0;
        }

        // Get achieved extras
        const { data: extrasData } = await supabase
          .from("clube_premium_extras_alcancados")
          .select(`
            clube_premium_extras (
              nome,
              percentagem
            )
          `)
          .eq("user_id", profile.user_id)
          .gte("mes_referencia", startOfMonth.toISOString().split('T')[0]);

        const extras = (extrasData || []) as any[];
        const extrasNomes = extras.map((e: any) => e.clube_premium_extras?.nome).filter(Boolean);
        const extrasPct = extras.reduce((sum: number, e: any) => sum + (e.clube_premium_extras?.percentagem || 0), 0);

        // Calculate percentages
        const percentagemAtual = Math.min(0.25 + extrasPct, 0.35);
        const premiumBruto = baseComission * 0.25;
        const premiumLiquido = baseComission * percentagemAtual;

        // Determine status
        let status: 'atrasado' | 'ativo' | 'destaque';
        if (contractsCount < 63) {
          status = 'atrasado';
        } else if (percentagemAtual > 0.25) {
          status = 'destaque';
        } else {
          status = 'ativo';
        }

        // Update distribution
        if (percentagemAtual >= 0.35) distribuicao.nivel_35++;
        else if (percentagemAtual >= 0.30) distribuicao.nivel_30++;
        else distribuicao.nivel_25++;

        valorTotalProjetado += premiumLiquido;

        members.push({
          user_id: profile.user_id,
          nome: profile.nome || "Sem nome",
          loja_nome: lojaName,
          contratos_mes: contractsCount,
          premium_bruto: premiumBruto,
          percentagem_atual: percentagemAtual,
          premium_liquido: premiumLiquido,
          extras_alcancados: extrasNomes,
          status,
        });
      }

      // Sort by premium liquido descending and get top 3
      const sortedMembers = [...members].sort((a, b) => b.premium_liquido - a.premium_liquido);
      const top3 = sortedMembers.slice(0, 3);

      return {
        members: sortedMembers,
        stats: {
          total_membros: members.length,
          distribuicao,
          valor_total_projetado: valorTotalProjetado,
          top3,
        },
      };
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  return {
    members: dashboardData?.members || [],
    stats: dashboardData?.stats,
    isLoading,
  };
}
