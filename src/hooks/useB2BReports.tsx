import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface B2BLossReason {
  id: string;
  motivo: string;
  categoria: string;
  descricao?: string;
  ativo: boolean;
}

export interface B2BPerformanceKAM {
  id: string;
  kam_id: string;
  mes_ano: string;
  total_parceiros: number;
  total_contratos_diretos: number;
  total_contratos_fechados: number;
  volume_kwh_total: number;
  taxa_conversao: number;
  tempo_medio_pipeline: number;
  kam_nome?: string;
}

export interface B2BKPIs {
  total_contratos_ativos: number;
  volume_total_kwh: number;
  taxa_conversao: number;
  tempo_medio_pipeline: number;
  contratos_pos_venda_pendentes: number;
  alertas_expiracao: number;
}

export interface B2BLossAnalysis {
  motivo: string;
  categoria: string;
  count: number;
  percentage: number;
  volume_perdido_kwh: number;
}

export interface B2BPostSaleAlert {
  contrato_id: string;
  nome_empresa: string;
  kam_nome: string;
  data_fechamento: string;
  proximo_followup: string;
  status_pos_venda: string;
  dias_atraso: number;
}

export function useB2BReports() {
  const [performanceData, setPerformanceData] = useState<B2BPerformanceKAM[]>([]);
  const [lossReasons, setLossReasons] = useState<B2BLossReason[]>([]);
  const [lossAnalysis, setLossAnalysis] = useState<B2BLossAnalysis[]>([]);
  const [postSaleAlerts, setPostSaleAlerts] = useState<B2BPostSaleAlert[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Load loss reasons on mount
  useEffect(() => {
    loadLossReasons();
  }, []);

  const loadLossReasons = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('b2b_motivos_perda')
        .select('*')
        .eq('ativo', true)
        .order('categoria', { ascending: true });

      if (error) throw error;
      setLossReasons(data || []);
    } catch (error) {
      console.error('Error loading loss reasons:', error);
    }
  }, []);

  const getKAMKPIs = useCallback(async (kam_id: string): Promise<B2BKPIs> => {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // Get active contracts
      const { data: activeContracts } = await supabase
        .from('b2b_contratos')
        .select('cma_kwh, created_at')
        .eq('id_kam', kam_id)
        .in('estado', ['prospeccao', 'proposta']);

      // Get closed contracts for conversion rate
      const { data: allContracts } = await supabase
        .from('b2b_contratos')  
        .select('cma_kwh, estado, created_at')
        .eq('id_kam', kam_id);

      // Get post-sale pending contracts (using existing column)
      const { data: postSalePending } = await supabase
        .from('b2b_contratos')
        .select('id')
        .eq('id_kam', kam_id)
        .in('estado', ['ganho', 'fechado_ganho']);

      // Calculate metrics
      const totalAtivos = activeContracts?.length || 0;
      const volumeTotal = allContracts
        ?.filter(c => c.estado === 'ganho' || c.estado === 'fechado_ganho')
        ?.reduce((sum, c) => sum + (c.cma_kwh || 0), 0) || 0;

      const totalContracts = allContracts?.length || 0;
      const closedWon = allContracts?.filter(c => c.estado === 'ganho' || c.estado === 'fechado_ganho')?.length || 0;
      const taxaConversao = totalContracts > 0 ? (closedWon / totalContracts) * 100 : 0;

      // Calculate average pipeline time (simplified using created_at only)
      const closedContracts = allContracts?.filter(c => 
        c.estado === 'ganho' || c.estado === 'fechado_ganho' || 
        c.estado === 'perdido' || c.estado === 'fechado_perdido'
      ) || [];
      
      const tempoMedio = 30; // Default to 30 days for now

      return {
        total_contratos_ativos: totalAtivos,
        volume_total_kwh: volumeTotal,
        taxa_conversao: Math.round(taxaConversao * 100) / 100,
        tempo_medio_pipeline: tempoMedio,
        contratos_pos_venda_pendentes: postSalePending?.length || 0,
        alertas_expiracao: 0 // TODO: Implement expiration alerts
      };
    } catch (error) {
      console.error('Error getting KAM KPIs:', error);
      return {
        total_contratos_ativos: 0,
        volume_total_kwh: 0,
        taxa_conversao: 0,
        tempo_medio_pipeline: 0,
        contratos_pos_venda_pendentes: 0,
        alertas_expiracao: 0
      };
    }
  }, []);

  const getTeamPerformance = useCallback(async (monthsBack: number = 3): Promise<B2BPerformanceKAM[]> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('b2b_performance_kam')
        .select('*')
        .order('mes_ano', { ascending: false })
        .limit(monthsBack * 10); // Rough estimate for multiple KAMs

      if (error) throw error;

      // Get KAM names separately
      const kamIds = [...new Set(data?.map(p => p.kam_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, nome')
        .in('user_id', kamIds);

      const performanceWithNames = (data || []).map(perf => ({
        ...perf,
        kam_nome: profiles?.find(p => p.user_id === perf.kam_id)?.nome || 'Nome não disponível'
      }));

      setPerformanceData(performanceWithNames);
      return performanceWithNames;
    } catch (error) {
      console.error('Error getting team performance:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar performance da equipa",
        variant: "destructive",
      });
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const getLossAnalysis = useCallback(async (monthsBack: number = 6): Promise<B2BLossAnalysis[]> => {
    try {
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - monthsBack);

      // Get loss data from both partners and contracts (simplified)
      const { data: partnerLosses } = await supabase
        .from('b2b_parceiros')
        .select('motivo_perda, potencial_estimado_kwh')
        .eq('estado', 'fechado_perdido')
        .not('motivo_perda', 'is', null)
        .gte('created_at', startDate.toISOString());

      // Combine all losses (contracts don't have motivo_perda yet)
      const allLosses = [
        ...(partnerLosses || []).map(p => ({ 
          motivo_perda: p.motivo_perda, 
          volume: p.potencial_estimado_kwh || 0 
        }))
      ];

      // Aggregate loss data
      const lossMap = new Map<string, { count: number; volume: number }>();
      const totalLosses = allLosses.length;

      allLosses.forEach(loss => {
        const motivo = loss.motivo_perda;
        if (lossMap.has(motivo)) {
          const existing = lossMap.get(motivo)!;
          existing.count++;
          existing.volume += loss.volume;
        } else {
          lossMap.set(motivo, { 
            count: 1, 
            volume: loss.volume
          });
        }
      });

      const analysis = Array.from(lossMap.entries()).map(([motivo, data]) => ({
        motivo,
        categoria: 'outro', // Default category for now
        count: data.count,
        percentage: totalLosses > 0 ? Math.round((data.count / totalLosses) * 100) : 0,
        volume_perdido_kwh: data.volume
      })).sort((a, b) => b.count - a.count);

      setLossAnalysis(analysis);
      return analysis;
    } catch (error) {
      console.error('Error getting loss analysis:', error);
      return [];
    }
  }, []);

  const getPostSaleAlerts = useCallback(async (kam_id?: string): Promise<B2BPostSaleAlert[]> => {
    try {
      let query = supabase
        .from('b2b_contratos')
        .select('id, nome_empresa, created_at')
        .in('estado', ['ganho', 'fechado_ganho']);

      if (kam_id) {
        query = query.eq('id_kam', kam_id);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      // Get KAM names separately
      const kamIds = [...new Set(data?.map(c => kam_id || 'system'))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, nome')
        .in('user_id', kamIds);

      const alerts = (data || []).map(contract => {
        const dataFechamento = new Date(contract.created_at);
        const proximoFollowup = new Date(dataFechamento);
        proximoFollowup.setDate(proximoFollowup.getDate() + 7); // 7 days later
        
        const hoje = new Date();
        const diasAtraso = Math.floor((hoje.getTime() - proximoFollowup.getTime()) / (1000 * 60 * 60 * 24));

        return {
          contrato_id: contract.id,
          nome_empresa: contract.nome_empresa || 'Cliente Direto',
          kam_nome: profiles?.find(p => p.user_id === kam_id)?.nome || 'Nome não disponível',
          data_fechamento: contract.created_at,
          proximo_followup: proximoFollowup.toISOString(),
          status_pos_venda: 'pendente',
          dias_atraso: diasAtraso
        };
      }).filter(alert => alert.dias_atraso >= 0); // Only show current/overdue

      setPostSaleAlerts(alerts);
      return alerts;
    } catch (error) {
      console.error('Error getting post-sale alerts:', error);
      return [];
    }
  }, []);

  const updatePostSaleStatus = useCallback(async (contractId: string, status: string, notes?: string) => {
    try {
      const updates: any = {
        // Use existing columns only
        estado: status === 'completo' ? 'fechado_ganho' : 'ganho'
      };

      const { error } = await supabase  
        .from('b2b_contratos')
        .update(updates)
        .eq('id', contractId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Status pós-venda atualizado",
      });

      // Refresh alerts
      await getPostSaleAlerts();
    } catch (error) {
      console.error('Error updating post-sale status:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar pós-venda",
        variant: "destructive",
      });
    }
  }, [toast, getPostSaleAlerts]);

  const calculatePerformanceForKAM = useCallback(async (kam_id: string) => {
    try {
      const { error } = await supabase.rpc('calculate_kam_performance', { 
        p_kam_id: kam_id 
      });
      
      if (error) throw error;
      
      toast({
        title: "Sucesso",
        description: "Performance calculada com sucesso",
      });
    } catch (error) {
      console.error('Error calculating performance:', error);
      toast({
        title: "Erro", 
        description: "Erro ao calcular performance",
        variant: "destructive",
      });
    }
  }, [toast]);

  return {
    // Data
    performanceData,
    lossReasons,
    lossAnalysis,
    postSaleAlerts,
    isLoading,
    
    // Methods
    getKAMKPIs,
    getTeamPerformance,
    getLossAnalysis,
    getPostSaleAlerts,
    updatePostSaleStatus,
    calculatePerformanceForKAM,
    loadLossReasons
  };
}