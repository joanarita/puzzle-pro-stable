import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export interface Mission {
  id: string;
  titulo: string;
  descricao: string;
  tipo: string;
  objetivo: number;
  progresso: number;
  recompensa: string;
  pontos: number;
  ativo: boolean;
  role_especifico?: string;
  atribuida_direcao?: boolean;
  atribuida_em?: string;
}

export interface Campaign {
  id: string;
  nome: string;
  descricao: string;
  tipo: string;
  meta_total: number;
  progresso_atual: number;
  data_inicio: string;
  data_fim: string;
  ativo: boolean;
  recompensa: string;
}

export interface ContratoMensal {
  total_contratos: number;
  comissao: number;
  clube_premium_bruto: number;
  clube_premium_liquido: number;
}

export interface Conquista {
  id: string;
  descricao: string;
  tipo: string;
  pontos: number;
  data: string;
  recompensa?: string;
}

export function usePuzzleMagicoModule() {
  const { toast } = useToast();
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const currentMonth = format(new Date(), "yyyy-MM-01");

  // Fetch missões ativas via missoes_visiveis (assigned by Direction)
  const { data: missoes = [], isLoading: loadingMissoes } = useQuery({
    queryKey: ["missoes-ativas", profile?.user_id],
    queryFn: async () => {
      if (!profile?.user_id) return [];

      const { data, error } = await supabase
        .from("missoes_visiveis")
        .select(`
          missao_id,
          atribuida_em,
          missoes_estrategicas (
            id,
            titulo,
            descricao,
            tipo,
            meta_valor,
            meta_tipo,
            recompensa_tipo,
            recompensa_valor,
            ativa,
            publico_alvo,
            created_by
          )
        `)
        .eq('user_id', profile.user_id);

      if (error) throw error;
      
      // Transform data and filter active missions
      const missions = (data || [])
        .map((item: any) => {
          const mission = item.missoes_estrategicas;
          if (!mission || !mission.ativa) return null;
          
          return {
            id: mission.id,
            titulo: mission.titulo,
            descricao: mission.descricao || '',
            tipo: mission.tipo,
            objetivo: mission.meta_valor,
            progresso: 0, // Will be updated by progress tracking
            recompensa: mission.recompensa_tipo,
            pontos: mission.recompensa_valor || 0,
            ativo: mission.ativa,
            role_especifico: mission.publico_alvo,
            atribuida_direcao: true,
            atribuida_em: item.atribuida_em,
          } as Mission;
        })
        .filter(Boolean);
      
      return missions as Mission[];
    },
    enabled: !!profile?.user_id,
  });

  // Fetch campanhas ativas
  const { data: campanhas = [], isLoading: loadingCampanhas } = useQuery({
    queryKey: ["campanhas-ativas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns" as any)
        .select("*")
        .eq("ativo", true)
        .gte("data_fim", new Date().toISOString());

      if (error) throw error;
      return ((data || []) as any[]) as Campaign[];
    },
    enabled: !!profile,
  });

  // Fetch contratos do mês
  const { data: contratosMes, isLoading: loadingContratos } = useQuery({
    queryKey: ["contratos-mes", currentMonth, profile?.user_id],
    queryFn: async () => {
      // Buscar total de contratos do mês
      const { data: contratos, error: contratosError } = await supabase
        .from("contratos" as any)
        .select("quantidade")
        .eq("user_id", profile?.user_id)
        .gte("data_registo", currentMonth);

      if (contratosError) throw contratosError;

      const totalContratos = (contratos as any[] || []).reduce(
        (acc: number, c: any) => acc + (c?.quantidade || 0),
        0
      );

      // Calcular comissão baseado no role
      const isKAM = profile?.role === "kam";
      const funcaoComissao = isKAM
        ? "calcular_comissao_kam"
        : "calcular_comissao_comercial";

      const { data: comissaoData, error: comissaoError } = await supabase.rpc(
        funcaoComissao,
        {
          contratos: totalContratos,
        }
      );

      if (comissaoError) throw comissaoError;

      // Calcular Clube Premium
      const { data: premiumBruto, error: premiumBrutoError } =
        await supabase.rpc("calcular_clube_premium_bruto", {
          contratos: totalContratos,
        });

      if (premiumBrutoError) throw premiumBrutoError;

      const { data: premiumLiquido, error: premiumLiquidoError } =
        await supabase.rpc("calcular_clube_premium_liquido", {
          contratos: totalContratos,
          extras: true, // Sempre mostrar o máximo possível (35%)
        });

      if (premiumLiquidoError) throw premiumLiquidoError;

      return {
        total_contratos: totalContratos,
        comissao: comissaoData || 0,
        clube_premium_bruto: premiumBruto || 0,
        clube_premium_liquido: premiumLiquido || 0,
      } as ContratoMensal;
    },
    enabled: !!profile?.user_id,
  });

  // Fetch histórico de conquistas
  const { data: historico = [], isLoading: loadingHistorico } = useQuery({
    queryKey: ["conquistas-historico", profile?.user_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conquistas" as any)
        .select("*")
        .eq("user_id", profile?.user_id)
        .order("data", { ascending: false })
        .limit(20);

      if (error) throw error;
      return ((data || []) as any[]) as Conquista[];
    },
    enabled: !!profile?.user_id,
  });

  // Mutation para completar missão
  const completeMission = useMutation({
    mutationFn: async (missionId: string) => {
      // Registar conquista
      const { error: conquistaError } = await supabase
        .from("conquistas" as any)
        .insert({
          user_id: profile?.user_id,
          descricao: "Missão concluída com sucesso!",
          tipo: "missao_concluida",
          pontos: 50, // Pontos base por missão
        });

      if (conquistaError) throw conquistaError;

      // Desbloquear peça do puzzle (simulado)
      const { error: puzzleError } = await supabase
        .from("puzzle_progress" as any)
        .upsert({
          user_id: profile?.user_id,
          puzzle_id: "current-puzzle-id", // TODO: Usar ID do puzzle ativo
          pecas_desbloqueadas: 1,
        });

      if (puzzleError) throw puzzleError;

      return missionId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["missoes-ativas"] });
      queryClient.invalidateQueries({ queryKey: ["conquistas-historico"] });
      toast({
        title: "🎉 Missão Concluída!",
        description: "Desbloqueaste uma nova peça do puzzle!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao completar missão",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Calcular mensagem motivacional para comissões
  const getMensagemMotivacional = () => {
    if (!contratosMes) return "";

    const total = contratosMes.total_contratos;
    const isKAM = profile?.role === "kam";

    // Determinar próximo patamar
    let proximo = 0;
    let aumento = 0;

    if (total < 64) {
      proximo = 64;
      aumento = (64 - total) * 1;
    } else if (total < 84) {
      proximo = 84;
      aumento = (84 - total) * 5;
    } else if (total < 104) {
      proximo = 104;
      aumento = (104 - total) * 7.5;
    } else if (total < 154) {
      proximo = 154;
      aumento = (154 - total) * 10;
    } else {
      return "🔥 Estás no patamar máximo! Cada contrato vale +15€!";
    }

    const faltam = proximo - total;
    return `💪 Faltam ${faltam} contratos para +${aumento.toFixed(2)}€ no próximo patamar!`;
  };

  return {
    missoes,
    campanhas,
    contratosMes,
    historico,
    loadingMissoes,
    loadingCampanhas,
    loadingContratos,
    loadingHistorico,
    completeMission,
    getMensagemMotivacional,
    isKAM: profile?.role === "kam",
  };
}
