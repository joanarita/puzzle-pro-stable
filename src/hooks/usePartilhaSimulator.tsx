import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface SimulationResult {
  contratos: number;
  comissaoAtual: number;
  clubePremiumBase: number; // 25%
  clubePremiumMax: number; // 35%
  diferenca: number;
  isPremiumBetter: boolean;
}

export function usePartilhaSimulator() {
  const { profile } = useAuth();
  const [simulatedContracts, setSimulatedContracts] = useState<number>(0);

  // Check if user is Premium member
  const { data: isPremiumMember, isLoading: isLoadingPremium } = useQuery({
    queryKey: ["user-premium-status", profile?.user_id],
    queryFn: async () => {
      if (!profile?.user_id) return false;
      
      const { data, error } = await supabase
        .from("profiles")
        .select("clube_premium")
        .eq("user_id", profile.user_id)
        .single();

      if (error) throw error;
      return data?.clube_premium || false;
    },
    enabled: !!profile?.user_id,
  });

  // Calculate simulation results
  const { data: simulationResult, isLoading: isCalculating } = useQuery({
    queryKey: ["partilha-simulation", simulatedContracts, profile?.user_id, profile?.role],
    queryFn: async () => {
      if (simulatedContracts === 0 || !profile?.role) return null;

      // Get current commission based on role
      const isKAM = profile.role === "kam";
      const rpcFunction = isKAM ? "calcular_comissao_kam" : "calcular_comissao_comercial";
      
      const { data: comissaoData, error: comissaoError } = await supabase.rpc(
        rpcFunction,
        { contratos: simulatedContracts }
      );

      if (comissaoError) throw comissaoError;

      // Calculate Premium Base (25%)
      const { data: premiumBase, error: premiumBaseError } = await supabase.rpc(
        "calcular_clube_premium_liquido",
        { contratos: simulatedContracts, extras: false }
      );

      if (premiumBaseError) throw premiumBaseError;

      // Calculate Premium Max (35%)
      const { data: premiumMax, error: premiumMaxError } = await supabase.rpc(
        "calcular_clube_premium_liquido",
        { contratos: simulatedContracts, extras: true }
      );

      if (premiumMaxError) throw premiumMaxError;

      const comissao = Number(comissaoData) || 0;
      const base = Number(premiumBase) || 0;
      const max = Number(premiumMax) || 0;

      const result: SimulationResult = {
        contratos: simulatedContracts,
        comissaoAtual: comissao,
        clubePremiumBase: base,
        clubePremiumMax: max,
        diferenca: max - comissao,
        isPremiumBetter: max > comissao,
      };

      return result;
    },
    enabled: simulatedContracts > 0 && !!profile?.role,
  });

  return {
    isPremiumMember,
    isLoadingPremium,
    simulatedContracts,
    setSimulatedContracts,
    simulationResult,
    isCalculating,
  };
}
