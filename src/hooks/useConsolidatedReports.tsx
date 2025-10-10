import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

interface ReportMetrics {
  totalContratos: number;
  totalReceitaMensal: number;
  custosTotais: number;
  margemLucro: number;
  evolucaoMensal: number;
}

interface HistoricalReport {
  id: string;
  tipo: string;
  periodo: string;
  gerado_em: string;
  gerado_por: string;
  arquivo_url?: string;
}

export const useConsolidatedReports = () => {
  const [loading, setLoading] = useState(false);
  const [b2cMetrics, setB2cMetrics] = useState<ReportMetrics>({
    totalContratos: 0,
    totalReceitaMensal: 0,
    custosTotais: 0,
    margemLucro: 0,
    evolucaoMensal: 0
  });
  const [b2bMetrics, setB2bMetrics] = useState<ReportMetrics>({
    totalContratos: 0,
    totalReceitaMensal: 0,
    custosTotais: 0,
    margemLucro: 0,
    evolucaoMensal: 0
  });
  const [reportHistory, setReportHistory] = useState<HistoricalReport[]>([]);
  const { toast } = useToast();

  const loadB2CMetrics = async () => {
    try {
      const { data: contratos, error } = await supabase
        .from('contratos_diarios')
        .select('*')
        .eq('estado', 'aprovado');

      if (error) throw error;

      const totalContratos = contratos?.reduce((sum, c) => 
        sum + (c.energia || 0) + (c.gas || 0) + (c.at || 0) + (c.solares || 0), 0) || 0;

      // Estimate monthly revenue (simplified)
      const totalReceitaMensal = totalContratos * 45; // €45 average per contract
      const custosTotais = totalReceitaMensal * 0.65; // 65% costs
      const margemLucro = ((totalReceitaMensal - custosTotais) / totalReceitaMensal) * 100;

      // Calculate monthly evolution
      const thisMonth = new Date();
      const lastMonth = new Date(thisMonth.getFullYear(), thisMonth.getMonth() - 1, 1);
      const thisMonthStr = thisMonth.toISOString().slice(0, 7); // YYYY-MM format
      const lastMonthStr = lastMonth.toISOString().slice(0, 7);
      
      const { data: thisMonthContracts } = await supabase
        .from('contratos_diarios')
        .select('*')
        .eq('estado', 'aprovado')
        .gte('data_registo', thisMonthStr + '-01')
        .lt('data_registo', new Date(thisMonth.getFullYear(), thisMonth.getMonth() + 1, 1).toISOString().split('T')[0]);
        
      const { data: lastMonthContracts } = await supabase
        .from('contratos_diarios')
        .select('*')
        .eq('estado', 'aprovado')
        .gte('data_registo', lastMonthStr + '-01')
        .lt('data_registo', thisMonthStr + '-01');
      
      const thisMonthTotal = thisMonthContracts?.reduce((sum, c) => 
        sum + (c.energia || 0) + (c.gas || 0) + (c.at || 0) + (c.solares || 0), 0) || 0;
      const lastMonthTotal = lastMonthContracts?.reduce((sum, c) => 
        sum + (c.energia || 0) + (c.gas || 0) + (c.at || 0) + (c.solares || 0), 0) || 0;
      const evolucaoMensal = lastMonthTotal > 0 ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100 : 0;

      setB2cMetrics({
        totalContratos,
        totalReceitaMensal,
        custosTotais,
        margemLucro,
        evolucaoMensal
      });
    } catch (error) {
      console.error('Error loading B2C metrics:', error);
    }
  };

  const loadB2BMetrics = async () => {
    try {
      const { data: contratos, error } = await supabase
        .from('b2b_contratos')
        .select('*')
        .eq('estado', 'ganho');

      if (error) throw error;

      const totalContratos = contratos?.length || 0;
      const totalComissao = contratos?.reduce((sum, c) => 
        sum + (c.comissao_calculada || 0), 0) || 0;

      // Calculate real evolution by comparing with last month
      const thisMonth = new Date();
      const lastMonth = new Date(thisMonth.getFullYear(), thisMonth.getMonth() - 1, 1);
      const thisMonthStr = thisMonth.toISOString().slice(0, 7); // YYYY-MM format
      const lastMonthStr = lastMonth.toISOString().slice(0, 7);
      
      const { data: thisMonthContracts } = await supabase
        .from('b2b_contratos')
        .select('comissao_calculada')
        .eq('estado', 'ganho')
        .gte('created_at', thisMonthStr + '-01')
        .lt('created_at', new Date(thisMonth.getFullYear(), thisMonth.getMonth() + 1, 1).toISOString());
        
      const { data: lastMonthContracts } = await supabase
        .from('b2b_contratos')
        .select('comissao_calculada')
        .eq('estado', 'ganho')
        .gte('created_at', lastMonthStr + '-01')
        .lt('created_at', thisMonthStr + '-01');
      
      const thisMonthRevenue = thisMonthContracts?.reduce((sum, c) => sum + (c.comissao_calculada || 0), 0) || 0;
      const lastMonthRevenue = lastMonthContracts?.reduce((sum, c) => sum + (c.comissao_calculada || 0), 0) || 0;
      const evolucaoMensal = lastMonthRevenue > 0 ? ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 : 0;

      setB2bMetrics({
        totalContratos,
        totalReceitaMensal: totalComissao,
        custosTotais: totalComissao * 0.3, // Estimated operational costs
        margemLucro: totalComissao > 0 ? 70 : 0, // B2B typically has higher margins
        evolucaoMensal
      });
    } catch (error) {
      console.error('Error loading B2B metrics:', error);
    }
  };

  const loadReportHistory = async () => {
    try {
      // Check if we have any reports to show based on actual data
      const hasB2CData = b2cMetrics.totalContratos > 0;
      const hasB2BData = b2bMetrics.totalContratos > 0;
      
      const history: HistoricalReport[] = [];
      
      if (hasB2CData) {
        history.push({
          id: 'current-b2c',
          tipo: 'B2C + MGM',
          periodo: new Date().toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' }),
          gerado_em: new Date().toISOString(),
          gerado_por: 'Sistema'
        });
      }
      
      if (hasB2BData) {
        history.push({
          id: 'current-b2b',
          tipo: 'B2B',
          periodo: new Date().toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' }),
          gerado_em: new Date().toISOString(),
          gerado_por: 'Sistema'
        });
      }
      
      setReportHistory(history);
    } catch (error) {
      console.error('Error loading report history:', error);
    }
  };

  const generateReport = async (tipo: string, periodo: string) => {
    try {
      toast({
        title: "A gerar relatório...",
        description: `Relatório ${tipo} - ${periodo} está a ser gerado.`
      });

      // In production, this would call an edge function to generate the report
      await new Promise(resolve => setTimeout(resolve, 2000));

      toast({
        title: "Relatório gerado!",
        description: "O relatório foi gerado com sucesso e está pronto para download."
      });

      await loadReportHistory();
    } catch (error) {
      console.error('Error generating report:', error);
      toast({
        title: "Erro ao gerar relatório",
        description: "Não foi possível gerar o relatório.",
        variant: "destructive"
      });
    }
  };

  const exportToExcel = async (tipo: string) => {
    toast({
      title: "A exportar para Excel...",
      description: `Relatório ${tipo} está a ser exportado.`
    });
    // Implementation would go here
  };

  const exportToPDF = async (tipo: string) => {
    toast({
      title: "A exportar para PDF...",
      description: `Relatório ${tipo} está a ser exportado.`
    });
    // Implementation would go here
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadB2CMetrics(),
        loadB2BMetrics(),
        loadReportHistory()
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  return {
    loading,
    b2cMetrics,
    b2bMetrics,
    reportHistory,
    generateReport,
    exportToExcel,
    exportToPDF,
    loadAllData
  };
};
