import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";

export interface PuzzleProgress {
  id: string;
  user_id: string;
  puzzle_id: string;
  pecas_desbloqueadas: number;
  created_at: string;
  updated_at: string;
}

export function usePuzzleMagico() {
  const queryClient = useQueryClient();

  // Get current puzzle progress
  const { data: currentProgress, isLoading: loadingCurrent } = useQuery({
    queryKey: ["puzzle-progress-current"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { pecas_desbloqueadas: 0 };

      const { data, error } = await supabase
        .from("puzzle_progress" as any)
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data || { pecas_desbloqueadas: 0 };
    },
  });

  // Get history from conquistas
  const { data: history = [], isLoading: loadingHistory } = useQuery({
    queryKey: ["puzzle-progress-history"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from("conquistas" as any)
        .select("*")
        .eq("user_id", user.id)
        .order("data", { ascending: false })
        .limit(20);

      if (error) throw error;
      return data || [];
    },
  });

  // Calculate stats
  const totalPieces = 20;
  const completed = (currentProgress as any)?.pecas_desbloqueadas || 0;
  const progressPercent = Math.round((completed / totalPieces) * 100);

  // Generate pieces array (1-20)
  const pieces = Array.from({ length: totalPieces }, (_, i) => {
    const pieceNumber = i + 1;
    const unlocked = pieceNumber <= completed;
    return {
      number: pieceNumber,
      unlocked,
      unlockedAt: unlocked ? new Date().toISOString() : undefined,
      sourceType: unlocked ? "missao" : undefined,
    };
  });

  // Real-time subscription for instant updates
  useEffect(() => {
    const channel = supabase
      .channel('puzzle-progress-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'puzzle_progress',
        },
        () => {
          console.log('🧩 Puzzle progress changed, refreshing...');
          queryClient.invalidateQueries({ queryKey: ['puzzle-progress-current'] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conquistas',
        },
        () => {
          console.log('🏆 Conquista unlocked, refreshing...');
          queryClient.invalidateQueries({ queryKey: ['puzzle-progress-history'] });
          queryClient.invalidateQueries({ queryKey: ['puzzle-progress-current'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return {
    pieces,
    completed,
    totalPieces,
    progressPercent,
    history,
    isLoading: loadingCurrent || loadingHistory,
  };
}
