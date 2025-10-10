import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, subDays, format } from "date-fns";

interface CoordinationDashboardStats {
  lojasAtivas: number;
  equipaComercialAtiva: number;
  mgmGlobal: number;
  puzzleGlobalMedia: number;
  pipelineB2BkWh: number;
  kWhFechadosMes: number;
  
  // Charts
  topComerciais: { nome: string; contratos: number }[];
  topKAMs: { nome: string; kwh: number }[];
  contratosPorLoja: { loja: string; total: number }[];
  alertasCriticos: { tipo: string; mensagem: string }[];
}

export function useCoordinationDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["coordination-dashboard-stats"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const today = new Date();
      const firstDayOfMonth = startOfMonth(today);

      // 1. Lojas ativas (simplified)
      const lojasAtivas = 0; // TODO: Implement when lojas table structure is confirmed

      // 2. Equipa comercial ativa
      const { data: comerciais } = await supabase
        .from("profiles")
        .select("*")
        .in("role", ["comercial", "kam"])
        .eq("estado", "ativo");

      const equipaComercialAtiva = comerciais?.length || 0;

      // 3. MGM Global (total de contactos ativos - não convertidos)
      const { count: mgmCount } = await supabase
        .from("rede_mgm")
        .select("*", { count: "exact", head: true })
        .neq("estado", "convertido");

      const mgmGlobal = mgmCount || 0;

      // 4. Puzzle Global (média de progresso)
      const { data: allPuzzleProgress } = await supabase
        .from("puzzle_progress" as any)
        .select("user_id, pecas_desbloqueadas");

      // Count unique users with puzzle progress
      const uniqueUsers = new Set(allPuzzleProgress?.map((p: any) => p.user_id) || []).size;
      const totalPieces = allPuzzleProgress?.reduce((acc: number, p: any) => acc + (p.pecas_desbloqueadas || 0), 0) || 0;
      const avgPieces = equipaComercialAtiva > 0 ? totalPieces / equipaComercialAtiva : 0;
      const puzzleGlobalMedia = Math.round((avgPieces / 20) * 100); // 20 pieces total

      // 5. Top 5 comerciais com mais contratos este mês
      const { data: registosDoMes } = await supabase
        .from("registos_diarios")
        .select("user_id, contratos_energia, contratos_gas, contratos_solares")
        .gte("data_registo", format(firstDayOfMonth, "yyyy-MM-dd"));

      const contratosPorUser = new Map<string, number>();
      (registosDoMes || []).forEach(r => {
        const total = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
        contratosPorUser.set(r.user_id, (contratosPorUser.get(r.user_id) || 0) + total);
      });

      // Get user names
      const topUserIds = Array.from(contratosPorUser.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([userId]) => userId);

      const { data: topUsers } = await supabase
        .from("profiles")
        .select("user_id, nome")
        .in("user_id", topUserIds);

      const topComerciais = topUserIds.map(userId => {
        const user = topUsers?.find(u => u.user_id === userId);
        return {
          nome: user?.nome || "Comercial",
          contratos: contratosPorUser.get(userId) || 0,
        };
      });

      // 6. Pipeline B2B total em kWh (leads abertos)
      const { data: parceirosAbertos } = await supabase
        .from("b2b_parceiros")
        .select("potencial_estimado_kwh")
        .in("estado", ["prospeccao", "proposta"]);

      const { data: negociosAbertos } = await supabase
        .from("b2b_contratos")
        .select("cma_kwh")
        .eq("origem", "direto")
        .in("estado", ["prospeccao", "proposta"]);

      const pipelineB2BkWh = Math.round(
        (parceirosAbertos || []).reduce((sum, p) => sum + (p.potencial_estimado_kwh || 0), 0) +
        (negociosAbertos || []).reduce((sum, n) => sum + (n.cma_kwh || 0), 0)
      );

      // 7. kWh B2B fechados este mês
      const { data: contratosFechados } = await supabase
        .from("b2b_contratos")
        .select("cma_kwh")
        .eq("estado", "ganho")
        .gte("created_at", format(firstDayOfMonth, "yyyy-MM-dd"));

      const kWhFechadosMes = Math.round(
        (contratosFechados || []).reduce((sum, c) => sum + (c.cma_kwh || 0), 0)
      );

      // 8. Top 5 KAMs com mais kWh B2B angariados
      const { data: todosContratos } = await supabase
        .from("b2b_contratos")
        .select("id_kam, cma_kwh")
        .eq("estado", "ganho")
        .gte("created_at", format(firstDayOfMonth, "yyyy-MM-dd"));

      const kWhPorKAM = new Map<string, number>();
      (todosContratos || []).forEach(c => {
        kWhPorKAM.set(c.id_kam, (kWhPorKAM.get(c.id_kam) || 0) + (c.cma_kwh || 0));
      });

      const topKAMIds = Array.from(kWhPorKAM.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([kamId]) => kamId);

      const { data: topKAMsData } = await supabase
        .from("profiles")
        .select("user_id, nome")
        .in("user_id", topKAMIds);

      const topKAMs = topKAMIds.map(kamId => {
        const kam = topKAMsData?.find(k => k.user_id === kamId);
        return {
          nome: kam?.nome || "KAM",
          kwh: Math.round(kWhPorKAM.get(kamId) || 0),
        };
      });

      // 9. Distribuição por loja (simplified)
      const contratosPorLoja = [
        { loja: "Em desenvolvimento", total: 0 }
      ];

      // 10. Alertas críticos
      const alertasCriticos: { tipo: string; mensagem: string }[] = [];

      const dashboardStats: CoordinationDashboardStats = {
        lojasAtivas,
        equipaComercialAtiva,
        mgmGlobal,
        puzzleGlobalMedia,
        pipelineB2BkWh,
        kWhFechadosMes,
        topComerciais,
        topKAMs,
        contratosPorLoja,
        alertasCriticos,
      };

      return dashboardStats;
    },
    refetchInterval: 60000,
  });

  return {
    stats,
    isLoading,
  };
}
