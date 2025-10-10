import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export interface SupabaseActivity {
  id: string;
  deal_id: string;
  deal_type: 'partner' | 'direct';
  title: string;
  description?: string;
  due_date: string;
  status: 'pendente' | 'em_andamento' | 'concluida';
  created_at: string;
  updated_at: string;
  created_by: string;
}

export function useSupabaseActivities() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [activities, setActivities] = useState<SupabaseActivity[]>([]);

  const loadActivities = async () => {
    if (!profile?.user_id) return;

    try {
      const { data, error } = await supabase
        .from('b2b_activities')
        .select('*')
        .order('due_date', { ascending: true });

      if (error) throw error;
      setActivities((data || []) as SupabaseActivity[]);
    } catch (error) {
      console.error('Error loading activities:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar atividades",
        variant: "destructive",
      });
    }
  };

  const getActivitiesForDeal = (dealId: string, dealType: 'partner' | 'direct') => {
    return activities.filter(activity => 
      activity.deal_id === dealId && activity.deal_type === dealType
    );
  };

  const createActivity = async (data: {
    deal_id: string;
    deal_type: 'partner' | 'direct';
    title: string;
    description?: string;
    due_date: string;
  }) => {
    if (!profile?.user_id) {
      throw new Error('User not authenticated');
    }

    try {
      const newActivity = {
        deal_id: data.deal_id,
        deal_type: data.deal_type,
        title: data.title.trim(),
        description: data.description?.trim(),
        due_date: data.due_date,
        status: 'pendente' as const,
        created_by: profile.user_id
      };

      const { data: result, error } = await supabase
        .from('b2b_activities')
        .insert([newActivity])
        .select()
        .single();

      if (error) throw error;

      await loadActivities();

      toast({
        title: "Sucesso",
        description: "Atividade criada com sucesso",
      });

      return result;
    } catch (error) {
      console.error('Error creating activity:', error);
      toast({
        title: "Erro",
        description: "Erro ao criar atividade",
        variant: "destructive",
      });
      throw error;
    }
  };

  const updateActivity = async (activityId: string, updates: Partial<SupabaseActivity>) => {
    try {
      const { data, error } = await supabase
        .from('b2b_activities')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', activityId)
        .select()
        .single();

      if (error) throw error;

      await loadActivities();

      toast({
        title: "Sucesso",
        description: "Atividade atualizada com sucesso",
      });

      return data;
    } catch (error) {
      console.error('Error updating activity:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar atividade",
        variant: "destructive",
      });
      throw error;
    }
  };

  const deleteActivity = async (activityId: string) => {
    try {
      const { error } = await supabase
        .from('b2b_activities')
        .delete()
        .eq('id', activityId);

      if (error) throw error;

      await loadActivities();

      toast({
        title: "Sucesso",
        description: "Atividade removida com sucesso",
      });
    } catch (error) {
      console.error('Error deleting activity:', error);
      toast({
        title: "Erro",
        description: "Erro ao remover atividade",
        variant: "destructive",
      });
      throw error;
    }
  };

  const markAsCompleted = async (activityId: string) => {
    return updateActivity(activityId, { status: 'concluida' });
  };

  // Migrate localStorage data to Supabase (one-time migration)
  const migrateFromLocalStorage = async () => {
    try {
      const stored = localStorage.getItem('deal_activities');
      if (!stored || !profile?.user_id) return;

      const localActivities = JSON.parse(stored);
      if (localActivities.length === 0) return;

      console.log('Migrating activities from localStorage to Supabase...');

      const migrationData = localActivities.map((activity: any) => ({
        deal_id: activity.dealId,
        deal_type: activity.dealType,
        title: activity.title,
        description: activity.description,
        due_date: activity.due_date,
        status: activity.status,
        created_by: profile.user_id,
        created_at: activity.created_at,
        updated_at: activity.updated_at
      }));

      const { error } = await supabase
        .from('b2b_activities')
        .insert(migrationData);

      if (error) throw error;

      // Clear localStorage after successful migration
      localStorage.removeItem('deal_activities');
      await loadActivities();

      toast({
        title: "Migração Concluída",
        description: `${localActivities.length} atividades migradas para o sistema`,
      });
    } catch (error) {
      console.error('Error migrating activities:', error);
      toast({
        title: "Erro na Migração",
        description: "Erro ao migrar atividades do localStorage",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (profile?.user_id) {
      loadActivities();
      // Run migration on first load
      migrateFromLocalStorage();
    }
  }, [profile?.user_id]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!profile?.user_id) return;

    const channel = supabase
      .channel('activities_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'b2b_activities'
        },
        () => {
          loadActivities();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.user_id]);

  return {
    activities,
    getActivitiesForDeal,
    createActivity,
    updateActivity,
    deleteActivity,
    markAsCompleted,
    refreshActivities: loadActivities
  };
}