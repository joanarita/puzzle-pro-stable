import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

interface Missao {
  id: string;
  titulo: string;
  descricao?: string;
  tipo: string;
  estado: string;
  prioridade: string;
  data_limite?: string;
  pontos: number;
  created_at: string;
}

interface Conquista {
  id: string;
  tipo: string;
  descricao: string;
  recompensa?: string;
  pontos: number;
  data: string;
}

interface DashboardData {
  missoesHoje: Missao[];
  conquistasSemana: Conquista[];
  proximosDesafios: Missao[];
  totalPontos: number;
  loading: boolean;
}

export const useDashboardComercial = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    missoesHoje: [],
    conquistasSemana: [],
    proximosDesafios: [],
    totalPontos: 0,
    loading: true,
  });

  const fetchDashboardData = async () => {
    if (!user) return;

    try {
      setDashboardData(prev => ({ ...prev, loading: true }));

      // Buscar profile do usuário
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!profile) return;

      // Buscar missões de hoje
      const today = new Date().toISOString().split('T')[0];
      const { data: missoesHoje } = await supabase
        .from('missoes')
        .select('*')
        .eq('user_id', profile.id)
        .or(`data_limite.eq.${today},data_limite.is.null`)
        .in('estado', ['pendente', 'em_progresso'])
        .order('prioridade', { ascending: false })
        .order('created_at', { ascending: true });

      // Buscar conquistas da semana atual
      const startOfWeek = new Date();
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
      const weekStart = startOfWeek.toISOString().split('T')[0];

      const { data: conquistasSemana } = await supabase
        .from('conquistas')
        .select('*')
        .eq('user_id', profile.id)
        .gte('semana', weekStart)
        .order('data_conquista', { ascending: false });

      // Buscar próximos desafios (missões futuras)
      const { data: proximosDesafios } = await supabase
        .from('missoes')
        .select('*')
        .eq('user_id', profile.id)
        .gt('data_limite', today)
        .in('estado', ['pendente', 'em_progresso'])
        .order('data_limite', { ascending: true })
        .limit(5);

      // Calcular total de pontos da semana
      const totalPontos = conquistasSemana?.reduce((acc, conquista) => acc + (conquista.pontos || 0), 0) || 0;

      setDashboardData({
        missoesHoje: missoesHoje || [],
        conquistasSemana: conquistasSemana || [],
        proximosDesafios: proximosDesafios || [],
        totalPontos,
        loading: false,
      });

    } catch (error) {
      console.error('Erro ao buscar dados do dashboard:', error);
      toast.error('Ops! Algo não correu como esperado ao carregar os dados 🔄');
      setDashboardData(prev => ({ ...prev, loading: false }));
    }
  };

  const completarMissao = async (missaoId: string) => {
    try {
      const { error } = await supabase
        .from('missoes')
        .update({ estado: 'concluida' })
        .eq('id', missaoId);

      if (error) throw error;

      // Refetch data para mostrar mudanças
      fetchDashboardData();
      
      // Mostrar feedback visual
      toast.success('🎉 Parabéns! Desbloqueaste uma nova vitória no Puzzle Pro!');

    } catch (error) {
      console.error('Erro ao completar missão:', error);
      toast.error('Hmm… algo não funcionou. Tenta novamente! 🚀');
    }
  };

  useEffect(() => {
    fetchDashboardData();
    
    // Configurar real-time para atualizações automáticas
    const channel = supabase
      .channel('dashboard-comercial-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'missoes'
        },
        () => fetchDashboardData()
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conquistas'
        },
        () => fetchDashboardData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return { 
    missoesHoje: dashboardData.missoesHoje,
    conquistasSemana: dashboardData.conquistasSemana,
    proximosDesafios: dashboardData.proximosDesafios,
    totalPontos: dashboardData.totalPontos,
    loading: dashboardData.loading,
    completarMissao 
  };
};