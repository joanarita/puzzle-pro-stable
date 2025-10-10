import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

export interface MGMTask {
  id: string;
  comercial_id: string;
  contacto_mgm_id: string;
  titulo: string;
  descricao: string;
  tipo: string;
  estado: 'pendente' | 'concluida' | 'expirada';
  prazo: string;
  created_at: string;
  updated_at?: string;
  completed_at?: string;
}

export interface MGMContact {
  id: string;
  comercial_id: string;
  nome: string;
  telefone: string;
  email?: string | null;
  observacoes?: string | null;
  origem: 'direto' | 'mgm' | 'social' | 'contrato';
  pai_contacto_id?: string | null;
  estado: 'nao_contactado' | 'em_contacto' | 'convertido' | 'sem_interesse';
  motivo_perda?: string | null;
  data_conversao?: string | null;
  contrato_gerado_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface MGMStats {
  total_contactos: number;
  convertidos: number;
  em_contacto: number;
  nao_contactados: number;
  perdidos: number;
  origem_mgm: number;
  origem_direto: number;
  origem_social: number;
  origem_contrato: number;
  raizes: number;
  taxa_conversao: number;
  tarefas_pendentes: number;
  tarefas_concluidas: number;
  tarefas_expiradas: number;
  ultimo_contacto_adicionado?: string;
}

export function useRedeMGM() {
  const [contacts, setContacts] = useState<MGMContact[]>([]);
  const [tasks, setTasks] = useState<MGMTask[]>([]);
  const [stats, setStats] = useState<MGMStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { profile } = useAuth();

  const fetchContacts = async () => {
    try {
      setLoading(true);
      
      // Explicit filter by role_origin based on user's role
      const roleOrigin = profile?.role === 'kam' ? 'kam' : 'comercial';
      
      const { data, error } = await supabase
        .from('rede_mgm')
        .select('*')
        .eq('role_origin', roleOrigin)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setContacts((data || []) as MGMContact[]);
    } catch (error: any) {
      console.error('Error fetching MGM contacts:', error);
      toast({
        title: 'Erro ao carregar contactos',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async () => {
    try {
      const { data, error } = await supabase
        .from('tarefas_comerciais')
        .select('*')
        .not('contacto_mgm_id', 'is', null)
        .order('prazo', { ascending: true });

      if (error) throw error;
      setTasks((data || []) as MGMTask[]);
    } catch (error: any) {
      console.error('Error fetching MGM tasks:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const { data, error } = await supabase
        .from('mgm_stats_by_user')
        .select('*')
        .eq('comercial_id', profile?.user_id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      setStats(data || null);
    } catch (error: any) {
      console.error('Error fetching MGM stats:', error);
    }
  };

  const completeTask = async (taskId: string) => {
    try {
      const { error } = await supabase
        .from('tarefas_comerciais')
        .update({ estado: 'concluida' })
        .eq('id', taskId);

      if (error) throw error;

      toast({
        title: 'Tarefa concluída',
        description: 'A tarefa foi marcada como concluída',
      });

      await fetchTasks();
      await fetchStats();
    } catch (error: any) {
      console.error('Error completing task:', error);
      toast({
        title: 'Erro ao concluir tarefa',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const addContact = async (contact: Omit<MGMContact, 'id' | 'created_at' | 'updated_at' | 'comercial_id'>) => {
    try {
      // Validate user role before creating contact
      if (!profile?.role || !['comercial', 'kam'].includes(profile.role)) {
        throw new Error('Utilizador sem permissões válidas para criar contactos');
      }

      // Determine role_origin based on current user's role
      const roleOrigin = profile.role === 'kam' ? 'kam' : 'comercial';
      
      const { data, error } = await supabase
        .from('rede_mgm')
        .insert([{
          ...contact,
          comercial_id: profile.user_id,
          role_origin: roleOrigin,
        }])
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Contacto adicionado',
        description: `${contact.nome} foi adicionado à sua rede MGM`,
      });

      await fetchContacts();
      await fetchTasks();
      await fetchStats();
      return data;
    } catch (error: any) {
      console.error('Error adding contact:', error);
      toast({
        title: 'Erro ao adicionar contacto',
        description: error.message,
        variant: 'destructive',
      });
      throw error;
    }
  };

  const updateContact = async (id: string, updates: Partial<MGMContact>) => {
    try {
      const { error } = await supabase
        .from('rede_mgm')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      toast({
        title: 'Contacto atualizado',
        description: 'As alterações foram guardadas com sucesso',
      });

      await fetchContacts();
      await fetchTasks();
      await fetchStats();
    } catch (error: any) {
      console.error('Error updating contact:', error);
      toast({
        title: 'Erro ao atualizar contacto',
        description: error.message,
        variant: 'destructive',
      });
      throw error;
    }
  };

  const deleteContact = async (id: string) => {
    try {
      const { error } = await supabase
        .from('rede_mgm')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: 'Contacto eliminado',
        description: 'O contacto foi removido da sua rede MGM',
      });

      await fetchContacts();
      await fetchTasks();
      await fetchStats();
    } catch (error: any) {
      console.error('Error deleting contact:', error);
      toast({
        title: 'Erro ao eliminar contacto',
        description: error.message,
        variant: 'destructive',
      });
      throw error;
    }
  };

  const markAsConverted = async (id: string, contratoId?: string) => {
    try {
      await updateContact(id, {
        estado: 'convertido',
        data_conversao: new Date().toISOString(),
        contrato_gerado_id: contratoId,
      });
    } catch (error) {
      throw error;
    }
  };

  // Build hierarchical tree structure
  const buildTree = (contacts: MGMContact[]): MGMContact[] & { children?: MGMContact[] }[] => {
    const map = new Map<string, any>();
    const roots: any[] = [];

    // Create map of all contacts
    contacts.forEach(contact => {
      map.set(contact.id, { ...contact, children: [] });
    });

    // Build tree structure
    contacts.forEach(contact => {
      const node = map.get(contact.id);
      if (contact.pai_contacto_id && map.has(contact.pai_contacto_id)) {
        const parent = map.get(contact.pai_contacto_id);
        parent.children.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  };

  useEffect(() => {
    if (profile?.user_id) {
      fetchContacts();
      fetchTasks();
      fetchStats();
    }
  }, [profile?.user_id]);

  return {
    contacts,
    tasks,
    stats,
    loading,
    addContact,
    updateContact,
    deleteContact,
    markAsConverted,
    completeTask,
    buildTree,
    refresh: () => {
      fetchContacts();
      fetchTasks();
      fetchStats();
    },
  };
}
