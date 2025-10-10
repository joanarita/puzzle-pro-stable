import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

export interface GamificationLevel {
  id: string;
  level_name: string;
  min_points: number;
  max_points: number | null;
  level_order: number;
  color: string;
}

export interface GamificationHistoryEntry {
  id: string;
  changed_by: string | null;
  field: string;
  old_value: string | null;
  new_value: string | null;
  changed_at: string;
  profile?: {
    nome: string;
    email: string;
  };
}

export interface GamificationWeights {
  contratoDireto: number;
  contratoMGM: number;
  contratoParceiroSocial: number;
  contratoParceiroContrato: number;
  followup48h: number;
  conversaoMGM: number;
}

export const useGamificationConfig = () => {
  const [loading, setLoading] = useState(false);
  const [levels, setLevels] = useState<GamificationLevel[]>([]);
  const [history, setHistory] = useState<GamificationHistoryEntry[]>([]);
  const [weights, setWeights] = useState<GamificationWeights>({
    contratoDireto: 10,
    contratoMGM: 15,
    contratoParceiroSocial: 8,
    contratoParceiroContrato: 12,
    followup48h: 5,
    conversaoMGM: 20
  });
  const { toast } = useToast();

  // Load gamification levels
  const loadLevels = async () => {
    try {
      const { data, error } = await supabase
        .from('gamification_levels')
        .select('*')
        .order('level_order', { ascending: true });

      if (error) throw error;
      setLevels(data || []);
    } catch (error) {
      console.error('Error loading levels:', error);
      toast({
        title: "Erro ao carregar níveis",
        description: "Não foi possível carregar os níveis de recompensa.",
        variant: "destructive"
      });
    }
  };

  // Load gamification history
  const loadHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('gamification_history')
        .select(`
          *,
          profiles:changed_by(nome, email)
        `)
        .order('changed_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      
      const formattedHistory = data?.map(entry => ({
        ...entry,
        profile: Array.isArray(entry.profiles) ? entry.profiles[0] : entry.profiles
      })) || [];
      
      setHistory(formattedHistory);
    } catch (error) {
      console.error('Error loading history:', error);
      toast({
        title: "Erro ao carregar histórico",
        description: "Não foi possível carregar o histórico de alterações.",
        variant: "destructive"
      });
    }
  };

  // Load weights from localStorage (or could be from Supabase)
  const loadWeights = () => {
    const saved = localStorage.getItem('gamification_weights');
    if (saved) {
      setWeights(JSON.parse(saved));
    }
  };

  // Log change to history
  const logChange = async (field: string, oldValue: string, newValue: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!profile) return;

      await supabase
        .from('gamification_history')
        .insert({
          changed_by: profile.id,
          field,
          old_value: oldValue,
          new_value: newValue
        });

      await loadHistory();
    } catch (error) {
      console.error('Error logging change:', error);
    }
  };

  // Update level
  const updateLevel = async (levelId: string, updates: Partial<GamificationLevel>) => {
    try {
      const oldLevel = levels.find(l => l.id === levelId);
      if (!oldLevel) return;

      const { error } = await supabase
        .from('gamification_levels')
        .update(updates)
        .eq('id', levelId);

      if (error) throw error;

      // Log changes
      if (updates.min_points !== undefined && updates.min_points !== oldLevel.min_points) {
        await logChange(
          `Nível ${oldLevel.level_name} - Pontos Mínimos`,
          oldLevel.min_points.toString(),
          updates.min_points.toString()
        );
      }
      if (updates.max_points !== undefined && updates.max_points !== oldLevel.max_points) {
        await logChange(
          `Nível ${oldLevel.level_name} - Pontos Máximos`,
          oldLevel.max_points?.toString() || 'Ilimitado',
          updates.max_points?.toString() || 'Ilimitado'
        );
      }

      await loadLevels();
      
      toast({
        title: "Nível atualizado",
        description: `O nível ${oldLevel.level_name} foi atualizado com sucesso.`
      });
    } catch (error) {
      console.error('Error updating level:', error);
      toast({
        title: "Erro ao atualizar nível",
        description: "Não foi possível atualizar o nível de recompensa.",
        variant: "destructive"
      });
    }
  };

  // Update weights
  const updateWeights = async (newWeights: GamificationWeights) => {
    try {
      const oldWeights = weights;
      
      // Log each changed weight
      for (const [key, value] of Object.entries(newWeights)) {
        if (oldWeights[key as keyof GamificationWeights] !== value) {
          await logChange(
            `Peso: ${key}`,
            oldWeights[key as keyof GamificationWeights].toString(),
            value.toString()
          );
        }
      }

      localStorage.setItem('gamification_weights', JSON.stringify(newWeights));
      setWeights(newWeights);

      toast({
        title: "Pesos atualizados",
        description: "Os pesos de gamificação foram atualizados com sucesso."
      });
    } catch (error) {
      console.error('Error updating weights:', error);
      toast({
        title: "Erro ao atualizar pesos",
        description: "Não foi possível atualizar os pesos de gamificação.",
        variant: "destructive"
      });
    }
  };

  // Add new level
  const addLevel = async (level: Omit<GamificationLevel, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { error } = await supabase
        .from('gamification_levels')
        .insert(level);

      if (error) throw error;

      await logChange(
        'Novo Nível Criado',
        '',
        `${level.level_name} (${level.min_points}-${level.max_points || '∞'})`
      );

      await loadLevels();
      
      toast({
        title: "Nível adicionado",
        description: `O nível ${level.level_name} foi criado com sucesso.`
      });
    } catch (error) {
      console.error('Error adding level:', error);
      toast({
        title: "Erro ao adicionar nível",
        description: "Não foi possível criar o novo nível.",
        variant: "destructive"
      });
    }
  };

  // Delete level
  const deleteLevel = async (levelId: string) => {
    try {
      const level = levels.find(l => l.id === levelId);
      if (!level) return;

      const { error } = await supabase
        .from('gamification_levels')
        .delete()
        .eq('id', levelId);

      if (error) throw error;

      await logChange(
        'Nível Removido',
        `${level.level_name} (${level.min_points}-${level.max_points || '∞'})`,
        ''
      );

      await loadLevels();
      
      toast({
        title: "Nível removido",
        description: `O nível ${level.level_name} foi removido com sucesso.`
      });
    } catch (error) {
      console.error('Error deleting level:', error);
      toast({
        title: "Erro ao remover nível",
        description: "Não foi possível remover o nível.",
        variant: "destructive"
      });
    }
  };

  // Load all data
  const loadAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadLevels(),
        loadHistory(),
        loadWeights()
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
    levels,
    history,
    weights,
    updateLevel,
    updateWeights,
    addLevel,
    deleteLevel,
    loadAllData
  };
};