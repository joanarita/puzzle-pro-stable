import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface PuzzleConfig {
  id?: string;
  nome: string;
  periodo_inicio: string;
  periodo_fim: string;
  num_pecas: number;
  imagem_final_url?: string;
  pecas_especiais: any[];
  ativo: boolean;
}

export interface MissionConfig {
  titulo: string;
  descricao: string;
  tipo: string;
  objetivo: number;
  recompensa: string;
  pontos: number;
  periodo_inicio?: string;
  periodo_fim?: string;
  role_especifico?: string;
  ativo: boolean;
}

export interface RewardAnalytics {
  total_investido: number;
  total_contratos_gerados: number;
  roi_percentual: number;
  recompensas_mais_eficazes: any[];
}

export function useDirectionPuzzle() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all puzzles
  const { data: puzzles = [], isLoading: loadingPuzzles } = useQuery({
    queryKey: ["direction-puzzles"],
    queryFn: async () => {
      const { data } = await supabase
        .from("puzzles" as any)
        .select("*")
        .order("created_at", { ascending: false });
      return data || [];
    },
  });

  // Fetch reward analytics
  const { data: rewardAnalytics, isLoading: loadingAnalytics } = useQuery({
    queryKey: ["direction-reward-analytics"],
    queryFn: async () => {
      // Calculate ROI based on historical data
      const { data: conquistas } = await supabase
        .from("conquistas" as any)
        .select("pontos, user_id");

      const { data: contratos } = await supabase
        .from("registos_diarios")
        .select("user_id, contratos_energia, contratos_gas, contratos_solares");

      const totalInvestido = (conquistas || []).reduce((sum: number, c: any) => sum + (c.pontos || 0) * 0.5, 0); // Assuming €0.50 per point
      const totalContratos = (contratos || []).reduce(
        (sum: number, c: any) =>
          sum + (c.contratos_energia || 0) + (c.contratos_gas || 0) + (c.contratos_solares || 0),
        0
      );

      const avgValorContrato = 150; // Average contract value
      const totalReceita = totalContratos * avgValorContrato;
      const roiPercentual = totalInvestido > 0 ? ((totalReceita - totalInvestido) / totalInvestido) * 100 : 0;

      return {
        total_investido: totalInvestido,
        total_contratos_gerados: totalContratos,
        roi_percentual: Math.round(roiPercentual),
        recompensas_mais_eficazes: [
          { tipo: "Peça Dourada", conversao: 85, roi: 320 },
          { tipo: "Bônus Premium", conversao: 72, roi: 280 },
          { tipo: "Missão Especial", conversao: 68, roi: 245 },
        ],
      } as RewardAnalytics;
    },
  });

  // Premium vs Non-Premium comparison
  const { data: premiumComparison, isLoading: loadingComparison } = useQuery({
    queryKey: ["direction-premium-comparison"],
    queryFn: async () => {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, nome, clube_premium")
        .in("role", ["comercial", "kam"]);

      const { data: conquistas } = await supabase
        .from("conquistas" as any)
        .select("user_id, pontos");

      const premiumUsers = profiles?.filter((p: any) => p.clube_premium) || [];
      const nonPremiumUsers = profiles?.filter((p: any) => !p.clube_premium) || [];

      const calcAvgPoints = (users: any[]) => {
        if (users.length === 0) return 0;
        const totalPoints = users.reduce((sum, u) => {
          const userConquistas = conquistas?.filter((c: any) => c.user_id === u.user_id) || [];
          return sum + userConquistas.reduce((s: number, c: any) => s + (c.pontos || 0), 0);
        }, 0);
        return Math.round(totalPoints / users.length);
      };

      return {
        premium_avg_points: calcAvgPoints(premiumUsers),
        non_premium_avg_points: calcAvgPoints(nonPremiumUsers),
        premium_count: premiumUsers.length,
        non_premium_count: nonPremiumUsers.length,
        performance_diff: calcAvgPoints(premiumUsers) - calcAvgPoints(nonPremiumUsers),
      };
    },
  });

  // Puzzle completion prediction
  const { data: completionPrediction, isLoading: loadingPrediction } = useQuery({
    queryKey: ["direction-completion-prediction"],
    queryFn: async () => {
      const { data: progressData } = await supabase
        .from("puzzle_progress" as any)
        .select("pecas_desbloqueadas, created_at, updated_at");

      if (!progressData || progressData.length === 0) {
        return { dias_estimados: 0, data_prevista: null, confianca: 0 };
      }

      const avgPecas = progressData.reduce((sum: number, p: any) => sum + (p.pecas_desbloqueadas || 0), 0) / progressData.length;
      const totalPecas = 20;
      const pecasRestantes = totalPecas - avgPecas;

      // Simple prediction based on average progress rate
      const diasDecorridos = progressData.reduce((sum: number, p: any) => {
        const inicio = new Date(p.created_at);
        const fim = new Date(p.updated_at);
        return sum + Math.max(1, Math.floor((fim.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)));
      }, 0) / progressData.length;

      const taxaDiaria = avgPecas / Math.max(1, diasDecorridos);
      const diasEstimados = pecasRestantes > 0 ? Math.ceil(pecasRestantes / Math.max(0.1, taxaDiaria)) : 0;

      const dataPrevista = new Date();
      dataPrevista.setDate(dataPrevista.getDate() + diasEstimados);

      return {
        dias_estimados: diasEstimados,
        data_prevista: dataPrevista.toISOString().split("T")[0],
        confianca: Math.min(95, Math.round(60 + (avgPecas / totalPecas) * 35)),
      };
    },
  });

  // Create puzzle
  const createPuzzle = useMutation({
    mutationFn: async (puzzle: PuzzleConfig) => {
      const { error } = await supabase.from("puzzles" as any).insert({
        nome: puzzle.nome,
        periodo_inicio: puzzle.periodo_inicio,
        periodo_fim: puzzle.periodo_fim,
        num_pecas: puzzle.num_pecas,
        imagem_final_url: puzzle.imagem_final_url,
        pecas_especiais: puzzle.pecas_especiais,
        ativo: puzzle.ativo,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["direction-puzzles"] });
      toast({
        title: "Puzzle Criado",
        description: "O novo puzzle foi criado com sucesso",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao Criar Puzzle",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Create mission
  const createMission = useMutation({
    mutationFn: async (mission: MissionConfig) => {
      const { error } = await supabase.from("missions" as any).insert(mission);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["direction-missions"] });
      toast({
        title: "Missão Criada",
        description: "A nova missão foi criada com sucesso",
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

  // Suggest ideal reward
  const suggestReward = (metric: string, objective: number) => {
    const rewardMap: { [key: string]: (obj: number) => string } = {
      contratos: (obj) => {
        if (obj >= 100) return "3 Peças Douradas + Bônus Premium";
        if (obj >= 50) return "2 Peças Douradas";
        if (obj >= 20) return "1 Peça Dourada";
        return "1 Peça Normal";
      },
      kwh: (obj) => {
        if (obj >= 50000) return "5 Peças Douradas + Viagem Equipa";
        if (obj >= 25000) return "3 Peças Douradas";
        if (obj >= 10000) return "2 Peças Douradas";
        return "1 Peça Dourada";
      },
      default: (obj) => {
        if (obj >= 80) return "2 Peças + Bônus";
        return "1 Peça Normal";
      },
    };

    const rewardFn = rewardMap[metric] || rewardMap.default;
    return rewardFn(objective);
  };

  return {
    puzzles,
    rewardAnalytics,
    premiumComparison,
    completionPrediction,
    loadingPuzzles,
    loadingAnalytics,
    loadingComparison,
    loadingPrediction,
    createPuzzle,
    createMission,
    suggestReward,
  };
}
