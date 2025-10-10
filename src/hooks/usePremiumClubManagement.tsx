import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import confetti from "canvas-confetti";

export interface TeamMember {
  user_id: string;
  nome: string;
  role: string;
  loja_nome: string;
  clube_premium: boolean;
  contratos_mes: number;
  comissao_atual: number;
}

export function usePremiumClubManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: teamMembers, isLoading } = useQuery({
    queryKey: ["premium-club-members"],
    queryFn: async (): Promise<TeamMember[]> => {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, nome, role, clube_premium, id")
        .in("role", ["comercial", "kam"])
        .eq("estado", "ativo")
        .order("nome");

      if (!profiles) return [];

      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const members: TeamMember[] = [];
      
      for (const profile of profiles) {
        if (!profile.user_id) continue;

        let lojaName = "Sem loja";
        const lojaColabResult = await supabase
          .from("lojas_colaboradores")
          .select("loja_id")
          .eq("colaborador_id", profile.id)
          .is("data_fim", null)
          .limit(1)
          .maybeSingle();

        if (lojaColabResult.data?.loja_id) {
          const lojaResult = await supabase
            .from("lojas")
            .select("nome")
            .eq("id", lojaColabResult.data.loja_id)
            .single();
          
          if (lojaResult.data) lojaName = lojaResult.data.nome;
        }

        // Cast supabase client to avoid deep type inference
        const contractsCount = await (async () => {
          try {
            const result = await (supabase as any)
              .from("contratos")
              .select("id")
              .eq("user_id", profile.user_id)
              .gte("data_registo", startOfMonth.toISOString().split('T')[0]);
            return result.data?.length || 0;
          } catch {
            return 0;
          }
        })();
        let commission = 0;
        
        if (contractsCount > 0) {
          const rpc = profile.role === "kam" ? "calcular_comissao_kam" : "calcular_comissao_comercial";
          const { data } = await supabase.rpc(rpc, { contratos: contractsCount });
          commission = Number(data) || 0;
        }

        members.push({
          user_id: profile.user_id,
          nome: profile.nome || "Sem nome",
          role: profile.role,
          loja_nome: lojaName,
          clube_premium: profile.clube_premium || false,
          contratos_mes: contractsCount,
          comissao_atual: commission,
        });
      }

      return members;
    },
  });

  const togglePremiumMutation = useMutation({
    mutationFn: async ({ userId, newStatus, userName }: { userId: string; newStatus: boolean; userName: string }) => {
      await supabase.from("profiles").update({ clube_premium: newStatus }).eq("user_id", userId);

      const message = newStatus
        ? "🔑 A Coordenação deu-te acesso ao Clube Premium. Bem-vindo ao grupo dos melhores!"
        : "⚠️ O teu acesso ao Clube Premium foi suspenso. Mantém o foco para reconquistar o lugar.";

      await supabase.from("conquistas").insert({
        user_id: userId,
        tipo: newStatus ? "clube_premium_ativado" : "clube_premium_desativado",
        titulo: newStatus ? "Acesso ao Clube Premium" : "Acesso Premium Suspenso",
        descricao: message,
        pontos: 0,
      });

      return { newStatus, userName };
    },
    onSuccess: ({ newStatus, userName }) => {
      if (newStatus) {
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.6 },
          colors: ["#FFD700", "#FFA500", "#FF8C00"],
        });
      }

      toast({
        title: newStatus ? "✨ Acesso Premium Ativado" : "Acesso Premium Desativado",
        description: newStatus ? `${userName} agora faz parte do Clube Premium!` : `Acesso Premium de ${userName} foi suspenso.`,
        variant: newStatus ? "default" : "destructive",
      });

      queryClient.invalidateQueries({ queryKey: ["premium-club-members"] });
      queryClient.invalidateQueries({ queryKey: ["user-premium-status"] });
    },
  });

  return {
    teamMembers,
    isLoading,
    togglePremium: (userId: string, currentStatus: boolean, userName: string) =>
      togglePremiumMutation.mutate({ userId, newStatus: !currentStatus, userName }),
    isToggling: togglePremiumMutation.isPending,
  };
}
