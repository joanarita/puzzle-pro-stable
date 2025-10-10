import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface KAMPerformance {
  kam_id: string;
  kam_nome: string;
  total_atividades: number;
  concluidas_prazo: number;
  atrasadas: number;
  taxa_cumprimento: number;
  pontos_gamificacao: number;
}

interface Activity {
  id: string;
  title: string;
  description?: string;
  status: string;
  due_date: string;
  activity_type?: string;
  deal_type: string;
  assigned_to?: string;
  kam_nome?: string;
  deal_name?: string;
}

export function useUnifiedB2BDashboard() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [kamPerformance, setKamPerformance] = useState<KAMPerformance[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [globalMetrics, setGlobalMetrics] = useState<any>(null);

  const isKAM = profile?.role === "kam";
  const isCoordination = profile?.role === "coordenacao" || profile?.role === "direcao";

  // Fetch KAM Performance
  const fetchKAMPerformance = async () => {
    try {
      let query = supabase
        .from("b2b_activities")
        .select(`
          id,
          status,
          due_date,
          assigned_to
        `);

      if (isKAM) {
        query = query.eq("assigned_to", profile?.user_id);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch profiles separately
      const uniqueKamIds = [...new Set(data?.map((a: any) => a.assigned_to).filter(Boolean))];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, nome")
        .in("user_id", uniqueKamIds);

      const profilesMap = new Map(profilesData?.map(p => [p.user_id, p.nome]));

      // Calculate performance metrics
      const performanceMap = new Map<string, any>();

      data?.forEach((activity: any) => {
        const kamId = activity.assigned_to;
        const kamNome = profilesMap.get(kamId) || "Desconhecido";

        if (!performanceMap.has(kamId)) {
          performanceMap.set(kamId, {
            kam_id: kamId,
            kam_nome: kamNome,
            total_atividades: 0,
            concluidas_prazo: 0,
            atrasadas: 0,
            pontos_gamificacao: 0,
          });
        }

        const perf = performanceMap.get(kamId);
        perf.total_atividades++;

        const isOverdue = new Date(activity.due_date) < new Date();
        if (activity.status === "concluida" && !isOverdue) {
          perf.concluidas_prazo++;
        }
        if (isOverdue && activity.status === "pendente") {
          perf.atrasadas++;
        }
      });

      // Fetch gamification points
      const { data: gamifData } = await supabase
        .from("user_gamification_stats")
        .select("user_id, total_points");

      gamifData?.forEach((g: any) => {
        if (performanceMap.has(g.user_id)) {
          performanceMap.get(g.user_id).pontos_gamificacao = g.total_points;
        }
      });

      // Calculate completion rate
      const performance = Array.from(performanceMap.values()).map((p) => ({
        ...p,
        taxa_cumprimento:
          p.total_atividades > 0
            ? (p.concluidas_prazo / p.total_atividades) * 100
            : 0,
      }));

      // Sort by completion rate
      performance.sort((a, b) => b.taxa_cumprimento - a.taxa_cumprimento);

      setKamPerformance(performance);
    } catch (error: any) {
      console.error("Error fetching KAM performance:", error);
      toast({
        title: "Erro",
        description: "Erro ao carregar performance dos KAMs",
        variant: "destructive",
      });
    }
  };

  // Fetch Activities
  const fetchActivities = async () => {
    try {
      let query = supabase
        .from("b2b_activities")
        .select("*")
        .order("due_date", { ascending: true });

      if (isKAM) {
        query = query.eq("assigned_to", profile?.user_id);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch profiles for activities
      const uniqueKamIds = [...new Set(data?.map((a: any) => a.assigned_to).filter(Boolean))];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, nome")
        .in("user_id", uniqueKamIds);

      const profilesMap = new Map(profilesData?.map(p => [p.user_id, p.nome]));

      const activitiesData = data?.map((a: any) => ({
        id: a.id,
        title: a.title,
        description: a.description,
        status: a.status,
        due_date: a.due_date,
        activity_type: a.activity_type,
        deal_type: a.deal_type,
        assigned_to: a.assigned_to,
        kam_nome: profilesMap.get(a.assigned_to) || "Desconhecido",
        deal_name: "", // Would need to join with contracts/partners
      })) || [];

      setActivities(activitiesData);
    } catch (error: any) {
      console.error("Error fetching activities:", error);
    }
  };

  // Calculate Metrics
  const calculateMetrics = () => {
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const followups_criados = activities.filter(
      (a) => new Date(a.due_date) >= oneWeekAgo
    ).length;
    const followups_concluidos = activities.filter(
      (a) => a.status === "concluida"
    ).length;
    const followups_atrasados = activities.filter(
      (a) =>
        new Date(a.due_date) < now && a.status === "pendente"
    ).length;

    const taxa_eficacia =
      followups_criados > 0
        ? (followups_concluidos / followups_criados) * 100
        : 0;

    // Mock evolution data - in real app, query historical data
    const evolucao_semanal = [
      { semana: "Sem 1", criados: 12, concluidos: 10, atrasados: 2 },
      { semana: "Sem 2", criados: 15, concluidos: 13, atrasados: 1 },
      { semana: "Sem 3", criados: 18, concluidos: 15, atrasados: 3 },
      { semana: "Sem 4", criados: followups_criados, concluidos: followups_concluidos, atrasados: followups_atrasados },
    ];

    const comparacao_carteiras = !isKAM
      ? kamPerformance.map((k) => ({
          carteira: k.kam_nome,
          total: k.total_atividades,
          concluidos: k.concluidas_prazo,
          taxa: k.taxa_cumprimento,
        }))
      : undefined;

    setMetrics({
      followups_criados,
      followups_concluidos,
      followups_atrasados,
      taxa_eficacia,
      tempo_medio_conclusao: 3.5, // Mock - calculate from real data
      evolucao_semanal,
      comparacao_carteiras,
    });

    // Global metrics
    const taxa_media_cumprimento =
      kamPerformance.length > 0
        ? kamPerformance.reduce((sum, k) => sum + k.taxa_cumprimento, 0) /
          kamPerformance.length
        : 0;

    const atrasos_por_categoria = activities
      .filter((a) => new Date(a.due_date) < now && a.status === "pendente")
      .reduce((acc: Record<string, number>, a) => {
        const type = a.activity_type || "outros";
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      }, {});

    setGlobalMetrics({
      taxa_media_cumprimento,
      total_contratos_risco: followups_atrasados,
      atrasos_por_categoria,
    });
  };

  // Complete Activity
  const completeActivity = async (activityId: string) => {
    try {
      const { error } = await supabase
        .from("b2b_activities")
        .update({
          status: "concluida",
          completed_at: new Date().toISOString(),
          completed_by: profile?.user_id,
        })
        .eq("id", activityId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Atividade concluída com sucesso!",
      });

      // Refresh data
      await fetchActivities();
      await fetchKAMPerformance();
    } catch (error: any) {
      console.error("Error completing activity:", error);
      toast({
        title: "Erro",
        description: "Erro ao concluir atividade",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchKAMPerformance(), fetchActivities()]);
      setLoading(false);
    };

    if (profile) {
      loadData();
    }
  }, [profile]);

  useEffect(() => {
    if (activities.length > 0 && kamPerformance.length > 0) {
      calculateMetrics();
    }
  }, [activities, kamPerformance]);

  return {
    loading,
    isKAM,
    isCoordination,
    kamPerformance,
    activities,
    metrics,
    globalMetrics,
    completeActivity,
    refresh: async () => {
      await Promise.all([fetchKAMPerformance(), fetchActivities()]);
    },
  };
}
