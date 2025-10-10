import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface StrategicSuggestion {
  id: string;
  id_kam: string;
  id_negocio?: string;
  negocio_tipo?: 'parceiro' | 'contrato';
  tipo: 'prospeccao' | 'pipeline' | 'pos_venda' | 'estrategia' | 'argumentario' | 'diversificacao';
  sugestao_texto: string;
  sugestao_dados?: any;
  prioridade: 'baixa' | 'normal' | 'alta' | 'critica';
  status: 'pendente' | 'aceite' | 'ignorado' | 'executado';
  data_criacao: string;
  data_acao?: string;
  metadata?: any;
  expires_at?: string;
}

export function useStrategicSuggestions(kamId?: string) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch suggestions
  const { data: suggestions = [], isLoading, error } = useQuery({
    queryKey: ['strategic-suggestions', kamId],
    queryFn: async () => {
      let query = supabase
        .from('ia_sugestoes_b2b')
        .select('*')
        .eq('status', 'pendente')
        .order('prioridade', { ascending: false })
        .order('data_criacao', { ascending: false })
        .limit(20);

      if (kamId) {
        query = query.eq('id_kam', kamId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as StrategicSuggestion[];
    },
    enabled: !!kamId,
  });

  // Generate strategic suggestions
  const generateSuggestionsMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('crm-ai-insights', {
        body: {
          type: 'strategic_suggestions',
          kam_id: kamId,
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategic-suggestions'] });
      toast({
        title: "Sugestões Atualizadas",
        description: "Novas sugestões estratégicas foram geradas",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao gerar sugestões",
        variant: "destructive",
      });
    },
  });

  // Accept suggestion
  const acceptSuggestionMutation = useMutation({
    mutationFn: async (suggestionId: string) => {
      const { error } = await supabase
        .from('ia_sugestoes_b2b')
        .update({
          status: 'aceite',
          data_acao: new Date().toISOString(),
        })
        .eq('id', suggestionId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategic-suggestions'] });
      toast({
        title: "Sugestão Aceite",
        description: "Ação registrada com sucesso",
      });
    },
  });

  // Ignore suggestion
  const ignoreSuggestionMutation = useMutation({
    mutationFn: async (suggestionId: string) => {
      const { error } = await supabase
        .from('ia_sugestoes_b2b')
        .update({
          status: 'ignorado',
          data_acao: new Date().toISOString(),
        })
        .eq('id', suggestionId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategic-suggestions'] });
    },
  });

  // Generate sales arguments
  const generateSalesArgumentsMutation = useMutation({
    mutationFn: async (context: { client_name?: string; client_sector?: string; meeting_type?: string }) => {
      const { data, error } = await supabase.functions.invoke('crm-ai-insights', {
        body: {
          type: 'sales_arguments',
          kam_id: kamId,
          meeting_context: context,
        },
      });

      if (error) throw error;
      return data;
    },
  });

  // Generate prospects
  const generateProspectsMutation = useMutation({
    mutationFn: async (filters: { sector?: string; region?: string }) => {
      const { data, error } = await supabase.functions.invoke('crm-ai-insights', {
        body: {
          type: 'prospect_generation',
          kam_id: kamId,
          sector: filters.sector,
          region: filters.region,
        },
      });

      if (error) throw error;
      return data;
    },
  });

  // Get suggestions by type
  const getSuggestionsByType = (type: string) => {
    return suggestions.filter(s => s.tipo === type);
  };

  // Get high priority suggestions
  const getHighPrioritySuggestions = () => {
    return suggestions.filter(s => s.prioridade === 'alta' || s.prioridade === 'critica');
  };

  return {
    suggestions,
    isLoading,
    error,
    generateSuggestions: generateSuggestionsMutation.mutate,
    isGenerating: generateSuggestionsMutation.isPending,
    acceptSuggestion: (id: string) => acceptSuggestionMutation.mutate(id),
    ignoreSuggestion: (id: string) => ignoreSuggestionMutation.mutate(id),
    generateSalesArguments: generateSalesArgumentsMutation.mutate,
    generateProspects: generateProspectsMutation.mutate,
    getSuggestionsByType,
    getHighPrioritySuggestions,
  };
}