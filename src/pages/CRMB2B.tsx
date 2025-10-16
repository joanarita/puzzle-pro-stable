import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Building2, Users, MapPin, Euro, Calendar, Briefcase, Lightbulb, Search, Calculator, Activity, UserCheck } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { useCRMB2B } from "@/hooks/useCRMB2B";
import { KanbanColumn } from "@/components/b2b/KanbanColumn";
import { PartnerModal } from "@/components/b2b/PartnerModal";
import { DirectDealModal } from "@/components/b2b/DirectDealModal";
import { CreatePartnerModal } from "@/components/b2b/CreatePartnerModal";
import { CreateDirectDealModal } from "@/components/b2b/CreateDirectDealModal";
import { NotificationBanner } from "@/components/b2b/NotificationBanner";
import { KAMSubstitutionBanner } from "@/components/b2b/KAMSubstitutionBanner";
import { LossReasonModal } from "@/components/reports/LossReasonModal";
import { B2BReportsDashboard } from "@/components/reports/B2BReportsDashboard";
import { SmartDashboard } from "@/components/crm-ai/SmartDashboard";
import { QuickInsights } from "@/components/crm-ai/QuickInsights";
import { AIInsightsSidebar } from "@/components/crm-ai/AIInsightsSidebar";
import StrategicSuggestionsPanel from "@/components/crm-ai/StrategicSuggestionsPanel";
import SalesArgumentsModal from "@/components/crm-ai/SalesArgumentsModal";
import ProspectGeneratorModal from "@/components/crm-ai/ProspectGeneratorModal";
import AlertsPanel from "@/components/b2b/AlertsPanel";
import AlertsSummaryCard from "@/components/b2b/AlertsSummaryCard";
import AlertsQuickActions from "@/components/b2b/AlertsQuickActions";
import { FollowupActivitiesPanel } from "@/components/activities/FollowupActivitiesPanel";
import { KAMSsubstitutionsPanel } from "@/components/coordination/KAMSSubstitutionsPanel";
import { SimulationFollowupsPanel } from "@/components/b2b/SimulationFollowupsPanel";

import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const PARTNER_STATES = [
  { id: 'prospeccao', label: 'Prospecção', color: 'bg-blue-500' },
  { id: 'proposta', label: 'Proposta', color: 'bg-yellow-500' },
  { id: 'fechado_ganho', label: 'Ganho', color: 'bg-green-500' },
  { id: 'fechado_perdido', label: 'Perdido', color: 'bg-red-500' }
];

const DIRECT_STATES = [
  { id: 'prospeccao', label: 'Prospecção', color: 'bg-purple-500' },
  { id: 'proposta', label: 'Proposta', color: 'bg-orange-500' },
  { id: 'ganho', label: 'Ganho', color: 'bg-green-500' },
  { id: 'perdido', label: 'Perdido', color: 'bg-red-500' }
];

export default function CRMB2B() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { toast } = useToast();
  const { 
    partners, 
    directDeals, 
    activities, 
    contracts,
    isLoading, 
    updatePartnerState, 
    updateDirectDealState,
    refetch 
  } = useCRMB2B();

  const [selectedPartner, setSelectedPartner] = useState(null);
  const [selectedDirectDeal, setSelectedDirectDeal] = useState(null);
  const [showCreatePartner, setShowCreatePartner] = useState(false);
  const [showCreateDirect, setShowCreateDirect] = useState(false);
  const [showLossModal, setShowLossModal] = useState(false);
  const [showAISidebar, setShowAISidebar] = useState(false);
  const [showLossReasonModal, setShowLossReasonModal] = useState(false);
  const [pendingLoss, setPendingLoss] = useState<{ id: string; name: string; type: 'partner' | 'direct' } | null>(null);
  const [pendingPartner, setPendingPartner] = useState(null);
  const [showSalesArgumentsModal, setShowSalesArgumentsModal] = useState(false);
  const [showProspectGeneratorModal, setShowProspectGeneratorModal] = useState(false);
  const [showAlertsPanel, setShowAlertsPanel] = useState(false);

  const canCreate = profile?.role === 'kam' || profile?.role === 'coordenacao';
  const canEdit = profile?.role !== 'direcao';

  const getPartnersByState = (state: string) => {
    return partners?.filter(partner => partner.estado === state) || [];
  };

  const getDirectDealsByState = (state: string) => {
    return directDeals?.filter(deal => deal.estado === state) || [];
  };

  const handlePartnerDrop = async (partnerId: string, newState: 'prospeccao' | 'proposta' | 'fechado_ganho' | 'fechado_perdido') => {
    if (!canEdit) return;
    
    if (newState === 'fechado_perdido') {
      // Find the partner and open new loss reason modal
      const partner = partners.find(p => p.id === partnerId);
      if (partner) {
        setPendingLoss({ 
          id: partnerId, 
          name: partner.nome, 
          type: 'partner' 
        });
        setShowLossReasonModal(true);
      }
      return;
    }
    
    // For other states, update directly
    await updatePartnerState(partnerId, newState);
  };

  const handleLossConfirm = async (motivo: string, observacoes?: string) => {
    if (pendingLoss) {
      try {
        if (pendingLoss.type === 'partner') {
          // Update partner with loss reason
          const { error } = await supabase
            .from('b2b_parceiros')
            .update({ 
              estado: 'fechado_perdido',
              motivo_perda: motivo 
            })
            .eq('id', pendingLoss.id);

          if (error) throw error;
        } else {
          // Update direct deal with loss reason
          const { error } = await supabase
            .from('b2b_contratos')
            .update({ 
              estado: 'perdido',
              motivo_perda: motivo 
            })
            .eq('id', pendingLoss.id);

          if (error) throw error;
        }

        // Refresh data
        await refetch();
        
        toast({
          title: "Sucesso",
          description: `${pendingLoss.type === 'partner' ? 'Parceiro' : 'Negócio'} marcado como perdido`,
        });
      } catch (error) {
        console.error('Error updating with loss reason:', error);
        toast({
          title: "Erro",
          description: `Erro ao atualizar ${pendingLoss.type === 'partner' ? 'parceiro' : 'negócio'}`,
          variant: "destructive",
        });
      }
    }
    setPendingLoss(null);
  };

  const handleDirectDealDrop = async (dealId: string, newState: string) => {
    if (!canEdit) return;
    
    if (newState === 'perdido') {
      // Find the deal and open new loss reason modal
      const deal = directDeals.find(d => d.id === dealId);
      if (deal) {
        setPendingLoss({ 
          id: dealId, 
          name: deal.nome_empresa || 'Cliente Direto', 
          type: 'direct' 
        });
        setShowLossReasonModal(true);
      }
      return;
    } else {
      await updateDirectDealState(dealId, newState);
    }
  };

  const getPartnerActivities = (partnerId: string) => {
    return activities?.filter(activity => activity.id_parceiro === partnerId) || [];
  };

  const getPartnerContracts = (partnerId: string) => {
    return contracts?.filter(contract => contract.id_parceiro === partnerId) || [];
  };

  const getDirectDealContracts = (dealId: string) => {
    return contracts?.filter(contract => contract.origem === 'direto' && contract.id === dealId) || [];
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5">
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              CRM B2B Unificado
            </h1>
            <p className="text-muted-foreground mt-1">
              Gestão Completa B2B + Follow-ups + Substituições KAM
            </p>
          </div>
          
          {canCreate && (
            <div className="flex gap-2">
              <Button
                onClick={() => setShowCreatePartner(true)}
                className="gap-2 hover-scale"
              >
                <Plus className="h-4 w-4" />
                Novo Parceiro
              </Button>
              <Button
                onClick={() => setShowCreateDirect(true)}
                variant="outline"
                className="gap-2 hover-scale"
              >
                <Plus className="h-4 w-4" />
                Novo Direto
              </Button>
            </div>
          )}
          
          <AlertsQuickActions />
        </div>

        {/* Quick Access to AI Tools */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <AlertsSummaryCard 
            onViewAll={() => setShowAlertsPanel(true)}
          />
          
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setShowSalesArgumentsModal(true)}>
            <CardContent className="flex items-center gap-3 py-4">
              <Lightbulb className="h-8 w-8 text-yellow-500" />
              <div>
                <h3 className="font-medium">Argumentários IA</h3>
                <p className="text-sm text-muted-foreground">Gerar por setor</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setShowProspectGeneratorModal(true)}>
            <CardContent className="flex items-center gap-3 py-4">
              <Search className="h-8 w-8 text-blue-500" />
              <div>
                <h3 className="font-medium">Prospects IA</h3>
                <p className="text-sm text-muted-foreground">Lista inteligente</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setShowAISidebar(true)}>
            <CardContent className="flex items-center gap-3 py-4">
              <Building2 className="h-8 w-8 text-purple-500" />
              <div>
                <h3 className="font-medium">IA Insights</h3>
                <p className="text-sm text-muted-foreground">Análise completa</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => {
            // If there's a selected deal, pass its data to the simulator
            let simulatorUrl = '/kam/simulator';
            if (selectedDirectDeal) {
              const params = new URLSearchParams();
              if (selectedDirectDeal.consumo_mensal_kwh) params.set('consumo', selectedDirectDeal.consumo_mensal_kwh.toString());
              if (selectedDirectDeal.duracao_meses) params.set('duracao', selectedDirectDeal.duracao_meses.toString());
              if (selectedDirectDeal.margem_k) params.set('margem', selectedDirectDeal.margem_k.toString());
              if (params.toString()) simulatorUrl += `?${params.toString()}`;
            }
            navigate(simulatorUrl);
          }}>
            <CardContent className="flex items-center gap-3 py-4">
              <Calculator className="h-8 w-8 text-primary" />
              <div>
                <h3 className="font-medium">🔢 Simular Comissão</h3>
                <p className="text-sm text-muted-foreground">
                  {selectedDirectDeal ? 'Simular com dados do negócio' : 'Ir para o simulador B2B'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {showAlertsPanel && (
          <AlertsPanel className="mb-6" />
        )}


        {/* Strategic Suggestions Panel */}
        <StrategicSuggestionsPanel className="mb-6" />

        {/* B2B Reports Dashboard */}
        <B2BReportsDashboard className="mb-6" />

        {/* Quick AI Insights */}
        <QuickInsights className="mb-6" />

        {/* Smart AI Dashboard */}
        <SmartDashboard className="mb-6" />

        {/* Notifications */}
        <NotificationBanner partners={partners} directDeals={directDeals} />

        {/* KAM Substitution Banner */}
        <KAMSubstitutionBanner />

        {/* B2B Tabs */}
        <Tabs defaultValue="pipeline" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-muted border border-border">
            <TabsTrigger value="pipeline" className="text-muted-foreground data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-600">
              Pipeline B2B
            </TabsTrigger>
            <TabsTrigger value="followups" className="text-muted-foreground data-[state=active]:bg-green-500/20 data-[state=active]:text-green-400">
              Follow-ups B2B
            </TabsTrigger>
            <TabsTrigger value="simulacoes" className="text-muted-foreground data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400">
              Simulações B2B
            </TabsTrigger>
            <TabsTrigger value="substituicoes" className="text-muted-foreground data-[state=active]:bg-red-500/20 data-[state=active]:text-red-400">
              Substituições KAM
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pipeline" className="space-y-6 mt-6">
            <div className="grid lg:grid-cols-2 gap-6">
          {/* Partners Pipeline */}
          <Card className="animate-fade-in">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-500" />
                Pipeline de Parceiros
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {PARTNER_STATES.map((state) => (
                  <KanbanColumn
                    key={state.id}
                    title={state.label}
                    color={state.color}
                    items={getPartnersByState(state.id)}
                    onItemClick={setSelectedPartner}
                    onDrop={(itemId) => handlePartnerDrop(itemId, state.id as 'prospeccao' | 'proposta' | 'fechado_ganho' | 'fechado_perdido')}
                    renderItem={(partner) => (
                      <div className="p-3 bg-card border rounded-lg hover:shadow-md transition-all duration-200 cursor-pointer hover-scale">
                        <div className="space-y-2">
                          <h4 className="font-medium text-sm">{partner.nome}</h4>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Briefcase className="h-3 w-3" />
                            {partner.setor || 'Setor não definido'}
                          </div>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {partner.localizacao || 'Localização não definida'}
                          </div>
                          {partner.potencial_estimado_kwh && (
                            <Badge variant="outline" className="text-xs text-green-600 border-green-600">
                              Potencial: {partner.potencial_estimado_kwh.toLocaleString()} kWh
                            </Badge>
                          )}
                          <Badge 
                            variant="secondary" 
                            className="text-xs"
                          >
                            {state.label}
                          </Badge>
                        </div>
                      </div>
                    )}
                    canDrop={canEdit}
                  />
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Direct Deals Pipeline */}
          <Card className="animate-fade-in">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-purple-500" />
                Pipeline de Diretos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {DIRECT_STATES.map((state) => (
                  <KanbanColumn
                    key={state.id}
                    title={state.label}
                    color={state.color}
                    items={getDirectDealsByState(state.id)}
                    onItemClick={setSelectedDirectDeal}
                    onDrop={(itemId) => handleDirectDealDrop(itemId, state.id)}
                     renderItem={(deal) => (
                       <div className="p-3 bg-card border rounded-lg hover:shadow-md transition-all duration-200 cursor-pointer hover-scale">
                         <div className="space-y-2">
                           <h4 className="font-medium text-sm">{deal.nome_empresa || 'Cliente Direto'}</h4>
                           <div className="flex items-center gap-1 text-xs text-muted-foreground">
                             <Briefcase className="h-3 w-3" />
                             {deal.setor || 'Setor não definido'}
                           </div>
                           <div className="flex items-center gap-1 text-xs text-muted-foreground">
                             <MapPin className="h-3 w-3" />
                             {deal.localizacao || 'Localização não definida'}
                           </div>
                           {deal.cma_kwh && (
                             <Badge variant="outline" className="text-xs text-green-600 border-green-600">
                               Potencial: {deal.cma_kwh.toLocaleString()} kWh
                             </Badge>
                           )}
                           {deal.contacto_nome && (
                             <div className="flex items-center gap-1 text-xs text-muted-foreground" 
                                  title={`${deal.contacto_nome} - ${deal.contacto_email} - ${deal.contacto_telefone}`}>
                               <Users className="h-3 w-3" />
                               <span>{deal.contacto_nome}</span>
                             </div>
                           )}
                           <div className="flex items-center gap-1 text-xs text-muted-foreground">
                             <Calendar className="h-3 w-3" />
                             <span>{format(new Date(deal.created_at), 'dd/MM')}</span>
                           </div>
                         </div>
                       </div>
                     )}
                    canDrop={canEdit}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
            </div>
          </TabsContent>

          <TabsContent value="followups" className="space-y-4 mt-6">
            <FollowupActivitiesPanel />
          </TabsContent>

          <TabsContent value="simulacoes" className="space-y-4 mt-6">
            <SimulationFollowupsPanel />
          </TabsContent>

          <TabsContent value="substituicoes" className="space-y-4 mt-6">
            <KAMSubstitutionsPanel />
          </TabsContent>
        </Tabs>

        {/* Modals */}
        {selectedPartner && (
          <PartnerModal
            partner={selectedPartner}
            activities={getPartnerActivities(selectedPartner.id)}
            contracts={getPartnerContracts(selectedPartner.id)}
            onClose={() => setSelectedPartner(null)}
            canEdit={canEdit}
            onUpdate={refetch}
          />
        )}

        {selectedDirectDeal && (
          <DirectDealModal
            deal={selectedDirectDeal}
            activities={[]} // Direct deal activities not implemented yet
            contracts={getDirectDealContracts(selectedDirectDeal.id)}
            onClose={() => setSelectedDirectDeal(null)}
            canEdit={canEdit}
            onUpdate={refetch}
          />
        )}

        {showCreatePartner && (
          <CreatePartnerModal
            onClose={() => {
              setShowCreatePartner(false);
              setPendingPartner(null);
            }}
            onSuccess={() => {
              setShowCreatePartner(false);
              setPendingPartner(null);
              refetch();
            }}
          />
        )}

        {showCreateDirect && (
          <CreateDirectDealModal
            onClose={() => setShowCreateDirect(false)}
            onSuccess={() => {
              setShowCreateDirect(false);
              refetch();
            }}
          />
        )}

        {/* Loss Reason Modal */}
        <LossReasonModal
          isOpen={showLossReasonModal}
          onClose={() => {
            setShowLossReasonModal(false);
            setPendingLoss(null);
          }}
          onConfirm={handleLossConfirm}
          dealName={pendingLoss?.name || ''}
          dealType={pendingLoss?.type || 'partner'}
        />
        {/* AI Insights Sidebar */}
        <AIInsightsSidebar 
          isOpen={showAISidebar} 
          onClose={() => setShowAISidebar(false)} 
        />

        {/* Sales Arguments Modal */}
        <SalesArgumentsModal
          isOpen={showSalesArgumentsModal}
          onClose={() => setShowSalesArgumentsModal(false)}
        />

        {/* Prospect Generator Modal */}
        <ProspectGeneratorModal
          isOpen={showProspectGeneratorModal}
          onClose={() => setShowProspectGeneratorModal(false)}
        />

        {/* Prospect Generator Modal */}
        <ProspectGeneratorModal
          isOpen={showProspectGeneratorModal}
          onClose={() => setShowProspectGeneratorModal(false)}
        />
      </div>
    </div>
  );
}