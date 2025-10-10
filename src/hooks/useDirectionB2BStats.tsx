import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

interface B2BStats {
  totalPropostas: number;
  totalContratos: number;
  taxaConversao: number;
  consumoMedioKwh: number;
  comissoesTotais: number;
  volumeTotalKwh: number;
}

interface TopPartner {
  nome: string;
  totalContratos: number;
  volumeKwh: number;
  comissaoGerada: number;
}

interface KAMPerformance {
  kamNome: string;
  totalContratos: number;
  comissaoGerada: number;
  taxaConversao: number;
}

export const useDirectionB2BStats = () => {
  const [loading, setLoading] = useState(false);
  const [b2bStats, setB2bStats] = useState<B2BStats>({
    totalPropostas: 0,
    totalContratos: 0,
    taxaConversao: 0,
    consumoMedioKwh: 0,
    comissoesTotais: 0,
    volumeTotalKwh: 0
  });
  const [topPartners, setTopPartners] = useState<TopPartner[]>([]);
  const [kamPerformance, setKAMPerformance] = useState<KAMPerformance[]>([]);
  const { toast } = useToast();

  const loadB2BStats = async () => {
    setLoading(true);
    try {
      // Load B2B contracts
      const { data: contratos, error: contratosError } = await supabase
        .from('b2b_contratos')
        .select(`
          *,
          b2b_parceiros(nome)
        `);

      if (contratosError) throw contratosError;

      // Calculate total proposals (all states except closed/won)
      const totalPropostas = contratos?.filter(c => 
        ['prospeccao', 'proposta', 'negociacao'].includes(c.estado || '')
      ).length || 0;

      // Calculate won contracts
      const contratosGanhos = contratos?.filter(c => c.estado === 'ganho') || [];
      const totalContratos = contratosGanhos.length;

      // Calculate conversion rate
      const totalOportunidades = contratos?.length || 1;
      const taxaConversao = totalOportunidades > 0 ? 
        (totalContratos / totalOportunidades) * 100 : 0;

      // Calculate average consumption
      const consumoTotal = contratosGanhos.reduce((sum, c) => 
        sum + (c.cma_kwh || 0), 0);
      const consumoMedioKwh = totalContratos > 0 ? 
        consumoTotal / totalContratos : 0;

      // Calculate total commissions
      const comissoesTotais = contratosGanhos.reduce((sum, c) => 
        sum + (c.comissao_calculada || 0), 0);

      // Calculate total volume
      const volumeTotalKwh = consumoTotal;

      setB2bStats({
        totalPropostas,
        totalContratos,
        taxaConversao,
        consumoMedioKwh,
        comissoesTotais,
        volumeTotalKwh
      });

    } catch (error) {
      console.error('Error loading B2B stats:', error);
      toast({
        title: "Erro ao carregar estatísticas B2B",
        description: "Não foi possível carregar as estatísticas B2B.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadTopPartners = async () => {
    try {
      const { data: parceiros, error } = await supabase
        .from('b2b_parceiros')
        .select(`
          id,
          nome,
          b2b_contratos(
            id,
            estado,
            cma_kwh,
            comissao_calculada
          )
        `)
        .eq('estado', 'fechado_ganho')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const partnerStats = parceiros?.map(parceiro => {
        const contratos = (parceiro.b2b_contratos as any[]) || [];
        const contratosGanhos = contratos.filter(c => c.estado === 'ganho');
        
        return {
          nome: parceiro.nome,
          totalContratos: contratosGanhos.length,
          volumeKwh: contratosGanhos.reduce((sum, c) => sum + (c.cma_kwh || 0), 0),
          comissaoGerada: contratosGanhos.reduce((sum, c) => sum + (c.comissao_calculada || 0), 0)
        };
      })
      .filter(p => p.totalContratos > 0)
      .sort((a, b) => b.volumeKwh - a.volumeKwh)
      .slice(0, 5) || [];

      setTopPartners(partnerStats);
    } catch (error) {
      console.error('Error loading top partners:', error);
    }
  };

  const loadKAMPerformance = async () => {
    try {
      const { data: kams, error } = await supabase
        .from('profiles')
        .select(`
          id,
          nome,
          user_id
        `)
        .eq('role', 'kam')
        .eq('estado', 'ativo');

      if (error) throw error;

      const kamStats = await Promise.all(
        (kams || []).map(async (kam) => {
          const { data: contratos } = await supabase
            .from('b2b_contratos')
            .select('*')
            .eq('id_kam', kam.user_id);

          const totalContratos = contratos?.length || 0;
          const contratosGanhos = contratos?.filter(c => c.estado === 'ganho') || [];
          const comissaoGerada = contratosGanhos.reduce((sum, c) => 
            sum + (c.comissao_calculada || 0), 0);
          const taxaConversao = totalContratos > 0 ?
            (contratosGanhos.length / totalContratos) * 100 : 0;

          return {
            kamNome: kam.nome || 'KAM',
            totalContratos: contratosGanhos.length,
            comissaoGerada,
            taxaConversao
          };
        })
      );

      setKAMPerformance(kamStats.filter(k => k.totalContratos > 0)
        .sort((a, b) => b.comissaoGerada - a.comissaoGerada));
    } catch (error) {
      console.error('Error loading KAM performance:', error);
    }
  };

  const loadAllData = async () => {
    await Promise.all([
      loadB2BStats(),
      loadTopPartners(),
      loadKAMPerformance()
    ]);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  return {
    loading,
    b2bStats,
    topPartners,
    kamPerformance,
    loadAllData
  };
};
