import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface DailyGoals {
  contratosFechados: number;
  novosContactos: number;
  metaContratos: number;
  metaContactos: number;
  atingiuContratos: boolean;
  atingiuContactos: boolean;
  atingiuMetas: boolean;
  role: 'comercial' | 'kam';
}

export function useDailyMGMGoals() {
  return useQuery({
    queryKey: ["daily-mgm-goals"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      // Get user role
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", user.id)
        .single();

      if (!profile) throw new Error("Profile not found");

      const role = profile.role as 'comercial' | 'kam';
      const metaContratos = role === 'comercial' ? 3 : 2;
      const metaContactos = 5; // Same for both roles

      // Count contracts closed today from MGM origin
      const today = new Date().toISOString().split('T')[0];
      
      const { count: contratosCount } = await supabase
        .from("registos_diarios")
        .select("*", { count: 'exact', head: true })
        .eq("user_id", user.id)
        .eq("status", "aprovado")
        .gte("data_registo", today)
        .lte("data_registo", today + 'T23:59:59');

      const contratosFechados = contratosCount || 0;

      // Count new contacts created today
      const { count: contactosCount } = await supabase
        .from("rede_mgm")
        .select("*", { count: 'exact', head: true })
        .eq("comercial_id", user.id)
        .gte("created_at", today)
        .lte("created_at", today + 'T23:59:59');

      const novosContactos = contactosCount || 0;

      const goals: DailyGoals = {
        contratosFechados,
        novosContactos,
        metaContratos,
        metaContactos,
        atingiuContratos: contratosFechados >= metaContratos,
        atingiuContactos: novosContactos >= metaContactos,
        atingiuMetas: contratosFechados >= metaContratos && novosContactos >= metaContactos,
        role,
      };

      return goals;
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}
