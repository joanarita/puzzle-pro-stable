import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

export interface DealActivity {
  id: string;
  dealId: string;
  dealType: 'partner' | 'direct';
  title: string;
  description?: string;
  due_date: string;
  status: 'pendente' | 'em_andamento' | 'concluida';
  created_at: string;
  updated_at: string;
}

// Using localStorage as a temporary backend solution
// In production, this would be replaced with actual Supabase operations
const STORAGE_KEY = 'deal_activities';

export function useDealActivities() {
  const { toast } = useToast();
  const [activities, setActivities] = useState<DealActivity[]>([]);

  useEffect(() => {
    loadActivities();
  }, []);

  const loadActivities = () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setActivities(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Error loading activities:', error);
    }
  };

  const saveActivities = (newActivities: DealActivity[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newActivities));
      setActivities(newActivities);
    } catch (error) {
      console.error('Error saving activities:', error);
      toast({
        title: "Erro",
        description: "Erro ao salvar atividade",
        variant: "destructive",
      });
    }
  };

  const getActivitiesForDeal = (dealId: string, dealType: 'partner' | 'direct') => {
    return activities.filter(activity => 
      activity.dealId === dealId && activity.dealType === dealType
    );
  };

  const createActivity = async (data: {
    dealId: string;
    dealType: 'partner' | 'direct';
    title: string;
    description?: string;
    due_date: string;
  }) => {
    try {
      const newActivity: DealActivity = {
        id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        dealId: data.dealId,
        dealType: data.dealType,
        title: data.title.trim(),
        description: data.description?.trim(),
        due_date: data.due_date,
        status: 'pendente',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const newActivities = [...activities, newActivity];
      saveActivities(newActivities);

      toast({
        title: "Sucesso",
        description: "Atividade criada com sucesso",
      });

      return newActivity;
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

  const updateActivity = async (activityId: string, updates: Partial<DealActivity>) => {
    try {
      const newActivities = activities.map(activity => 
        activity.id === activityId 
          ? { ...activity, ...updates, updated_at: new Date().toISOString() }
          : activity
      );

      saveActivities(newActivities);

      toast({
        title: "Sucesso",
        description: "Atividade atualizada com sucesso",
      });

      return newActivities.find(a => a.id === activityId);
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
      const newActivities = activities.filter(activity => activity.id !== activityId);
      saveActivities(newActivities);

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