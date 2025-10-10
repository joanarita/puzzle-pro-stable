import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface B2CTask {
  id: string;
  contacto_id: string;
  comercial_id: string;
  descricao: string;
  tipo: 'chamada' | 'visita' | 'follow_up' | 'pos_venda' | 'expansao_mgm' | 'reciclagem';
  status: 'pendente' | 'concluida' | 'falhada' | 'cancelada';
  prazo: string;
  resultado?: string;
  auto_generated: boolean;
  metadata: any;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  rede_mgm?: {
    nome: string;
    telefone: string;
    estado: string;
  };
}

export const useB2CTasks = (comercialId?: string) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch tasks
  const { data: tasks, isLoading } = useQuery({
    queryKey: ['b2c-tasks', comercialId],
    queryFn: async () => {
      let query = supabase
        .from('b2c_tasks')
        .select(`
          *,
          rede_mgm!inner(nome, telefone, estado)
        `)
        .order('prazo', { ascending: true });

      if (comercialId) {
        query = query.eq('comercial_id', comercialId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as B2CTask[];
    },
  });

  // Get task statistics
  const { data: stats } = useQuery({
    queryKey: ['b2c-task-stats', comercialId],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('b2c_task_analytics')
        .select('*')
        .eq('comercial_id', comercialId || user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data || {
        tarefas_pendentes: 0,
        tarefas_concluidas: 0,
        tarefas_falhadas: 0,
        tarefas_vencidas: 0,
        taxa_conclusao: 0,
      };
    },
  });

  // Complete task mutation
  const completeTask = useMutation({
    mutationFn: async ({ taskId, resultado }: { taskId: string; resultado?: string }) => {
      const { error } = await supabase
        .from('b2c_tasks')
        .update({
          status: 'concluida',
          resultado,
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', taskId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['b2c-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['b2c-task-stats'] });
      toast({
        title: '✅ Tarefa Concluída',
        description: 'A tarefa foi marcada como concluída.',
      });
    },
    onError: (error) => {
      toast({
        title: '❌ Erro',
        description: 'Não foi possível concluir a tarefa.',
        variant: 'destructive',
      });
      console.error('Error completing task:', error);
    },
  });

  // Fail task mutation
  const failTask = useMutation({
    mutationFn: async ({ taskId, resultado }: { taskId: string; resultado?: string }) => {
      const { error } = await supabase
        .from('b2c_tasks')
        .update({
          status: 'falhada',
          resultado,
          updated_at: new Date().toISOString(),
        })
        .eq('id', taskId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['b2c-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['b2c-task-stats'] });
      toast({
        title: '⚠️ Tarefa Falhada',
        description: 'A tarefa foi marcada como falhada. Um follow-up será criado.',
      });
    },
    onError: (error) => {
      toast({
        title: '❌ Erro',
        description: 'Não foi possível atualizar a tarefa.',
        variant: 'destructive',
      });
      console.error('Error failing task:', error);
    },
  });

  // Create manual task mutation
  const createTask = useMutation({
    mutationFn: async (task: Partial<B2CTask>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('b2c_tasks')
        .insert({
          contacto_id: task.contacto_id,
          descricao: task.descricao,
          tipo: task.tipo,
          prazo: task.prazo,
          comercial_id: user.id,
          auto_generated: false,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['b2c-tasks'] });
      toast({
        title: '✅ Tarefa Criada',
        description: 'Nova tarefa adicionada com sucesso.',
      });
    },
    onError: (error) => {
      toast({
        title: '❌ Erro',
        description: 'Não foi possível criar a tarefa.',
        variant: 'destructive',
      });
      console.error('Error creating task:', error);
    },
  });

  const pendingTasks = tasks?.filter(t => t.status === 'pendente') || [];
  const overdueTasks = pendingTasks.filter(t => new Date(t.prazo) < new Date());
  const upcomingTasks = pendingTasks.filter(t => new Date(t.prazo) >= new Date());

  return {
    tasks,
    pendingTasks,
    overdueTasks,
    upcomingTasks,
    stats,
    isLoading,
    completeTask: completeTask.mutate,
    failTask: failTask.mutate,
    createTask: createTask.mutate,
    isCompletingTask: completeTask.isPending,
    isCreatingTask: createTask.isPending,
  };
};
