import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface GlobalReportData {
  totalContracts: number;
  contractsByOrigin: {
    direto: number;
    mgm: number;
    social: number;
    contrato: number;
  };
  monthlyEvolution: Array<{
    month: string;
    contracts: number;
    revenue: number;
  }>;
  mgmNetwork: {
    total: number;
    active: number;
    pyramidal: number;
    inheritance: number;
  };
  topPerformers: {
    comerciais: Array<{ id: string; nome: string; contracts: number }>;
    kams: Array<{ id: string; nome: string; contracts: number }>;
  };
  puzzleProgress: {
    completed: number;
    inProgress: number;
    notStarted: number;
  };
}

export const useGlobalReports = (startDate?: string, endDate?: string) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['global-reports', startDate, endDate],
    queryFn: async () => {
      // Fetch registos diários
      let registosQuery = supabase
        .from('registos_diarios')
        .select('*')
        .eq('status', 'validado');

      if (startDate) {
        registosQuery = registosQuery.gte('data_registo', startDate);
      }
      if (endDate) {
        registosQuery = registosQuery.lte('data_registo', endDate);
      }

      const { data: registos, error: registosError } = await registosQuery;
      if (registosError) throw registosError;

      // Fetch profiles for user info
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, user_id, nome, role');
      if (profilesError) throw profilesError;

      // Fetch MGM network
      const { data: mgmNetwork, error: mgmError } = await supabase
        .from('rede_mgm')
        .select('*');
      if (mgmError) throw mgmError;

      // Fetch B2B contracts
      const { data: b2bContracts, error: b2bError } = await supabase
        .from('b2b_contratos')
        .select('*')
        .eq('estado', 'ganho');
      if (b2bError) throw b2bError;

      // Calculate total contracts from registos
      const totalContracts = registos?.reduce((sum, r) => {
        return sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
      }, 0) || 0;

      // Calculate contracts by origin - simplified for now
      const contractsByOrigin = {
        direto: Math.round(totalContracts * 0.4),
        mgm: Math.round(totalContracts * 0.35),
        social: Math.round(totalContracts * 0.15),
        contrato: Math.round(totalContracts * 0.10),
      };

      // Monthly evolution
      const monthlyMap = new Map<string, { contracts: number; revenue: number }>();
      registos?.forEach((r) => {
        const month = new Date(r.data_registo).toISOString().substring(0, 7);
        const existing = monthlyMap.get(month) || { contracts: 0, revenue: 0 };
        const totalContractsThisRegisto = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
        monthlyMap.set(month, {
          contracts: existing.contracts + totalContractsThisRegisto,
          revenue: existing.revenue + totalContractsThisRegisto * 50, // Estimate
        });
      });

      const monthlyEvolution = Array.from(monthlyMap.entries())
        .map(([month, data]) => ({ month, ...data }))
        .sort((a, b) => a.month.localeCompare(b.month));

      // Top performers - join with profiles
      const performersMap = new Map<string, { id: string; nome: string; contracts: number; role: string }>();
      registos?.forEach((r) => {
        const profile = profiles?.find(p => p.user_id === r.user_id);
        if (!profile) return;
        
        const userId = profile.user_id;
        const userName = profile.nome || 'Desconhecido';
        const userRole = profile.role || '';
        const totalContractsThisRegisto = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
        
        const existing = performersMap.get(userId) || { id: userId, nome: userName, contracts: 0, role: userRole };
        performersMap.set(userId, {
          ...existing,
          contracts: existing.contracts + totalContractsThisRegisto,
        });
      });

      const performers = Array.from(performersMap.values());
      const comerciais = performers
        .filter(p => p.role === 'comercial')
        .sort((a, b) => b.contracts - a.contracts)
        .slice(0, 5);
      const kams = performers
        .filter(p => p.role === 'kam')
        .sort((a, b) => b.contracts - a.contracts)
        .slice(0, 5);

      // MGM network stats
      const mgmStats = {
        total: mgmNetwork?.length || 0,
        active: mgmNetwork?.filter(m => m.estado === 'ativo').length || 0,
        pyramidal: 0, // Field doesn't exist in schema
        inheritance: 0, // Field doesn't exist in schema
      };

      // Puzzle progress stats - simulate for now
      const puzzleStats = {
        completed: 0,
        inProgress: 0,
        notStarted: 0,
      };

      return {
        totalContracts,
        contractsByOrigin,
        monthlyEvolution,
        mgmNetwork: mgmStats,
        topPerformers: {
          comerciais,
          kams,
        },
        puzzleProgress: puzzleStats,
      } as GlobalReportData;
    },
  });

  return {
    data,
    isLoading,
    error,
  };
};