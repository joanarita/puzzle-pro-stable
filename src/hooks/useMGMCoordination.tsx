import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

export interface MGMStoreStats {
  loja_id: string;
  loja_nome: string;
  total_contactos: number;
  convertidos: number;
  em_contacto: number;
  nao_contactados: number;
  perdidos: number;
  pendentes_validacao: number;
  rejeitados: number;
  novos_ultimos_7_dias: number;
  conversoes_ultimos_30_dias: number;
  redes_inativas: number;
  taxa_conversao: number;
  tarefas_pendentes: number;
  tarefas_expiradas: number;
}

export interface MGMComercialRanking {
  user_id: string;
  nome: string;
  loja_id: string;
  loja_nome: string;
  total_contactos: number;
  convertidos: number;
  taxa_conversao: number;
  contactos_mes_atual: number;
  ramificacoes: number;
  tarefas_concluidas: number;
  ultimo_contacto_adicionado: string;
}

export interface PendingContact {
  id: string;
  nome: string;
  telefone: string;
  email: string | null;
  origem: string;
  created_at: string;
  comercial_nome: string;
}

export interface Store {
  id: string;
  nome: string;
}

export function useMGMCoordination(selectedStoreId?: string) {
  const [storeStats, setStoreStats] = useState<MGMStoreStats | null>(null);
  const [ranking, setRanking] = useState<MGMComercialRanking[]>([]);
  const [pendingContacts, setPendingContacts] = useState<PendingContact[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { profile } = useAuth();

  const fetchStores = async () => {
    try {
      const { data, error } = await supabase
        .from('lojas')
        .select('id, nome')
        .eq('estado', 'ativa')
        .order('nome');
      
      if (error) throw error;
      setStores(data || []);
    } catch (error: any) {
      console.error('Error fetching stores:', error);
    }
  };

  const fetchData = async () => {
    try {
      // Fetch contacts
      const { data: contactsData, error: contactsError } = await supabase
        .from('rede_mgm')
        .select(`
          id,
          estado,
          created_at,
          updated_at,
          validacao_estado,
          comercial:profiles!rede_mgm_comercial_id_fkey(
            user_id,
            nome,
            loja_id,
            role,
            loja:lojas!profiles_loja_id_fkey(nome)
          )
        `);

      if (contactsError) throw contactsError;

      // Filter by store if selected
      let contacts = contactsData || [];
      if (selectedStoreId && selectedStoreId !== 'all') {
        contacts = contacts.filter((c: any) => c.comercial?.loja_id === selectedStoreId);
      }

      // Calculate stats
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const totalContactos = contacts.length;
      const convertidos = contacts.filter((c: any) => c.estado === 'convertido').length;
      const pendentesValidacao = contacts.filter((c: any) => c.validacao_estado === 'pendente').length;
      const redesInativas = contacts.filter((c: any) => {
        const updated = new Date(c.updated_at);
        return now.getTime() - updated.getTime() > 30 * 24 * 60 * 60 * 1000;
      }).length;
      const novosUltimos7Dias = contacts.filter((c: any) => {
        const created = new Date(c.created_at);
        return created >= sevenDaysAgo;
      }).length;

      const stats: MGMStoreStats = {
        loja_id: selectedStoreId || 'all',
        loja_nome: selectedStoreId === 'all' ? 'Todas as Lojas' : stores.find(s => s.id === selectedStoreId)?.nome || 'Loja',
        total_contactos: totalContactos,
        convertidos,
        em_contacto: contacts.filter((c: any) => c.estado === 'em_contacto').length,
        nao_contactados: contacts.filter((c: any) => c.estado === 'nao_contactado').length,
        perdidos: contacts.filter((c: any) => c.estado === 'sem_interesse').length,
        pendentes_validacao: pendentesValidacao,
        rejeitados: contacts.filter((c: any) => c.validacao_estado === 'rejeitado').length,
        novos_ultimos_7_dias: novosUltimos7Dias,
        conversoes_ultimos_30_dias: contacts.filter((c: any) => {
          if (c.estado !== 'convertido') return false;
          const updated = new Date(c.updated_at);
          return updated >= thirtyDaysAgo;
        }).length,
        redes_inativas: redesInativas,
        taxa_conversao: totalContactos > 0 ? Math.round((convertidos / totalContactos) * 100) : 0,
        tarefas_pendentes: 0,
        tarefas_expiradas: 0,
      };

      setStoreStats(stats);

      // Build ranking
      const rankingMap = new Map<string, any>();
      
      contacts.forEach((contact: any) => {
        if (!contact.comercial) return;
        
        const comercialId = contact.comercial.user_id;
        const lojaId = contact.comercial.loja_id;
        
        if (!rankingMap.has(comercialId)) {
          rankingMap.set(comercialId, {
            user_id: comercialId,
            nome: contact.comercial.nome,
            loja_id: lojaId,
            loja_nome: contact.comercial.loja?.nome || 'Sem Loja',
            total_contactos: 0,
            convertidos: 0,
            taxa_conversao: 0,
            contactos_mes_atual: 0,
            ramificacoes: 0,
            tarefas_concluidas: 0,
            ultimo_contacto_adicionado: contact.created_at,
          });
        }
        
        const comercial = rankingMap.get(comercialId);
        comercial.total_contactos++;
        
        if (contact.estado === 'convertido') {
          comercial.convertidos++;
        }
        
        const contactDate = new Date(contact.created_at);
        if (contactDate.getMonth() === now.getMonth() && contactDate.getFullYear() === now.getFullYear()) {
          comercial.contactos_mes_atual++;
        }
        
        if (new Date(contact.created_at) > new Date(comercial.ultimo_contacto_adicionado)) {
          comercial.ultimo_contacto_adicionado = contact.created_at;
        }
      });

      const rankingArray = Array.from(rankingMap.values()).map(c => ({
        ...c,
        taxa_conversao: c.total_contactos > 0 ? Math.round((c.convertidos / c.total_contactos) * 100) : 0,
      })).sort((a, b) => {
        if (b.convertidos !== a.convertidos) return b.convertidos - a.convertidos;
        return b.taxa_conversao - a.taxa_conversao;
      }).slice(0, 20);

      setRanking(rankingArray);

      // Fetch pending contacts
      let pendingQuery = supabase
        .from('rede_mgm')
        .select(`
          id,
          nome,
          telefone,
          email,
          origem,
          created_at,
          comercial:profiles!rede_mgm_comercial_id_fkey(nome, loja_id)
        `)
        .eq('validacao_estado', 'pendente')
        .order('created_at', { ascending: true });

      const { data: pendingData, error: pendingError } = await pendingQuery;
      if (pendingError) throw pendingError;
      
      let formattedPending = (pendingData || []).map((item: any) => ({
        ...item,
        comercial_nome: item.comercial?.nome || 'Desconhecido',
        loja_id: item.comercial?.loja_id,
      }));
      
      if (selectedStoreId && selectedStoreId !== 'all') {
        formattedPending = formattedPending.filter((c: any) => c.loja_id === selectedStoreId);
      }
      
      setPendingContacts(formattedPending);

    } catch (error: any) {
      console.error('Error fetching data:', error);
    }
  };

  const validateContact = async (contactId: string, status: 'aprovado' | 'rejeitado', motivoRejeicao?: string): Promise<void> => {
    try {
      const { error } = await supabase.rpc('validar_contacto_mgm', {
        p_contacto_id: contactId,
        p_estado: status,
        p_motivo_rejeicao: motivoRejeicao || null,
      });

      if (error) throw error;

      toast({
        title: status === 'aprovado' ? 'Contacto aprovado' : 'Contacto rejeitado',
        description: status === 'aprovado' 
          ? 'O contacto foi aprovado e está ativo na rede MGM'
          : 'O contacto foi rejeitado e arquivado',
      });

      await fetchData();
    } catch (error: any) {
      console.error('Error validating contact:', error);
      toast({
        title: 'Erro ao validar contacto',
        description: error.message,
        variant: 'destructive',
      });
      throw error;
    }
  };

  useEffect(() => {
    if (profile?.user_id) {
      fetchStores();
    }
  }, [profile?.user_id]);

  useEffect(() => {
    if (stores.length > 0) {
      setLoading(true);
      fetchData().finally(() => setLoading(false));
    }
  }, [stores.length, selectedStoreId]);

  return {
    storeStats,
    ranking,
    pendingContacts,
    stores,
    loading,
    validateContact,
    refresh: fetchData,
  };
}