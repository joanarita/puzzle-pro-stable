import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, subMonths, format, startOfWeek, endOfWeek, eachWeekOfInterval } from "date-fns";

interface WeeklyContracts {
  semana: string;
  total: number;
}

interface OrigemDistribution {
  origem: string;
  total: number;
}

interface DashboardStats {
  contratosDoMes: number;
  redeMGMConvertida: number;
  redeMGMAtraso: number;
  puzzleProgresso: number;
  ganhosEstimados: number;
  weeklyEvolution: WeeklyContracts[];
  origemDistribution: OrigemDistribution[];
}

export function useComercialDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["comercial-dashboard-stats"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const today = new Date();
      const firstDayOfMonth = startOfMonth(today);
      const threeMonthsAgo = subMonths(today, 3);

      // 1. Contratos do mês (B2C)
      const { data: registosMes, error: registosError } = await supabase
        .from("registos_diarios")
        .select("*")
        .eq("user_id", user.id)
        .gte("data_registo", format(firstDayOfMonth, "yyyy-MM-dd"));

      if (registosError) throw registosError;

      const contratosDoMes = (registosMes || []).reduce(
        (sum, r) => sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0),
        0
      );

      // 2. Rede MGM convertida em contratos (este mês)
      const { data: mgmConvertida, error: mgmError } = await supabase
        .from("rede_mgm")
        .select("*")
        .eq("comercial_id", user.id)
        .eq("estado", "convertido")
        .gte("data_conversao", format(firstDayOfMonth, "yyyy-MM-dd"));

      if (mgmError) throw mgmError;

      const redeMGMConvertida = mgmConvertida?.length || 0;

      // Check for overdue contacts (non-contacted MGM >7 days)
      const { data: mgmPendente } = await supabase
        .from("rede_mgm")
        .select("*")
        .eq("comercial_id", user.id)
        .neq("estado", "convertido");

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const redeMGMAtraso = (mgmPendente || []).filter(
        c => c.estado === "nao_contactado" && new Date(c.created_at) < sevenDaysAgo
      ).length;

      // 3. Puzzle progresso
      const { data: puzzleData, error: puzzleError } = await supabase
        .from("puzzle_progress" as any)
        .select("*")
        .eq("user_id", user.id);

      if (puzzleError) throw puzzleError;

      const puzzleProgresso = (puzzleData as any)?.[0]?.pecas_desbloqueadas || 0;

      // 4. Ganhos estimados (contratos aprovados * margem)
      const { data: registosAprovados } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .eq("user_id", user.id)
        .eq("status", "validado")
        .gte("data_registo", format(firstDayOfMonth, "yyyy-MM-dd"));

      const contratosAprovados = (registosAprovados || []).reduce(
        (sum, r) => sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0),
        0
      );

      // Get margin from parameters (assuming 50€ average per contract)
      const ganhosEstimados = Math.round(contratosAprovados * 50);

      // 5. Evolução semanal (últimos 3 meses)
      const { data: registos3Meses, error: registos3Error } = await supabase
        .from("registos_diarios")
        .select("*")
        .eq("user_id", user.id)
        .gte("data_registo", format(threeMonthsAgo, "yyyy-MM-dd"))
        .order("data_registo", { ascending: true });

      if (registos3Error) throw registos3Error;

      // Group by week
      const weeklyMap = new Map<string, number>();
      (registos3Meses || []).forEach(r => {
        const date = new Date(r.data_registo);
        const weekStart = startOfWeek(date, { weekStartsOn: 1 });
        const weekKey = format(weekStart, "yyyy-MM-dd");
        const contratos = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
        weeklyMap.set(weekKey, (weeklyMap.get(weekKey) || 0) + contratos);
      });

      const weeklyEvolution: WeeklyContracts[] = Array.from(weeklyMap.entries())
        .map(([semana, total]) => ({ semana: format(new Date(semana), "dd/MM"), total }))
        .sort((a, b) => a.semana.localeCompare(b.semana));

      // 6. Distribuição por origem (mês atual)
      const origemMap = {
        direto: 0,
        mgm: 0,
        social: 0,
        contrato: 0,
      };

      (registosMes || []).forEach(r => {
        origemMap.direto += r.origem_direto || 0;
        origemMap.mgm += r.origem_mgm || 0;
        origemMap.social += r.origem_parceiro_social || 0;
        origemMap.contrato += r.origem_parceiro_contrato || 0;
      });

      const origemDistribution: OrigemDistribution[] = Object.entries(origemMap)
        .filter(([_, total]) => total > 0)
        .map(([origem, total]) => ({
          origem: origem.charAt(0).toUpperCase() + origem.slice(1),
          total,
        }));

      const dashboardStats: DashboardStats = {
        contratosDoMes,
        redeMGMConvertida,
        redeMGMAtraso,
        puzzleProgresso,
        ganhosEstimados,
        weeklyEvolution,
        origemDistribution,
      };

      return dashboardStats;
    },
    refetchInterval: 60000, // Refresh every minute
  });

  return {
    stats,
    isLoading,
  };
}
