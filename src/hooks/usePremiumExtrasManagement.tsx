import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface PremiumExtra {
  id: string;
  nome: string;
  descricao: string | null;
  tipo: 'individual' | 'loja' | 'global';
  metrica: string;
  valor_objetivo: number;
  percentagem: number;
  ativo: boolean;
  created_at: string;
}

export interface CreateExtraData {
  nome: string;
  descricao?: string;
  tipo: 'individual' | 'loja' | 'global';
  metrica: string;
  valor_objetivo: number;
  percentagem: number;
}

export function usePremiumExtrasManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all extras
  const { data: extras, isLoading } = useQuery({
    queryKey: ["premium-extras"],
    queryFn: async (): Promise<PremiumExtra[]> => {
      const { data, error } = await supabase
        .from("clube_premium_extras")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as PremiumExtra[];
    },
  });

  // Create extra mutation
  const createExtraMutation = useMutation({
    mutationFn: async (extraData: CreateExtraData) => {
      const { data, error } = await supabase
        .from("clube_premium_extras")
        .insert([extraData])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({
        title: "✨ Extra Criado",
        description: "Nova regra de extra adicionada com sucesso!",
      });
      queryClient.invalidateQueries({ queryKey: ["premium-extras"] });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Não foi possível criar o extra. Tenta novamente.",
        variant: "destructive",
      });
      console.error("Error creating extra:", error);
    },
  });

  // Toggle active mutation
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const { error } = await supabase
        .from("clube_premium_extras")
        .update({ ativo })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      toast({
        title: variables.ativo ? "Extra Ativado" : "Extra Desativado",
        description: variables.ativo
          ? "O extra foi ativado e voltará a contar para os membros Premium."
          : "O extra foi desativado temporariamente.",
      });
      queryClient.invalidateQueries({ queryKey: ["premium-extras"] });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Não foi possível alterar o estado do extra.",
        variant: "destructive",
      });
      console.error("Error toggling extra:", error);
    },
  });

  // Delete extra mutation
  const deleteExtraMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("clube_premium_extras")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Extra Eliminado",
        description: "A regra de extra foi removida permanentemente.",
      });
      queryClient.invalidateQueries({ queryKey: ["premium-extras"] });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Não foi possível eliminar o extra.",
        variant: "destructive",
      });
      console.error("Error deleting extra:", error);
    },
  });

  return {
    extras,
    isLoading,
    createExtra: (data: CreateExtraData) => createExtraMutation.mutate(data),
    isCreating: createExtraMutation.isPending,
    toggleActive: (id: string, ativo: boolean) => toggleActiveMutation.mutate({ id, ativo }),
    isToggling: toggleActiveMutation.isPending,
    deleteExtra: (id: string) => deleteExtraMutation.mutate(id),
    isDeleting: deleteExtraMutation.isPending,
  };
}
