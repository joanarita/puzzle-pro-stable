import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, startOfQuarter, subMonths, format } from "date-fns";

interface DirectionDashboardStats {
  totalB2CGlobal: number;
  totalB2BkWhAngariados: number;
  kWhB2BFechadosTrimestre: number;
  comissoesPrevistas: number;
  mgmGlobal: number;
  kpisEstrategicos: {
    metaTrimestral: number;
    realizadoTrimestral: number;
    percentual: number;
  };
  
  // Charts
  evolucaoTrimestral: { mes: string; b2c: number; b2bkWh: number }[];
  impactoMGM: { origem: string; total: number }[];
  pipelineB2BConsolidado: { fase: string; kwh: number }[];
}

export function useDirectionDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["direction-dashboard-stats"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const today = new Date();
      const firstDayOfMonth = startOfMonth(today);
      const firstDayOfQuarter = startOfQuarter(today);

      // 1. Total B2C Global (aprovados)
      const { data: registosAprovados } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .eq("status", "validado");

      const totalB2CGlobal = (registosAprovados || []).reduce(
        (sum, r) => sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0),
        0
      );

      // 2. Total B2B kWh angariados (pipeline aberto + fechado)
      const { data: todosContratos } = await supabase
        .from("b2b_contratos")
        .select("cma_kwh, estado");

      const { data: parceiros } = await supabase
        .from("b2b_parceiros")
        .select("potencial_estimado_kwh, estado");

      const kWhContratos = (todosContratos || []).reduce(
        (sum, c) => sum + (c.cma_kwh || 0),
        0
      );
      const kWhParceiros = (parceiros || [])
        .filter(p => p.estado !== "fechado_perdido")
        .reduce((sum, p) => sum + (p.potencial_estimado_kwh || 0), 0);

      const totalB2BkWhAngariados = Math.round(kWhContratos + kWhParceiros);

      // 3. kWh B2B fechados no trimestre
      const { data: contratosFechadosTri } = await supabase
        .from("b2b_contratos")
        .select("cma_kwh")
        .eq("estado", "ganho")
        .gte("created_at", format(firstDayOfQuarter, "yyyy-MM-dd"));

      const kWhB2BFechadosTrimestre = Math.round(
        (contratosFechadosTri || []).reduce((sum, c) => sum + (c.cma_kwh || 0), 0)
      );

      // 4. Comissões previstas (baseado em kWh fechados * €0.05)
      const comissoesPrevistas = Math.round(kWhB2BFechadosTrimestre * 0.05);

      // 5. MGM Global (total empresa)
      const { count: mgmCount } = await supabase
        .from("rede_mgm")
        .select("*", { count: "exact", head: true })
        .neq("estado", "convertido");

      const mgmGlobal = mgmCount || 0;

      // 6. KPIs Estratégicos (meta vs realizado trimestral em kWh)
      const { data: registosTrimestrais } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .gte("data_registo", format(firstDayOfQuarter, "yyyy-MM-dd"));

      const realizadoTrimestral = (registosTrimestrais || []).reduce(
        (sum, r) => sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0),
        0
      );

      // Meta in kWh (500,000 kWh for the quarter)
      const metaTrimestral = 500000;
      const percentual = Math.round((kWhB2BFechadosTrimestre / metaTrimestral) * 100);

      // 7. Evolução trimestral real B2C vs B2B kWh (last 3 months)
      const { data: registosMes1 } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .gte("data_registo", format(subMonths(today, 3), "yyyy-MM-dd"))
        .lt("data_registo", format(subMonths(today, 2), "yyyy-MM-dd"));

      const { data: registosMes2 } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .gte("data_registo", format(subMonths(today, 2), "yyyy-MM-dd"))
        .lt("data_registo", format(subMonths(today, 1), "yyyy-MM-dd"));

      const { data: registosMes3 } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .gte("data_registo", format(subMonths(today, 1), "yyyy-MM-dd"));

      const { data: b2bMes1 } = await supabase
        .from("b2b_contratos")
        .select("cma_kwh")
        .eq("estado", "ganho")
        .gte("created_at", format(subMonths(today, 3), "yyyy-MM-dd"))
        .lt("created_at", format(subMonths(today, 2), "yyyy-MM-dd"));

      const { data: b2bMes2 } = await supabase
        .from("b2b_contratos")
        .select("cma_kwh")
        .eq("estado", "ganho")
        .gte("created_at", format(subMonths(today, 2), "yyyy-MM-dd"))
        .lt("created_at", format(subMonths(today, 1), "yyyy-MM-dd"));

      const { data: b2bMes3 } = await supabase
        .from("b2b_contratos")
        .select("cma_kwh")
        .eq("estado", "ganho")
        .gte("created_at", format(subMonths(today, 1), "yyyy-MM-dd"));

      const evolucaoTrimestral = [
        {
          mes: format(subMonths(today, 3), "MMM"),
          b2c: (registosMes1 || []).reduce((sum, r) => sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0),
          b2bkWh: Math.round((b2bMes1 || []).reduce((sum, c) => sum + (c.cma_kwh || 0), 0))
        },
        {
          mes: format(subMonths(today, 2), "MMM"),
          b2c: (registosMes2 || []).reduce((sum, r) => sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0),
          b2bkWh: Math.round((b2bMes2 || []).reduce((sum, c) => sum + (c.cma_kwh || 0), 0))
        },
        {
          mes: format(subMonths(today, 1), "MMM"),
          b2c: (registosMes3 || []).reduce((sum, r) => sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0),
          b2bkWh: Math.round((b2bMes3 || []).reduce((sum, c) => sum + (c.cma_kwh || 0), 0))
        },
      ];

      // 8. Impacto MGM (origem de contratos)
      const { data: registosOrigem } = await supabase
        .from("registos_diarios")
        .select("origem_mgm, origem_direto, origem_parceiro_social")
        .gte("data_registo", format(firstDayOfMonth, "yyyy-MM-dd"));

      const totalMGM = (registosOrigem || []).reduce((sum, r) => sum + (r.origem_mgm || 0), 0);
      const totalDireto = (registosOrigem || []).reduce((sum, r) => sum + (r.origem_direto || 0), 0);
      const totalSocial = (registosOrigem || []).reduce((sum, r) => sum + (r.origem_parceiro_social || 0), 0);

      const impactoMGM = [
        { origem: "MGM", total: totalMGM },
        { origem: "Direto", total: totalDireto },
        { origem: "Social", total: totalSocial },
      ];

      // 9. Pipeline B2B Consolidado em kWh
      const kWhProspeccao = (parceiros || [])
        .filter(p => p.estado === "prospeccao")
        .reduce((sum, p) => sum + (p.potencial_estimado_kwh || 0), 0) +
        (todosContratos || [])
        .filter(c => c.estado === "prospeccao")
        .reduce((sum, c) => sum + (c.cma_kwh || 0), 0);

      const kWhProposta = (parceiros || [])
        .filter(p => p.estado === "proposta")
        .reduce((sum, p) => sum + (p.potencial_estimado_kwh || 0), 0) +
        (todosContratos || [])
        .filter(c => c.estado === "proposta")
        .reduce((sum, c) => sum + (c.cma_kwh || 0), 0);

      const kWhFechado = (todosContratos || [])
        .filter(c => c.estado === "ganho")
        .reduce((sum, c) => sum + (c.cma_kwh || 0), 0);

      const pipelineB2BConsolidado = [
        { fase: "Prospecção", kwh: Math.round(kWhProspeccao) },
        { fase: "Proposta", kwh: Math.round(kWhProposta) },
        { fase: "Fechado", kwh: Math.round(kWhFechado) },
      ];

      const dashboardStats: DirectionDashboardStats = {
        totalB2CGlobal,
        totalB2BkWhAngariados,
        kWhB2BFechadosTrimestre,
        comissoesPrevistas,
        mgmGlobal,
        kpisEstrategicos: {
          metaTrimestral,
          realizadoTrimestral,
          percentual,
        },
        evolucaoTrimestral,
        impactoMGM,
        pipelineB2BConsolidado,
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
