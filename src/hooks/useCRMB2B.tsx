import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export interface B2BPartner {
  id: string;
  created_at: string;
  nome: string;
  setor?: string;
  localizacao?: string;
  contacto_principal?: string;
  potencial_estimado?: number;
  potencial_estimado_kwh: number;
  contacto_nome: string;
  contacto_email: string;
  contacto_telefone: string;
  owner_kam_id: string;
  motivo_perda?: string;
  estado: 'prospeccao' | 'proposta' | 'fechado_ganho' | 'fechado_perdido';
  id_kam: string;
  created_by: string;
}

export interface B2BDirectDeal {
  id: string;
  created_at: string;
  nome_empresa?: string;
  setor?: string;
  localizacao?: string;
  estado: string;
  cma_kwh: number;
  origem: string;
  id_kam: string;
  contacto_nome?: string;
  contacto_email?: string;
  contacto_telefone?: string;
  created_by: string;
}

export interface B2BActivity {
  id: string;
  id_parceiro: string;
  descricao: string;
  tipo: 'reuniao' | 'chamada' | 'email' | 'nota';
  created_at: string;
  id_kam: string;
  created_by: string;
}

export interface B2BContract {
  id: string;
  created_at: string;
  id_kam: string;
  id_parceiro?: string;
  origem: 'parceiro' | 'direto';
  cma_kwh: number;
  duracao_meses: number;
  margem_k: number;
  comissao_calculada: number;
  comissao_kam?: number;
  comissao_parceiro?: number;
  is_substituicao: boolean;
  id_comercial_original?: string;
  id_kam_substituto?: string;
  nome_empresa?: string;
  setor?: string;
  localizacao?: string;
  estado?: string;
  created_by: string;
}

export function useCRMB2B() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [partners, setPartners] = useState<B2BPartner[]>([]);
  const [directDeals, setDirectDeals] = useState<B2BDirectDeal[]>([]);
  const [activities, setActivities] = useState<B2BActivity[]>([]);
  const [contracts, setContracts] = useState<B2BContract[]>([]);

  const fetchData = async () => {
    if (!profile?.user_id) return;

    try {
      setIsLoading(true);

      // Fetch partners
      const { data: partnersData, error: partnersError } = await supabase
        .from('b2b_parceiros')
        .select('*')
        .order('created_at', { ascending: false });

      if (partnersError) throw partnersError;
      setPartners((partnersData as B2BPartner[]) || []);

      // Fetch direct deals (contracts with origem='direto')
      const { data: directDealsData, error: directDealsError } = await supabase
        .from('b2b_contratos')
        .select('*')
        .eq('origem', 'direto')
        .order('created_at', { ascending: false });

      if (directDealsError) throw directDealsError;
      
      // Map contracts to direct deals format
      const mappedDirectDeals = directDealsData?.map(contract => ({
        ...contract,
        nome_empresa: contract.nome_empresa || 'Cliente Direto',
        setor: contract.setor,
        localizacao: contract.localizacao,
        estado: contract.estado || 'prospeccao'
      })) || [];
      
      setDirectDeals(mappedDirectDeals);

      // Fetch activities
      const { data: activitiesData, error: activitiesError } = await supabase
        .from('b2b_atividades')
        .select('*')
        .order('created_at', { ascending: false });

      if (activitiesError) throw activitiesError;
      setActivities((activitiesData as B2BActivity[]) || []);

      // Fetch contracts
      const { data: contractsData, error: contractsError } = await supabase
        .from('b2b_contratos')
        .select('*')
        .order('created_at', { ascending: false });

      if (contractsError) throw contractsError;
      setContracts(contractsData || []);

    } catch (error) {
      console.error('Error fetching CRM data:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados do CRM",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updatePartnerState = async (partnerId: string, newState: 'prospeccao' | 'proposta' | 'fechado_ganho' | 'fechado_perdido') => {
    try {
      const { error } = await supabase
        .from('b2b_parceiros')
        .update({ estado: newState })
        .eq('id', partnerId);

      if (error) throw error;

      setPartners(prev => 
        prev.map(partner => 
          partner.id === partnerId 
            ? { ...partner, estado: newState }
            : partner
        )
      );

      toast({
        title: "Sucesso",
        description: "Estado do parceiro atualizado",
      });
    } catch (error) {
      console.error('Error updating partner state:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar estado do parceiro",
        variant: "destructive",
      });
    }
  };

  const updateDirectDealState = async (dealId: string, newState: string) => {
    try {
      // For direct deals, we need to update the contract's estado
      const { error } = await supabase
        .from('b2b_contratos')
        .update({ estado: newState })
        .eq('id', dealId);

      if (error) throw error;

      setDirectDeals(prev => 
        prev.map(deal => 
          deal.id === dealId 
            ? { ...deal, estado: newState }
            : deal
        )
      );

      toast({
        title: "Sucesso",
        description: "Estado do negócio atualizado",
      });
    } catch (error) {
      console.error('Error updating direct deal state:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar estado do negócio",
        variant: "destructive",
      });
    }
  };

  const addActivity = async (activityData: Partial<B2BActivity>) => {
    try {
      const { data, error } = await supabase.rpc('b2b_atividade_add', {
        id_parceiro_input: activityData.id_parceiro,
        descricao_input: activityData.descricao,
        tipo_input: activityData.tipo,
        id_kam_input: profile?.user_id
      });

      if (error) throw error;

      await fetchData(); // Refresh data

      toast({
        title: "Sucesso",
        description: "Atividade adicionada",
      });

      return data;
    } catch (error) {
      console.error('Error adding activity:', error);
      toast({
        title: "Erro",
        description: "Erro ao adicionar atividade",
        variant: "destructive",
      });
      throw error;
    }
  };

  const createPartner = async (partnerData: { 
    nome: string; 
    setor: string; 
    localizacao: string; 
    contacto_principal?: string; 
    potencial_estimado_kwh: number;
    contacto_nome: string;
    contacto_email: string;
    contacto_telefone: string;
  }) => {
    try {
      // Check if partner already exists
      const { data: exists, error: checkError } = await supabase.rpc('check_partner_exists', {
        nome_empresa: partnerData.nome,
        contacto_email: partnerData.contacto_email
      });

      if (checkError) throw checkError;

      if (exists) {
        toast({
          title: "Erro",
          description: "Parceiro já registado com este nome ou email de contacto",
          variant: "destructive",
        });
        throw new Error("Partner already exists");
      }

      // Create partner - triggers will automatically set ownership fields
      const { data, error } = await supabase
        .from('b2b_parceiros')
        .insert([{
          nome: partnerData.nome.trim(),
          setor: partnerData.setor.trim(),
          localizacao: partnerData.localizacao.trim(),
          contacto_principal: partnerData.contacto_principal?.trim(),
          potencial_estimado_kwh: partnerData.potencial_estimado_kwh,
          contacto_nome: partnerData.contacto_nome.trim(),
          contacto_email: partnerData.contacto_email.trim().toLowerCase(),
          contacto_telefone: partnerData.contacto_telefone.trim(),
          estado: 'prospeccao',
          id_kam: profile?.user_id || '00000000-0000-0000-0000-000000000000' // Will be overridden by trigger
        }])
        .select()
        .single();

      if (error) throw error;

      // Create contact entry in subtable
      const { error: contactError } = await supabase
        .from('b2b_parceiros_contactos')
        .insert([{
          parceiro_id: data.id,
          nome: partnerData.contacto_nome.trim(),
          email: partnerData.contacto_email.trim().toLowerCase(),
          telefone: partnerData.contacto_telefone.trim(),
          is_principal: true
          // created_by will be set by trigger
        }]);

      if (contactError) {
        console.warn('Error creating contact entry:', contactError);
        // Don't fail the whole operation if contact creation fails
      }

      await fetchData(); // Refresh data

      toast({
        title: "Sucesso",
        description: "Parceiro criado com sucesso",
      });

      return data;
    } catch (error) {
      console.error('Error creating partner:', error);
      
      if (error instanceof Error && error.message === "Partner already exists") {
        // Already handled above
        throw error;
      }
      
      toast({
        title: "Erro",
        description: "Erro ao criar parceiro",
        variant: "destructive",
      });
      throw error;
    }
  };

  const createDirectDeal = async (dealData: any) => {
    try {
      // Create direct deal - triggers will automatically set ownership fields
      const { data, error } = await supabase
        .from('b2b_contratos')
        .insert([{
          origem: 'direto',
          nome_empresa: dealData.nome_empresa,
          setor: dealData.setor,
          localizacao: dealData.localizacao,
          contacto_nome: dealData.contacto_nome,
          contacto_email: dealData.contacto_email,
          contacto_telefone: dealData.contacto_telefone,
          cma_kwh: dealData.cma_kwh,
          duracao_meses: dealData.duracao_meses,
          margem_k: dealData.margem_k,
          comissao_calculada: 0, // Will be calculated by triggers
          estado: 'prospeccao',
          id_kam: profile?.user_id || '00000000-0000-0000-0000-000000000000' // Will be overridden by trigger
        }])
        .select()
        .single();

      if (error) throw error;

      await fetchData(); // Refresh data

      toast({
        title: "Sucesso",
        description: "Negócio direto criado com sucesso",
      });

      return data;
    } catch (error) {
      console.error('Error creating direct deal:', error);
      toast({
        title: "Erro",
        description: "Erro ao criar negócio direto",
        variant: "destructive",
      });
      throw error;
    }
  };

  useEffect(() => {
    if (profile?.user_id) {
      fetchData();
    }

    // Real-time subscription for instant updates
    if (!profile?.user_id) return;

    const channel = supabase
      .channel('b2b-crm-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'b2b_parceiros',
        },
        (payload) => {
          console.log('🤝 Partner changed:', payload);
          fetchData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'b2b_contratos',
        },
        (payload) => {
          console.log('📄 Contract changed:', payload);
          fetchData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'b2b_atividades',
        },
        (payload) => {
          console.log('📝 Activity changed:', payload);
          fetchData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.user_id]);

  return {
    partners,
    directDeals,
    activities,
    contracts,
    isLoading,
    updatePartnerState,
    updateDirectDealState,
    addActivity,
    createPartner,
    createDirectDeal,
    refetch: fetchData
  };
}