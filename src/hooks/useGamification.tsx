import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from '@/hooks/use-toast';

export interface GamificationStats {
  id: string;
  user_id: string;
  total_points: number;
  activities_completed: number;
  current_streak: number;
  best_streak: number;
  puzzle_pieces_unlocked: number;
  current_rank: number | null;
  last_activity_completed: string | null;
  updated_at: string;
}

export interface GamificationLogEntry {
  id: string;
  user_id: string;
  activity_id: string | null;
  points: number;
  reason: string;
  activity_type: string | null;
  metadata: any;
  created_at: string;
}

export interface GamificationParameters {
  id: string;
  parameter_key: string;
  parameter_value: any;
  description: string | null;
}

export interface ActivityWithGamification {
  id: string;
  title: string;
  description: string | null;
  due_date: string;
  status: string;
  completed_at: string | null;
  completed_by: string | null;
  gamification_points: number;
  activity_type: string | null;
}

export const useGamification = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Get user's gamification stats
  const {
    data: userStats,
    isLoading: statsLoading,
    error: statsError
  } = useQuery({
    queryKey: ['gamification-stats', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data, error } = await supabase
        .from('user_gamification_stats')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      return data as GamificationStats | null;
    },
    enabled: !!user?.id
  });

  // Get user's gamification log (recent activities)
  const {
    data: recentActivities,
    isLoading: activitiesLoading
  } = useQuery({
    queryKey: ['gamification-log', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('gamification_log')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return data as GamificationLogEntry[];
    },
    enabled: !!user?.id
  });

  // Get gamification parameters
  const {
    data: parameters,
    isLoading: parametersLoading
  } = useQuery({
    queryKey: ['gamification-parameters'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('gamification_parameters')
        .select('*');

      if (error) throw error;
      return data as GamificationParameters[];
    }
  });

  // Get leaderboard (all users stats for ranking)
  const {
    data: leaderboard,
    isLoading: leaderboardLoading
  } = useQuery({
    queryKey: ['gamification-leaderboard'],
    queryFn: async () => {
      const { data: statsData, error: statsError } = await supabase
        .from('user_gamification_stats')
        .select('*')
        .order('total_points', { ascending: false })
        .limit(20);

      if (statsError) throw statsError;

      // Get profiles separately to avoid relation issues
      const userIds = statsData?.map(stat => stat.user_id) || [];
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, nome, role')
        .in('user_id', userIds);

      if (profilesError) throw profilesError;

      // Combine data
      const leaderboardData = statsData?.map(stat => ({
        ...stat,
        profiles: profilesData?.find(profile => profile.user_id === stat.user_id) || { nome: 'Unknown', role: 'unknown' }
      })) || [];

      return leaderboardData as (GamificationStats & { profiles: { nome: string; role: string } })[];
    }
  });

  // Complete activity mutation
  const completeActivity = useMutation({
    mutationFn: async ({ activityId, completedBy }: { activityId: string; completedBy?: string }) => {
      const { data, error } = await supabase
        .from('b2b_activities')
        .update({
          status: 'concluida',
          completed_at: new Date().toISOString(),
          completed_by: completedBy || user?.id,
          updated_at: new Date().toISOString()
        })
        .eq('id', activityId)
        .select('*, gamification_points')
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      // Invalidate related queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['gamification-stats'] });
      queryClient.invalidateQueries({ queryKey: ['gamification-log'] });
      queryClient.invalidateQueries({ queryKey: ['gamification-leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['activity-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['b2b-activities'] });

      // Show success toast with points
      const points = data.gamification_points || 0;
      toast({
        title: "Atividade Concluída! 🎯",
        description: `Ganhaste ${points} pontos no Puzzle Pro!`,
        duration: 5000,
      });
    },
    onError: (error) => {
      console.error('Error completing activity:', error);
      toast({
        title: "Erro",
        description: "Não foi possível concluir a atividade.",
        variant: "destructive",
      });
    }
  });

  // Helper functions
  const getPuzzleLevel = (points: number) => {
    if (points >= 500) return { level: 'Platinum', color: 'text-purple-600', pieces: 4 };
    if (points >= 300) return { level: 'Gold', color: 'text-yellow-600', pieces: 3 };
    if (points >= 150) return { level: 'Silver', color: 'text-text-secondary', pieces: 2 };
    if (points >= 50) return { level: 'Bronze', color: 'text-orange-600', pieces: 1 };
    return { level: 'Iniciante', color: 'text-text-tertiary', pieces: 0 };
  };

  const getPointsForActivityType = (activityType: string) => {
    const activityPoints = parameters?.find(p => p.parameter_key === 'activity_points')?.parameter_value;
    if (!activityPoints) return 3;
    
    return activityPoints[activityType] || activityPoints.default || 3;
  };

  const getNextPuzzleThreshold = (currentPoints: number) => {
    const thresholds = [50, 150, 300, 500];
    return thresholds.find(threshold => threshold > currentPoints) || null;
  };

  const getUserRank = (userId: string) => {
    if (!leaderboard || !userId) return null;
    
    const userIndex = leaderboard.findIndex(entry => entry.user_id === userId);
    return userIndex >= 0 ? userIndex + 1 : null;
  };

  return {
    // Data
    userStats,
    recentActivities,
    parameters,
    leaderboard,
    
    // Loading states
    statsLoading,
    activitiesLoading,
    parametersLoading,
    leaderboardLoading,
    
    // Mutations
    completeActivity,
    
    // Helper functions
    getPuzzleLevel,
    getPointsForActivityType,
    getNextPuzzleThreshold,
    getUserRank,
    
    // Computed values
    isLoading: statsLoading || parametersLoading,
    error: statsError
  };
};