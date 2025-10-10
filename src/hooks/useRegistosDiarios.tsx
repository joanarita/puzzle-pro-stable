import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface RegistoDiario {
  id: string;
  user_id: string;
  data_registo: string;
  contratos_energia: number;
  contratos_gas: number;
  num_at: number;
  contratos_solares: number;
  num_modulos_solares: number;
  pessoas_atendidas: number;
  origem_direto: number;
  origem_mgm: number;
  origem_parceiro_social: number;
  origem_parceiro_contrato: number;
  loja_nome?: string;
  substituicao_ativa: boolean;
  status: 'pendente' | 'aprovado' | 'rejeitado';
  observacoes?: string;
  created_at: string;
  updated_at: string;
  aprovado_por?: string;
  data_aprovacao?: string;
}

export function useRegistosDiarios() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current month registos
  const { data: registos = [], isLoading } = useQuery({
    queryKey: ["registos-diarios"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const firstDayOfMonth = new Date();
      firstDayOfMonth.setDate(1);
      firstDayOfMonth.setHours(0, 0, 0, 0);

      const { data, error } = await supabase
        .from("registos_diarios")
        .select("*")
        .eq("user_id", user.id)
        .gte("data_registo", firstDayOfMonth.toISOString().split('T')[0])
        .order("data_registo", { ascending: false });

      if (error) throw error;
      return data as RegistoDiario[];
    },
  });

  // Get today's registo
  const { data: registoHoje } = useQuery({
    queryKey: ["registo-hoje"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const hoje = new Date().toISOString().split('T')[0];

      const { data, error } = await supabase
        .from("registos_diarios")
        .select("*")
        .eq("user_id", user.id)
        .eq("data_registo", hoje)
        .maybeSingle();

      if (error) throw error;
      return data as RegistoDiario | null;
    },
  });

  // Create or update registo
  const saveRegisto = useMutation({
    mutationFn: async (registo: Partial<RegistoDiario>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      const hoje = new Date().toISOString().split('T')[0];

      // Check if registo exists for today
      const { data: existing } = await supabase
        .from("registos_diarios")
        .select("id")
        .eq("user_id", user.id)
        .eq("data_registo", hoje)
        .maybeSingle();

      if (existing) {
        // Update existing
        const { data, error } = await supabase
          .from("registos_diarios")
          .update(registo)
          .eq("id", existing.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Create new
        const { data, error } = await supabase
          .from("registos_diarios")
          .insert({
            ...registo,
            user_id: user.id,
            data_registo: hoje,
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["registos-diarios"] });
      queryClient.invalidateQueries({ queryKey: ["registo-hoje"] });
      toast({
        title: "✅ Registo guardado",
        description: "O teu registo diário foi guardado com sucesso!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "❌ Erro ao guardar",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Calculate stats
  const totalContratos = registos.reduce((sum, r) => 
    sum + r.contratos_energia + r.contratos_gas + r.contratos_solares, 0);
  
  const contratosAprovados = registos
    .filter(r => r.status === 'aprovado')
    .reduce((sum, r) => sum + r.contratos_energia + r.contratos_gas + r.contratos_solares, 0);
  
  const contratosPendentes = registos
    .filter(r => r.status === 'pendente')
    .reduce((sum, r) => sum + r.contratos_energia + r.contratos_gas + r.contratos_solares, 0);

  return {
    registos,
    registoHoje,
    isLoading,
    saveRegisto: saveRegisto.mutate,
    isSaving: saveRegisto.isPending,
    totalContratos,
    contratosAprovados,
    contratosPendentes,
  };
}
