import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface AIInsight {
  type: 'pipeline_analysis' | 'recommendations' | 'patterns' | 'top_priorities';
  generated_at: string;
  summary: string;
  data_summary: {
    total_partners: number;
    total_direct_deals: number;
    total_activities: number;
    conversion_rate: number;
  };
  priorities?: Priority[];
  recommendations?: Recommendation[];
  patterns?: PatternAnalysis;
}

export interface Priority {
  rank: number;
  title: string;
  action: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  related_id?: string;
  related_type?: 'partner' | 'contract';
}

export interface Recommendation {
  action: string;
  type: 'follow_up' | 'recovery' | 'strategy' | 'monitoring' | 'general';
  priority: 'low' | 'medium' | 'high';
  related_id?: string;
}

export interface PatternAnalysis {
  loss_reasons: string[];
  top_sectors: string[];
  conversion_by_source: {
    partners: number;
    direct: number;
  };
  insights: string;
}

export function useCRMAI() {
  const [insights, setInsights] = useState<AIInsight | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const generateInsights = useCallback(async (
    type: AIInsight['type'], 
    kam_id?: string, 
    timeframe?: number
  ) => {
    setIsLoading(true);
    try {
      console.log('Generating AI insights:', { type, kam_id, timeframe });
      
      const { data, error } = await supabase.functions.invoke('crm-ai-insights', {
        body: { type, kam_id, timeframe }
      });

      if (error) {
        console.error('AI insights error:', error);
        throw error;
      }

      console.log('AI insights received:', data);
      setInsights(data);
      
      toast({
        title: "Insights Gerados",
        description: "Análise de IA concluída com sucesso",
      });

      return data;
    } catch (error) {
      console.error('Error generating insights:', error);
      toast({
        title: "Erro na Análise",
        description: "Erro ao gerar insights de IA",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const getPipelineAnalysis = useCallback((kam_id?: string) => {
    return generateInsights('pipeline_analysis', kam_id);
  }, [generateInsights]);

  const getRecommendations = useCallback((kam_id?: string) => {
    return generateInsights('recommendations', kam_id);
  }, [generateInsights]);

  const getPatternAnalysis = useCallback((kam_id?: string) => {
    return generateInsights('patterns', kam_id);
  }, [generateInsights]);

  const getTopPriorities = useCallback((kam_id?: string) => {
    return generateInsights('top_priorities', kam_id);
  }, [generateInsights]);

  const markRecommendationActioned = useCallback(async (recommendationIndex: number) => {
    if (!insights?.recommendations) return;

    // Update local state to mark as actioned
    const updatedInsights = { ...insights };
    if (updatedInsights.recommendations) {
      updatedInsights.recommendations[recommendationIndex] = {
        ...updatedInsights.recommendations[recommendationIndex],
        priority: 'low' as const // Mark as completed/actioned
      };
    }
    setInsights(updatedInsights);

    toast({
      title: "Recomendação Marcada",
      description: "Ação registrada com sucesso",
    });
  }, [insights, toast]);

  return {
    insights,
    isLoading,
    generateInsights,
    getPipelineAnalysis,
    getRecommendations,
    getPatternAnalysis,
    getTopPriorities,
    markRecommendationActioned,
    clearInsights: () => setInsights(null)
  };
}