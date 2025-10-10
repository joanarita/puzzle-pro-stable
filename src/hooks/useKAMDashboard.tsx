import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, format } from "date-fns";

interface KAMDashboardStats {
  // B2B Priority
  leadsAbertos: number;
  contratosB2BFechados: number;
  consumoTotalkWh: number;
  ganhosEstimados: number;
  
  // B2C Complementary
  contratosB2CDoMes: number;
  redeMGMConvertida: number;
  puzzleProgresso: number;
  
  // Charts data
  pipelineByPhase: { fase: string; kwh: number }[];
  weeklyB2CEvolution: { semana: string; total: number }[];
}

export function useKAMDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["kam-dashboard-stats"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const today = new Date();
      const firstDayOfMonth = startOfMonth(today);

      // 1. Leads B2B em aberto (parceiros + negócios diretos)
      const { data: parceirosAbertos } = await supabase
        .from("b2b_parceiros")
        .select("*")
        .eq("owner_kam_id", user.id)
        .in("estado", ["prospeccao", "proposta"]);

      const { data: negociosAbertos } = await supabase
        .from("b2b_contratos")
        .select("*")
        .eq("id_kam", user.id)
        .eq("origem", "direto")
        .in("estado", ["prospeccao", "proposta"]);

      const leadsAbertos = (parceirosAbertos?.length || 0) + (negociosAbertos?.length || 0);

      // 2. Contratos B2B fechados este mês
      const { data: contratosB2B } = await supabase
        .from("b2b_contratos")
        .select("*")
        .eq("id_kam", user.id)
        .eq("estado", "ganho")
        .gte("created_at", format(firstDayOfMonth, "yyyy-MM-dd"));

      const contratosB2BFechados = contratosB2B?.length || 0;

      // 3. Consumo total kWh do pipeline B2B (leads abertos)
      const consumokWhParceiros = (parceirosAbertos || []).reduce(
        (sum, p) => sum + (p.potencial_estimado_kwh || 0),
        0
      );
      const consumokWhNegocios = (negociosAbertos || []).reduce(
        (sum, n) => sum + (n.cma_kwh || 0),
        0
      );
      const consumoTotalkWh = Math.round(consumokWhParceiros + consumokWhNegocios);

      // 4. Ganhos estimados (comissões sobre kWh fechados)
      const kWhFechados = (contratosB2B || []).reduce(
        (sum, c) => sum + (c.cma_kwh || 0),
        0
      );
      // Assuming average commission of €0.05/kWh
      const ganhosEstimados = Math.round(kWhFechados * 0.05);

      // 5. Contratos B2C do mês
      const { data: registosB2C } = await supabase
        .from("registos_diarios")
        .select("*")
        .eq("user_id", user.id)
        .gte("data_registo", format(firstDayOfMonth, "yyyy-MM-dd"));

      const contratosB2CDoMes = (registosB2C || []).reduce(
        (sum, r) => sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0),
        0
      );

      // 6. Rede MGM convertida (este mês)
      const { data: redeMGM } = await supabase
        .from("rede_mgm")
        .select("*")
        .eq("comercial_id", user.id)
        .eq("estado", "convertido")
        .gte("data_conversao", format(firstDayOfMonth, "yyyy-MM-dd"));

      const redeMGMConvertida = redeMGM?.length || 0;

      // 7. Puzzle progresso
      const { data: puzzleData } = await supabase
        .from("puzzle_progress" as any)
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      const puzzleProgresso = (puzzleData as any)?.pecas_desbloqueadas || 0;

      // 8. Pipeline por fase em kWh (para gráfico)
      const kWhProspeccao = (parceirosAbertos || [])
        .filter(p => p.estado === "prospeccao")
        .reduce((sum, p) => sum + (p.potencial_estimado_kwh || 0), 0) +
        (negociosAbertos || [])
        .filter(n => n.estado === "prospeccao")
        .reduce((sum, n) => sum + (n.cma_kwh || 0), 0);

      const kWhProposta = (parceirosAbertos || [])
        .filter(p => p.estado === "proposta")
        .reduce((sum, p) => sum + (p.potencial_estimado_kwh || 0), 0) +
        (negociosAbertos || [])
        .filter(n => n.estado === "proposta")
        .reduce((sum, n) => sum + (n.cma_kwh || 0), 0);

      const pipelineByPhase = [
        { fase: "Prospecção", kwh: Math.round(kWhProspeccao) },
        { fase: "Proposta", kwh: Math.round(kWhProposta) },
        { fase: "Fechado", kwh: Math.round(kWhFechados) },
      ];

      // 9. Evolução semanal B2C (simplified for now)
      const weeklyB2CEvolution = [
        { semana: "S1", total: Math.floor(contratosB2CDoMes * 0.2) },
        { semana: "S2", total: Math.floor(contratosB2CDoMes * 0.25) },
        { semana: "S3", total: Math.floor(contratosB2CDoMes * 0.3) },
        { semana: "S4", total: Math.ceil(contratosB2CDoMes * 0.25) },
      ];

      const dashboardStats: KAMDashboardStats = {
        leadsAbertos,
        contratosB2BFechados,
        consumoTotalkWh,
        ganhosEstimados,
        contratosB2CDoMes,
        redeMGMConvertida,
        puzzleProgresso,
        pipelineByPhase,
        weeklyB2CEvolution,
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
