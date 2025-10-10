import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ContratoDiario {
  id?: string;
  data_registo: string;
  energia: number;
  gas: number;
  at: number;
  solares: number;
  modulos_solares: number;
  pessoas_atendidas: number;
  estado: string;
  user_id?: string;
  observacoes?: string | null;
  origem?: string | null;
  origem_contacto_mgm_id?: string | null;
  // Campos de distribuição de origens
  energia_direto?: number;
  energia_mgm?: number;
  energia_parceiro_social?: number;
  energia_parceiro_contrato?: number;
  gas_direto?: number;
  gas_mgm?: number;
  gas_parceiro_social?: number;
  gas_parceiro_contrato?: number;
  at_direto?: number;
  at_mgm?: number;
  at_parceiro_social?: number;
  at_parceiro_contrato?: number;
  solares_direto?: number;
  solares_mgm?: number;
  solares_parceiro_social?: number;
  solares_parceiro_contrato?: number;
}

interface ContactoMGM {
  id?: string;
  nome: string;
  telefone: string;
  email?: string | null;
  origem_comercial_id?: string | null;
  estado: string;
  data_contacto?: string | null;
  observacoes?: string | null;
  created_at?: string;
  pai_contacto_id?: string | null;
  nivel_hierarquia: number;
  sub_contactos?: ContactoMGM[];
}

interface TarefaComercial {
  id: string;
  titulo: string;
  descricao?: string | null;
  tipo: string;
  prazo: string;
  status: string;
  estado: string;
  contacto_mgm_id?: string | null;
  contacto_nome?: string;
}

export const useB2CModule = () => {
  const [loading, setLoading] = useState(false);
  const [contratosDiarios, setContratosDiarios] = useState<ContratoDiario[]>([]);
  const [redeMGM, setRedeMGM] = useState<ContactoMGM[]>([]);
  const [tarefas, setTarefas] = useState<TarefaComercial[]>([]);
  const [profileId, setProfileId] = useState<string | null>(null);
  const { toast } = useToast();

  // Get user profile ID
  useEffect(() => {
    const getProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('id')
          .eq('user_id', user.id)
          .single();
        
        setProfileId(profile?.id || null);
      }
    };
    getProfile();
  }, []);

  // Load daily contracts
  const loadContratosDiarios = async () => {
    if (!profileId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('contratos_diarios')
        .select('*')
        .eq('comercial_id', profileId)
        .order('data_registo', { ascending: false });

      if (error) throw error;
      setContratosDiarios(data || []);
    } catch (error) {
      toast({
        title: "Erro ao carregar contratos",
        description: "Não foi possível carregar os contratos diários.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Load MGM network with hierarchy
  const loadRedeMGM = async () => {
    if (!profileId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('rede_mgm')
        .select('*')
        .eq('comercial_id', profileId)
        .order('nivel_hierarquia', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Build hierarchical structure
      const buildHierarchy = (contacts: any[], parentId: string | null = null): ContactoMGM[] => {
        return contacts
          .filter(contact => contact.pai_contacto_id === parentId)
          .map(contact => ({
            ...contact,
            sub_contactos: buildHierarchy(contacts, contact.id)
          }));
      };
      
      const hierarchicalData = buildHierarchy(data || []);
      setRedeMGM(hierarchicalData);
    } catch (error) {
      toast({
        title: "Erro ao carregar rede MGM",
        description: "Não foi possível carregar a rede MGM.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Load tasks
  const loadTarefas = async () => {
    if (!profileId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('tarefas_comerciais')
        .select(`
          *,
          rede_mgm:contacto_mgm_id(nome)
        `)
        .eq('comercial_id', profileId)
        .eq('estado', 'pendente')
        .order('prazo', { ascending: true });

      if (error) throw error;
      
      const tasksWithContactName = data?.map(task => ({
        ...task,
        contacto_nome: task.rede_mgm?.nome || '',
        status: task.estado || 'pendente'
      })) || [];
      
      setTarefas(tasksWithContactName);
    } catch (error) {
      toast({
        title: "Erro ao carregar tarefas",
        description: "Não foi possível carregar as tarefas.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Save daily contract
  const saveContratoDiario = async (contrato: ContratoDiario) => {
    if (!profileId) return false;
    
    try {
      const { error } = await supabase
        .from('contratos_diarios')
        .insert({
          data_registo: contrato.data_registo,
          energia: contrato.energia,
          gas: contrato.gas,
          at: contrato.at,
          solares: contrato.solares,
          modulos_solares: contrato.modulos_solares,
          pessoas_atendidas: contrato.pessoas_atendidas,
          estado: contrato.estado,
          observacoes: contrato.observacoes,
          origem: contrato.origem,
          origem_contacto_mgm_id: contrato.origem_contacto_mgm_id,
          comercial_id: profileId,
          // Distribuição de origens
          energia_direto: contrato.energia_direto || 0,
          energia_mgm: contrato.energia_mgm || 0,
          energia_parceiro_social: contrato.energia_parceiro_social || 0,
          energia_parceiro_contrato: contrato.energia_parceiro_contrato || 0,
          gas_direto: contrato.gas_direto || 0,
          gas_mgm: contrato.gas_mgm || 0,
          gas_parceiro_social: contrato.gas_parceiro_social || 0,
          gas_parceiro_contrato: contrato.gas_parceiro_contrato || 0,
          at_direto: contrato.at_direto || 0,
          at_mgm: contrato.at_mgm || 0,
          at_parceiro_social: contrato.at_parceiro_social || 0,
          at_parceiro_contrato: contrato.at_parceiro_contrato || 0,
          solares_direto: contrato.solares_direto || 0,
          solares_mgm: contrato.solares_mgm || 0,
          solares_parceiro_social: contrato.solares_parceiro_social || 0,
          solares_parceiro_contrato: contrato.solares_parceiro_contrato || 0
        });

      if (error) {
        if (error.code === '23505') {
          toast({
            title: "Registo já existe",
            description: "Já existe um registo para esta data. Apenas é permitido um registo por dia.",
            variant: "destructive",
          });
        } else {
          throw error;
        }
        return false;
      }
      
      toast({
        title: "Contrato registado!",
        description: "O registo diário foi guardado com sucesso.",
      });
      
      loadContratosDiarios();
      return true;
    } catch (error) {
      toast({
        title: "Erro ao registar contrato",
        description: "Não foi possível guardar o registo.",
        variant: "destructive",
      });
      return false;
    }
  };

  // Add MGM contact
  const addContactoMGM = async (contacto: ContactoMGM) => {
    if (!profileId) return false;
    
    try {
      const { error } = await supabase
        .from('rede_mgm')
        .insert({
          ...contacto,
          comercial_id: profileId,
          nivel_hierarquia: contacto.pai_contacto_id ? 
            (await getParentLevel(contacto.pai_contacto_id)) + 1 : 1
        });

      if (error) throw error;
      
      toast({
        title: "Contacto adicionado!",
        description: `${contacto.nome} foi adicionado à tua rede MGM.`,
      });
      
      loadRedeMGM();
      loadTarefas(); // Reload tasks as new task is auto-created
      return true;
    } catch (error) {
      toast({
        title: "Erro ao adicionar contacto",
        description: "Não foi possível adicionar o contacto à rede.",
        variant: "destructive",
      });
      return false;
    }
  };

  // Helper function to get parent contact level
  const getParentLevel = async (parentId: string): Promise<number> => {
    try {
      const { data } = await supabase
        .from('rede_mgm')
        .select('nivel_hierarquia')
        .eq('id', parentId)
        .single();
      
      return data?.nivel_hierarquia || 1;
    } catch (error) {
      return 1;
    }
  };

  // Complete task with result
  const completarTarefaComResultado = async (tarefaId: string, sucesso: boolean) => {
    try {
      // First, get the task details to update related MGM contact
      const { data: tarefa } = await supabase
        .from('tarefas_comerciais')
        .select('contacto_mgm_id')
        .eq('id', tarefaId)
        .single();

      // Update task status
      const { error: taskError } = await supabase
        .from('tarefas_comerciais')
        .update({
          estado: 'concluida',
          completed_at: new Date().toISOString()
        })
        .eq('id', tarefaId);

      if (taskError) throw taskError;

      // Update MGM contact status if task has a contact associated
      if (tarefa?.contacto_mgm_id) {
        const novoEstado = sucesso ? 'convertido' : 'inativo';
        
        const { error: contactError } = await supabase
          .from('rede_mgm')
          .update({
            estado: novoEstado,
            updated_at: new Date().toISOString()
          })
          .eq('id', tarefa.contacto_mgm_id);

        if (contactError) throw contactError;
      }
      
      toast({
        title: "Tarefa concluída!",
        description: sucesso 
          ? "Contacto marcado como convertido com sucesso!" 
          : "Contacto marcado como inativo.",
      });
      
      loadTarefas();
      loadRedeMGM(); // Reload to reflect contact status changes
      return true;
    } catch (error) {
      toast({
        title: "Erro ao concluir tarefa",
        description: "Não foi possível marcar a tarefa como concluída.",
        variant: "destructive",
      });
      return false;
    }
  };

  // Legacy method for backward compatibility
  const completarTarefa = async (tarefaId: string) => {
    return completarTarefaComResultado(tarefaId, true);
  };

  // Update MGM contact status
  const updateContactoMGM = async (contactoId: string, novoEstado: string, observacoes?: string) => {
    try {
      const updateData: any = {
        estado: novoEstado,
        updated_at: new Date().toISOString()
      };

      if (novoEstado === 'contactado') {
        updateData.data_contacto = new Date().toISOString();
      }

      if (observacoes) {
        updateData.observacoes = observacoes;
      }

      const { error } = await supabase
        .from('rede_mgm')
        .update(updateData)
        .eq('id', contactoId);

      if (error) throw error;
      
      loadRedeMGM();
      return true;
    } catch (error) {
      toast({
        title: "Erro ao atualizar contacto",
        description: "Não foi possível atualizar o estado do contacto.",
        variant: "destructive",
      });
      return false;
    }
  };

  // Approve daily register
  const approveRegistoDiario = async (registoId: string) => {
    try {
      const { error } = await supabase
        .from('contratos_diarios')
        .update({ estado: 'aprovado' })
        .eq('id', registoId);

      if (error) throw error;
      
      toast({
        title: "Registo aprovado!",
        description: "O registo foi aprovado com sucesso.",
      });
      
      loadContratosDiarios();
      return true;
    } catch (error) {
      toast({
        title: "Erro ao aprovar",
        description: "Não foi possível aprovar o registo.",
        variant: "destructive",
      });
      return false;
    }
  };

  // Reject daily register
  const rejectRegistoDiario = async (registoId: string) => {
    try {
      const { error } = await supabase
        .from('contratos_diarios')
        .update({ estado: 'rejeitado' })
        .eq('id', registoId);

      if (error) throw error;
      
      toast({
        title: "Registo rejeitado",
        description: "O registo foi rejeitado.",
      });
      
      loadContratosDiarios();
      return true;
    } catch (error) {
      toast({
        title: "Erro ao rejeitar",
        description: "Não foi possível rejeitar o registo.",
        variant: "destructive",
      });
      return false;
    }
  };

  // Load all data
  useEffect(() => {
    if (profileId) {
      loadContratosDiarios();
      loadRedeMGM();
      loadTarefas();
    }
  }, [profileId]);

  // Get MGM contacts for dropdown (flat list)
  const getMGMContactsForDropdown = () => {
    const flattenContacts = (contacts: ContactoMGM[]): ContactoMGM[] => {
      let result: ContactoMGM[] = [];
      contacts.forEach(contact => {
        if (contact.estado === 'ativo') {
          result.push(contact);
        }
        if (contact.sub_contactos) {
          result = result.concat(flattenContacts(contact.sub_contactos));
        }
      });
      return result;
    };
    
    return flattenContacts(redeMGM);
  };

  return {
    loading,
    contratosDiarios,
    registosDiarios: contratosDiarios, // Alias for compatibility
    redeMGM,
    tarefas,
    saveContratoDiario,
    addContactoMGM,
    completarTarefa,
    completarTarefaComResultado,
    updateContactoMGM,
    approveRegistoDiario,
    rejectRegistoDiario,
    loadContratosDiarios,
    loadRedeMGM,
    loadTarefas,
    getMGMContactsForDropdown
  };
};