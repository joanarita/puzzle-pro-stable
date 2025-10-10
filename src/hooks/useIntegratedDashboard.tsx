import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface DashboardStats {
  personalStats: {
    totalContracts: number;
    weeklyContracts: number;
    monthlyContracts: number;
    mgmContacts: number;
    pendingTasks: number;
  };
  storeStats?: {
    storeName: string;
    totalContracts: number;
    weeklyContracts: number;
    isSubstitute: boolean;
  };
  premiumModel?: {
    isActive: boolean;
    currentPercentage: number;
    estimatedEarnings: number;
    aspirationalEarnings: number;
    message?: string;
  };
  activeMissions: any[];
  activeCampaigns: any[];
  puzzleProgress: {
    completed: number;
    total: number;
    percentage: number;
  };
}

export const useIntegratedDashboard = () => {
  const { data: stats, isLoading, error, refetch } = useQuery({
    queryKey: ['integrated-dashboard'],
    queryFn: async () => {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Get user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (!profile) throw new Error('Profile not found');

      // Personal stats from validated registos
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data: personalRegistos } = await supabase
        .from('registos_diarios')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'validado')
        .gte('data_registo', thirtyDaysAgo.toISOString().split('T')[0]);

      const totalContracts = personalRegistos?.reduce((sum, r) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0
      ) || 0;

      const weeklyContracts = personalRegistos
        ?.filter(r => new Date(r.data_registo) >= sevenDaysAgo)
        .reduce((sum, r) => 
          sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0
        ) || 0;

      const monthlyContracts = totalContracts;

      // MGM contacts
      const { data: mgmContacts } = await supabase
        .from('rede_mgm')
        .select('*')
        .eq('comercial_id', user.id)
        .eq('estado', 'ativo');

      // Check if user is substitute - disabled for now
      const activeSubstitution = null;

      let storeStats = undefined;
      if (activeSubstitution) {
        // Get store registos for substitute period
        const { data: storeRegistos } = await supabase
          .from('registos_diarios')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'validado')
          .gte('data_registo', (activeSubstitution.ausencias as any)?.data_inicio)
          .lte('data_registo', (activeSubstitution.ausencias as any)?.data_fim || new Date().toISOString());

        const storeContracts = storeRegistos?.reduce((sum, r) => 
          sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0
        ) || 0;

        const weeklyStoreContracts = storeRegistos
          ?.filter(r => new Date(r.data_registo) >= sevenDaysAgo)
          .reduce((sum, r) => 
            sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0
          ) || 0;

        storeStats = {
          storeName: personalRegistos?.[0]?.loja_nome || 'Loja em Substituição',
          totalContracts: storeContracts,
          weeklyContracts: weeklyStoreContracts,
          isSubstitute: true,
        };
      }

      // Check premium model status
      const { data: premiumStatus } = await supabase
        .from('modelo_partilha_usuarios')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      const { data: shareConfig } = await supabase
        .from('modelo_partilha_config')
        .select('*')
        .single();

      const estimatedRevenue = monthlyContracts * 50; // €50 per contract estimate
      const currentPercentage = premiumStatus?.ativo ? premiumStatus.percentagem_atual : (shareConfig?.percentagem_base || 25);
      const aspirationalPercentage = shareConfig?.percentagem_maxima || 35;

      const estimatedEarnings = estimatedRevenue * (currentPercentage / 100);
      const aspirationalEarnings = estimatedRevenue * (aspirationalPercentage / 100);

      const premiumModel = {
        isActive: premiumStatus?.ativo || false,
        currentPercentage,
        estimatedEarnings,
        aspirationalEarnings,
        message: !premiumStatus?.ativo 
          ? `💡 Se estivesses no Modelo Premium estarias a receber ${aspirationalEarnings.toFixed(2)}€ este mês!`
          : undefined,
      };

      // Active missions
      const { data: activeMissions } = await supabase
        .from('missoes_estrategicas')
        .select('*')
        .eq('ativo', true)
        .contains('target_roles', [profile.role]);

      // Active campaigns
      const { data: activeCampaigns } = await supabase
        .from('campanhas')
        .select('*')
        .eq('ativo', true)
        .contains('target_roles', [profile.role])
        .gte('data_fim', new Date().toISOString().split('T')[0]);

      // Puzzle progress - simplified for now (table doesn't exist yet)
      const puzzleProgress = {
        completed: 0,
        total: 20,
        percentage: 0,
      };

      return {
        personalStats: {
          totalContracts,
          weeklyContracts,
          monthlyContracts,
          mgmContacts: mgmContacts?.length || 0,
          pendingTasks: 0, // TODO: Add tasks count
        },
        storeStats,
        premiumModel,
        activeMissions: activeMissions || [],
        activeCampaigns: activeCampaigns || [],
        puzzleProgress,
      } as DashboardStats;
    },
  });

  return {
    stats,
    isLoading,
    error,
    refetch,
  };
};