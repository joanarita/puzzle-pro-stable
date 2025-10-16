import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface TeamMemberPuzzle {
  user_id: string;
  nome: string;
  role: string;
  pecas_desbloqueadas: number;
  total_pecas: number;
  progresso_pct: number;
  alerta_atraso: boolean;
  is_top_performer: boolean;
}

export interface MissionStats {
  taxa_adesao: number;
  missoes_ativas: number;
  missoes_concluidas: number;
}

export interface CampaignStats {
  taxa_sucesso: number;
  campanhas_ativas: number;
  campanhas_concluidas: number;
}

export function useCoordinationPuzzle(role?: string) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch global puzzle average
  const { data: puzzleGlobal, isLoading: loadingGlobal } = useQuery({
    queryKey: ["coordination-puzzle-global", role],
    queryFn: async () => {
      let query = supabase
        .from("puzzle_progress" as any)
        .select("pecas_desbloqueadas, profiles!inner(role)")
        .in("profiles.role", ["comercial", "kam"]);

      if (role && role !== "all") {
        query = query.eq("profiles.role", role);
      }

      const { data: progressData } = await query;

      const totalPieces = 20;
      const avgPieces = progressData && progressData.length > 0
        ? progressData.reduce((sum: number, p: any) => sum + (p.pecas_desbloqueadas || 0), 0) / progressData.length
        : 0;

      return {
        media_pecas: Math.round(avgPieces * 10) / 10,
        progresso_pct: Math.round((avgPieces / totalPieces) * 100),
        total_comerciais: progressData?.length || 0,
      };
    },
  });

  // Fetch team members puzzle progress
  const { data: teamMembers = [], isLoading: loadingTeam } = useQuery({
    queryKey: ["coordination-puzzle-team", role],
    queryFn: async () => {
      let query = supabase
        .from("profiles")
        .select("user_id, nome, role")
        .in("role", ["comercial", "kam"])
        .eq("estado", "ativo");

      if (role && role !== "all") {
        query = query.eq("role", role);
      }

      const { data: profiles } = await query;
      if (!profiles) return [];

      const { data: progressData } = await supabase
        .from("puzzle_progress" as any)
        .select("user_id, pecas_desbloqueadas")
        .in("user_id", profiles.map((p) => p.user_id));

      const totalPieces = 20;
      const now = new Date();
      const currentDay = now.getDate();
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const isMidPeriod = currentDay >= daysInMonth / 2;

      const teamData: TeamMemberPuzzle[] = profiles.map((profile) => {
        const progress = (progressData as any)?.find((p: any) => p.user_id === profile.user_id);
        const pecas = (progress as any)?.pecas_desbloqueadas || 0;
        const progresso_pct = Math.round((pecas / totalPieces) * 100);
        const alerta_atraso = isMidPeriod && progresso_pct < 50;

        return {
          user_id: profile.user_id,
          nome: profile.nome || "Sem nome",
          role: profile.role,
          pecas_desbloqueadas: pecas,
          total_pecas: totalPieces,
          progresso_pct,
          alerta_atraso,
          is_top_performer: pecas >= 15, // Top performers have 15+ pieces
        };
      });

      // Sort by pieces unlocked (descending)
      return teamData.sort((a, b) => b.pecas_desbloqueadas - a.pecas_desbloqueadas);
    },
  });

  // Fetch mission stats
  const { data: missionStats, isLoading: loadingMissions } = useQuery({
    queryKey: ["coordination-mission-stats"],
    queryFn: async () => {
      const { data: missoes } = await supabase
        .from("missions" as any)
        .select("*");

      const { data: conquistas } = await supabase
        .from("conquistas" as any)
        .select("tipo")
        .eq("tipo", "missao_concluida");

      const ativas = missoes?.filter((m: any) => m.ativo).length || 0;
      const concluidas = conquistas?.length || 0;
      const total = missoes?.length || 1;

      return {
        taxa_adesao: Math.round((ativas / total) * 100),
        missoes_ativas: ativas,
        missoes_concluidas: concluidas,
      } as MissionStats;
    },
  });

  // Fetch campaign stats
  const { data: campaignStats, isLoading: loadingCampaigns } = useQuery({
    queryKey: ["coordination-campaign-stats"],
    queryFn: async () => {
      const { data: campanhas } = await supabase
        .from("campaigns" as any)
        .select("*");

      const ativas = campanhas?.filter((c: any) => c.ativo && new Date(c.data_fim) > new Date()).length || 0;
      const concluidas = campanhas?.filter((c: any) => !c.ativo || new Date(c.data_fim) <= new Date()).length || 0;
      const total = campanhas?.length || 1;

      return {
        taxa_sucesso: Math.round((concluidas / total) * 100),
        campanhas_ativas: ativas,
        campanhas_concluidas: concluidas,
      } as CampaignStats;
    },
  });

  // Fetch team history
  const { data: teamHistory = [], isLoading: loadingHistory } = useQuery({
    queryKey: ["coordination-puzzle-history"],
    queryFn: async () => {
      const { data } = await supabase
        .from("conquistas" as any)
        .select("*, profiles!inner(nome)")
        .order("data", { ascending: false })
        .limit(50);

      return data || [];
    },
  });

  // Helper function to fetch mission progress
  const fetchMissionProgress = async (missoes: any[]): Promise<any[]> => {
    const results: any[] = [];
    for (const m of missoes) {
      const lojaResult: any = await (supabase as any).from("lojas").select("nome").eq("id", m.loja_id).maybeSingle();
      const usersResult: any = await (supabase as any).from("profiles").select("user_id, nome, role").eq("estado", "ativo").in("role", ["comercial", "kam"]);
      const users: any[] = usersResult.data || [];
      
      const collabs: any[] = [];
      for (const u of users) {
        const countResult: any = await (supabase as any).from("registos_diarios").select("*", { count: "exact", head: true }).eq("user_id", u.user_id).gte("data", m.data_inicio).lte("data", m.data_fim || new Date().toISOString());
        const cnt: number = countResult.count || 0;
        collabs.push({ user_id: u.user_id, nome: u.nome, role: u.role, progresso: cnt, concluida: cnt >= m.meta_valor });
      }
      
      const totalProg = collabs.reduce((s: number, c: any) => s + c.progresso, 0);
      const avgProg = collabs.length > 0 ? totalProg / collabs.length : 0;
      results.push({ ...m, collaborators: collabs, progresso_global: avgProg, loja_nome: lojaResult.data?.nome });
    }
    return results;
  };

  // Helper function to fetch campaign progress
  const fetchCampaignProgress = async (campanhas: any[]): Promise<any[]> => {
    const results: any[] = [];
    for (const c of campanhas) {
      const lojaResult: any = await (supabase as any).from("lojas").select("nome").eq("id", c.loja_id).maybeSingle();
      const usersResult: any = await (supabase as any).from("profiles").select("user_id, nome, role").eq("estado", "ativo").in("role", ["comercial", "kam"]);
      const users: any[] = usersResult.data || [];
      
      const collabs: any[] = [];
      for (const u of users) {
        const countResult: any = await (supabase as any).from("registos_diarios").select("*", { count: "exact", head: true }).eq("user_id", u.user_id).gte("data", c.data_inicio).lte("data", c.data_fim || new Date().toISOString());
        const cnt: number = countResult.count || 0;
        collabs.push({ user_id: u.user_id, nome: u.nome, role: u.role, progresso: cnt, concluida: cnt >= c.meta_valor });
      }
      
      const totalProg = collabs.reduce((s: number, x: any) => s + x.progresso, 0);
      const avgProg = collabs.length > 0 ? totalProg / collabs.length : 0;
      const coletivo = c.tipo === "colaborativa" ? totalProg : null;
      results.push({ ...c, collaborators: collabs, progresso_global: avgProg, progresso_coletivo: coletivo, loja_nome: lojaResult.data?.nome });
    }
    return results;
  };

  const { data: activeMissions = [], isLoading: loadingActiveMissions } = useQuery<any[]>({
    queryKey: ["coordination-active-missions", role],
    queryFn: async () => {
      const missionResult: any = await (supabase as any).from("missoes").select("*").eq("ativo", true).gte("data_fim", new Date().toISOString());
      const missoes: any[] = missionResult.data || [];
      if (missoes.length === 0) return [];
      return fetchMissionProgress(missoes);
    },
  });

  const { data: activeCampaigns = [], isLoading: loadingActiveCampaigns } = useQuery<any[]>({
    queryKey: ["coordination-active-campaigns", role],
    queryFn: async () => {
      const campaignResult: any = await (supabase as any).from("campanhas").select("*").eq("ativo", true).gte("data_fim", new Date().toISOString());
      const campanhas: any[] = campaignResult.data || [];
      if (campanhas.length === 0) return [];
      return fetchCampaignProgress(campanhas);
    },
  });

  // Check for alerts and create notifications
  const { data: alerts = [] } = useQuery({
    queryKey: ["coordination-puzzle-alerts"],
    queryFn: async () => {
      const notifications: any[] = [];

      // Check campaign progress (80%+)
      activeCampaigns.forEach((campanha: any) => {
        const progressPct = (campanha.progresso_global / campanha.meta_valor) * 100;
        if (progressPct >= 80 && progressPct < 100) {
          notifications.push({
            type: "campaign_progress",
            message: `⚡ ${campanha.loja_nome || "Equipa"} atingiu ${Math.round(progressPct)}% da campanha ${campanha.titulo}`,
            severity: "info",
            campaign_id: campanha.id,
          });
        }
      });

      // Check completed missions
      activeMissions.forEach((missao: any) => {
        missao.collaborators?.forEach((collab: any) => {
          if (collab.concluida) {
            notifications.push({
              type: "mission_completed",
              message: `🎯 ${collab.nome} concluiu a missão ${missao.titulo}`,
              severity: "success",
              mission_id: missao.id,
              user_id: collab.user_id,
            });
          }
        });
      });

      return notifications;
    },
    enabled: activeMissions.length > 0 || activeCampaigns.length > 0,
  });

  // Create reinforcement mission
  const createReinforcementMission = useMutation({
    mutationFn: async (userId: string) => {
      const { data: profile } = await supabase
        .from("profiles")
        .select("nome, role")
        .eq("user_id", userId)
        .single();

      const { error } = await supabase.from("missions" as any).insert({
        titulo: `Missão de Reforço - ${profile?.nome}`,
        descricao: "Missão especial de recuperação para alcançar objetivos",
        tipo: "reforco",
        objetivo: 5,
        progresso: 0,
        recompensa: "3 peças do puzzle",
        pontos: 150,
        ativo: true,
        role_especifico: profile?.role,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coordination-mission-stats"] });
      toast({
        title: "Missão de Reforço Criada",
        description: "A missão foi ativada com sucesso",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao Criar Missão",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    puzzleGlobal,
    teamMembers,
    missionStats,
    campaignStats,
    teamHistory,
    activeMissions,
    activeCampaigns,
    alerts,
    loadingGlobal,
    loadingTeam,
    loadingMissions,
    loadingCampaigns,
    loadingHistory,
    loadingActiveMissions,
    loadingActiveCampaigns,
    createReinforcementMission,
  };
}
