import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface UserPremiumStats {
  user_id: string;
  user_name: string;
  contratos_mes: number;
  contratos_validos: number;
  valor_bruto_premium: number;
  valor_liquido_base: number;
  valor_liquido_com_extras: number;
  percentagem_atual: number;
  comissao_atual: number;
  diferenca_absoluta: number;
  percentagem_ganho: number;
  extras_atingidos: {
    extra_id: string;
    nome: string;
    percentagem: number;
    data_alcance: string;
  }[];
  extras_nao_atingidos: {
    extra_id: string;
    nome: string;
    descricao: string;
    tipo: string;
    metrica: string;
    valor_objetivo: number;
    percentagem: number;
    progresso_atual: number;
    faltam: number;
  }[];
}

export interface PremiumDistribution {
  patamar_25: number;
  patamar_30: number;
  patamar_35: number;
  total_premium_members: number;
}

export interface ExtraAdoptionStats {
  extra_id: string;
  nome: string;
  total_usuarios: number;
  usuarios_atingiram: number;
  percentagem_adesao: number;
  impacto_custo: number;
}

export function useAdvancedPremiumClubStats() {
  const currentMonth = new Date();
  currentMonth.setDate(1);
  currentMonth.setHours(0, 0, 0, 0);

  // Fetch all premium members stats
  const { data: premiumStats, isLoading: isLoadingStats } = useQuery({
    queryKey: ["advanced-premium-stats", currentMonth.toISOString()],
    queryFn: async (): Promise<UserPremiumStats[]> => {
      // Get all premium members
      const { data: premiumUsers, error: usersError } = await supabase
        .from("profiles")
        .select("user_id, nome, role")
        .eq("clube_premium", true)
        .eq("estado", "ativo")
        .in("role", ["comercial", "kam"]);

      if (usersError) throw usersError;
      if (!premiumUsers) return [];

      const stats: UserPremiumStats[] = [];

      for (const user of premiumUsers) {
        // Get achieved extras
        const { data: extrasAlcancados } = await supabase
          .from("clube_premium_extras_alcancados")
          .select(`
            extra_id,
            data_alcance,
            valor_alcancado,
            clube_premium_extras!inner (
              nome,
              percentagem
            )
          `)
          .eq("user_id", user.user_id)
          .gte("mes_referencia", currentMonth.toISOString().split('T')[0]);

        const extrasAtingidos = (extrasAlcancados || []).map((e: any) => ({
          extra_id: e.extra_id,
          nome: e.clube_premium_extras.nome,
          percentagem: e.clube_premium_extras.percentagem,
          data_alcance: e.data_alcance,
        }));

        // Get all active extras
        const { data: allExtras } = await supabase
          .from("clube_premium_extras")
          .select("*")
          .eq("ativo", true);

        const extrasNaoAtingidos = (allExtras || [])
          .filter(extra => !extrasAtingidos.find(e => e.extra_id === extra.id))
          .map(extra => ({
            extra_id: extra.id,
            nome: extra.nome,
            descricao: extra.descricao || "",
            tipo: extra.tipo,
            metrica: extra.metrica,
            valor_objetivo: extra.valor_objetivo,
            percentagem: extra.percentagem,
            progresso_atual: 0,
            faltam: extra.valor_objetivo,
          }));

        // Calculate percentages
        const totalExtraPercentage = extrasAtingidos.reduce(
          (acc, e) => acc + e.percentagem,
          0
        );
        const percentagemAtual = Math.min(0.25 + totalExtraPercentage, 0.35);
        
        // Placeholder calculations
        const contratosCount = 10;
        const contratosValidosCount = 8;
        const comissaoAtual = contratosCount * 100;
        const valorBrutoPremium = contratosValidosCount * 150;
        const valorLiquidoBase = valorBrutoPremium * 0.25;
        const valorLiquidoComExtras = valorBrutoPremium * percentagemAtual;
        const diferencaAbsoluta = valorLiquidoComExtras - comissaoAtual;
        const percentagemGanho = comissaoAtual > 0 
          ? (diferencaAbsoluta / comissaoAtual) * 100 
          : 0;

        stats.push({
          user_id: user.user_id,
          user_name: user.nome || "Sem nome",
          contratos_mes: contratosCount,
          contratos_validos: contratosValidosCount,
          valor_bruto_premium: valorBrutoPremium,
          valor_liquido_base: valorLiquidoBase,
          valor_liquido_com_extras: valorLiquidoComExtras,
          percentagem_atual: percentagemAtual * 100,
          comissao_atual: comissaoAtual,
          diferenca_absoluta: diferencaAbsoluta,
          percentagem_ganho: percentagemGanho,
          extras_atingidos: extrasAtingidos,
          extras_nao_atingidos: extrasNaoAtingidos,
        });
      }

      return stats;
    },
  });

  // Calculate distribution
  const distribution: PremiumDistribution = {
    patamar_25: premiumStats?.filter(s => s.percentagem_atual === 25).length || 0,
    patamar_30: premiumStats?.filter(s => s.percentagem_atual === 30).length || 0,
    patamar_35: premiumStats?.filter(s => s.percentagem_atual === 35).length || 0,
    total_premium_members: premiumStats?.length || 0,
  };

  // Calculate extra adoption stats
  const { data: adoptionStats, isLoading: isLoadingAdoption } = useQuery({
    queryKey: ["extra-adoption-stats", currentMonth.toISOString()],
    queryFn: async (): Promise<ExtraAdoptionStats[]> => {
      const { data: allExtras } = await supabase
        .from("clube_premium_extras")
        .select("*")
        .eq("ativo", true);

      if (!allExtras) return [];

      const stats: ExtraAdoptionStats[] = [];

      for (const extra of allExtras) {
        const { count: totalUsuarios } = await supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("clube_premium", true)
          .eq("estado", "ativo");

        const { count: usuariosAtingiram } = await supabase
          .from("clube_premium_extras_alcancados")
          .select("*", { count: "exact", head: true })
          .eq("extra_id", extra.id)
          .gte("mes_referencia", currentMonth.toISOString().split('T')[0]);

        const percentagemAdesao = totalUsuarios && totalUsuarios > 0
          ? ((usuariosAtingiram || 0) / totalUsuarios) * 100
          : 0;

        const impactoCusto = (usuariosAtingiram || 0) * extra.percentagem * 1000;

        stats.push({
          extra_id: extra.id,
          nome: extra.nome,
          total_usuarios: totalUsuarios || 0,
          usuarios_atingiram: usuariosAtingiram || 0,
          percentagem_adesao: percentagemAdesao,
          impacto_custo: impactoCusto,
        });
      }

      return stats;
    },
  });

  return {
    premiumStats: premiumStats || [],
    distribution,
    adoptionStats: adoptionStats || [],
    isLoading: isLoadingStats || isLoadingAdoption,
  };
}
