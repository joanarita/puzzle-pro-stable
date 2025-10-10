import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface StrategicStats {
  missions: {
    total: number;
    active: number;
    completed: number;
    completion_rate: number;
  };
  campaigns: {
    total: number;
    active: number;
    completed: number;
    completion_rate: number;
  };
  participation: Array<{
    user_id: string;
    nome: string;
    role: string;
    missions_completed: number;
    campaigns_completed: number;
    total_participations: number;
  }>;
}

export function useStrategicStats() {
  const { data: stats, isLoading } = useQuery<StrategicStats>({
    queryKey: ["strategic-stats"],
    queryFn: async () => {
      // Fetch missions stats
      const missionsResult: any = await (supabase as any).from("missoes").select("*");
      const missoes = missionsResult.data || [];
      
      const activeMissions = missoes.filter((m: any) => m.ativo && new Date(m.data_fim) > new Date()).length;
      const completedMissions = missoes.filter((m: any) => !m.ativo || new Date(m.data_fim) <= new Date()).length;
      const missionsCompletionRate = missoes.length > 0 ? Math.round((completedMissions / missoes.length) * 100) : 0;

      // Fetch campaigns stats
      const campaignsResult: any = await (supabase as any).from("campanhas").select("*");
      const campanhas = campaignsResult.data || [];
      
      const activeCampaigns = campanhas.filter((c: any) => c.ativo && new Date(c.data_fim) > new Date()).length;
      const completedCampaigns = campanhas.filter((c: any) => !c.ativo || new Date(c.data_fim) <= new Date()).length;
      const campaignsCompletionRate = campanhas.length > 0 ? Math.round((completedCampaigns / campanhas.length) * 100) : 0;

      // Fetch participation ranking
      const profilesResult: any = await (supabase as any).from("profiles").select("user_id, nome, role").in("role", ["comercial", "kam"]).eq("estado", "ativo");
      const profiles = profilesResult.data || [];

      const participation = await Promise.all(
        profiles.map(async (profile: any) => {
          // Count completed missions via conquistas
          const missionsCount: any = await (supabase as any)
            .from("conquistas")
            .select("*", { count: "exact", head: true })
            .eq("user_id", profile.user_id)
            .eq("tipo", "missao_concluida");

          // Count completed campaigns via conquistas
          const campaignsCount: any = await (supabase as any)
            .from("conquistas")
            .select("*", { count: "exact", head: true })
            .eq("user_id", profile.user_id)
            .eq("tipo", "campanha_completa");

          const missionsCompleted = missionsCount.count || 0;
          const campaignsCompleted = campaignsCount.count || 0;

          return {
            user_id: profile.user_id,
            nome: profile.nome,
            role: profile.role,
            missions_completed: missionsCompleted,
            campaigns_completed: campaignsCompleted,
            total_participations: missionsCompleted + campaignsCompleted,
          };
        })
      );

      // Sort by total participations
      participation.sort((a, b) => b.total_participations - a.total_participations);

      return {
        missions: {
          total: missoes.length,
          active: activeMissions,
          completed: completedMissions,
          completion_rate: missionsCompletionRate,
        },
        campaigns: {
          total: campanhas.length,
          active: activeCampaigns,
          completed: completedCampaigns,
          completion_rate: campaignsCompletionRate,
        },
        participation: participation.slice(0, 10), // Top 10
      };
    },
  });

  // Fetch profile-based stats for charts
  const { data: profileStats, isLoading: loadingProfileStats } = useQuery({
    queryKey: ["strategic-profile-stats"],
    queryFn: async () => {
      const comercialResult: any = await (supabase as any)
        .from("conquistas")
        .select("user_id, profiles!inner(role)")
        .eq("profiles.role", "comercial")
        .in("tipo", ["missao_concluida", "campanha_completa"]);

      const kamResult: any = await (supabase as any)
        .from("conquistas")
        .select("user_id, profiles!inner(role)")
        .eq("profiles.role", "kam")
        .in("tipo", ["missao_concluida", "campanha_completa"]);

      const comercialCount = comercialResult.data?.length || 0;
      const kamCount = kamResult.data?.length || 0;

      return [
        { name: "Comerciais", value: comercialCount },
        { name: "KAMs", value: kamCount },
      ];
    },
  });

  // Fetch store distribution
  const { data: storeStats, isLoading: loadingStoreStats } = useQuery({
    queryKey: ["strategic-store-stats"],
    queryFn: async () => {
      const storesResult: any = await (supabase as any).from("lojas").select("id, nome");
      const stores = storesResult.data || [];

      const storeData = await Promise.all(
        stores.map(async (store: any) => {
          // Count missions for this store
          const missionsCount: any = await (supabase as any)
            .from("missoes")
            .select("*", { count: "exact", head: true })
            .eq("loja_id", store.id);

          // Count campaigns for this store
          const campaignsCount: any = await (supabase as any)
            .from("campanhas")
            .select("*", { count: "exact", head: true })
            .eq("loja_id", store.id);

          return {
            name: store.nome,
            missoes: missionsCount.count || 0,
            campanhas: campaignsCount.count || 0,
            total: (missionsCount.count || 0) + (campaignsCount.count || 0),
          };
        })
      );

      return storeData.filter((s) => s.total > 0).sort((a, b) => b.total - a.total);
    },
  });

  return {
    stats,
    profileStats,
    storeStats,
    isLoading: isLoading || loadingProfileStats || loadingStoreStats,
  };
}
