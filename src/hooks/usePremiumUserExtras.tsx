import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface UserExtra {
  extra_id: string;
  nome: string;
  percentagem: number;
  valor_alcancado: number;
  data_alcance: string;
}

export function usePremiumUserExtras() {
  const { profile } = useAuth();

  // Get current month
  const currentMonth = new Date();
  currentMonth.setDate(1);
  currentMonth.setHours(0, 0, 0, 0);

  // Fetch user's achieved extras for current month
  const { data: achievedExtras, isLoading } = useQuery({
    queryKey: ["user-premium-extras", profile?.user_id, currentMonth.toISOString()],
    queryFn: async (): Promise<UserExtra[]> => {
      if (!profile?.user_id) return [];

      const { data, error } = await supabase
        .from("clube_premium_extras_alcancados")
        .select(`
          extra_id,
          valor_alcancado,
          data_alcance,
          clube_premium_extras (
            nome,
            percentagem
          )
        `)
        .eq("user_id", profile.user_id)
        .gte("mes_referencia", currentMonth.toISOString().split('T')[0])
        .order("data_alcance", { ascending: false });

      if (error) throw error;

      return (data || []).map((item: any) => ({
        extra_id: item.extra_id,
        nome: item.clube_premium_extras.nome,
        percentagem: item.clube_premium_extras.percentagem,
        valor_alcancado: item.valor_alcancado,
        data_alcance: item.data_alcance,
      }));
    },
    enabled: !!profile?.user_id,
  });

  // Calculate total percentage
  const totalExtraPercentage = achievedExtras?.reduce(
    (acc, extra) => acc + extra.percentagem,
    0
  ) || 0;

  // Base is always 25%, with extras up to 35% total
  const basePercentage = 0.25;
  const currentPercentage = Math.min(basePercentage + totalExtraPercentage, 0.35);
  const remainingPercentage = 0.35 - currentPercentage;

  return {
    achievedExtras: achievedExtras || [],
    isLoading,
    basePercentage,
    totalExtraPercentage,
    currentPercentage,
    remainingPercentage,
    isAtMaximum: currentPercentage >= 0.35,
  };
}
