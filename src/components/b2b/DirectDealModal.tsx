import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  MapPin, 
  Briefcase, 
  Calculator,
  Plus,
  Calendar,
  Euro
} from "lucide-react";
import { B2BDirectDeal, B2BActivity, B2BContract } from "@/hooks/useCRMB2B";
import { DealActivitiesSection } from "@/components/b2b/DealActivitiesSection";
import { ContractCommissionDisplay } from "@/components/b2b/ContractCommissionDisplay";
import { ContractActivities } from "@/components/contracts/ContractActivities";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

interface DirectDealModalProps {
  deal: B2BDirectDeal;
  activities: B2BActivity[];
  contracts: B2BContract[];
  onClose: () => void;
  canEdit: boolean;
  onUpdate: () => void;
}

export function DirectDealModal({ 
  deal, 
  activities, 
  contracts, 
  onClose, 
  canEdit,
  onUpdate 
}: DirectDealModalProps) {
  const navigate = useNavigate();

  const handleCreateContract = () => {
    // Navigate to simulator with direct deal context
    navigate('/kam/simulator', { state: { 
      directDeal: true, 
      dealId: deal.id, 
      dealName: deal.nome_empresa || 'Cliente Direto' 
    }});
    onClose();
  };

  const getStateColor = (estado: string) => {
    switch (estado) {
      case 'prospeccao': return 'bg-purple-500';
      case 'proposta': return 'bg-orange-500';
      case 'fechado': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStateLabel = (estado: string) => {
    switch (estado) {
      case 'prospeccao': return 'Prospecção';
      case 'proposta': return 'Proposta';
      case 'fechado': return 'Fechado';
      default: return estado;
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            {deal.nome_empresa || 'Cliente Direto'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Deal Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Dados do Negócio</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Cliente:</span>
                    <span className="text-sm">{deal.nome_empresa || 'Cliente Direto'}</span>
                  </div>
                  
                  {deal.setor && (
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Setor:</span>
                      <span className="text-sm">{deal.setor}</span>
                    </div>
                  )}
                  
                  {deal.localizacao && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Localização:</span>
                      <span className="text-sm">{deal.localizacao}</span>
                    </div>
                  )}
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Euro className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">CMA:</span>
                    <span className="text-sm font-medium text-green-600">
                      {deal.cma_kwh.toLocaleString()} kWh/ano
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${getStateColor(deal.estado)}`} />
                    <span className="text-sm font-medium">Estado:</span>
                    <Badge variant="secondary">{getStateLabel(deal.estado)}</Badge>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Criado:</span>
                    <span className="text-sm">
                      {format(new Date(deal.created_at), 'dd/MM/yyyy')}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Activities Section */}
            <DealActivitiesSection
              dealId={deal.id}
              dealType="direct"
              canEdit={canEdit}
              onUpdate={onUpdate}
            />

            {/* Contracts Section */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Contratos</CardTitle>
                {canEdit && (
                  <Button
                    size="sm"
                    onClick={handleCreateContract}
                    className="gap-1"
                  >
                    <Calculator className="h-3 w-3" />
                    Criar Contrato
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-[300px] overflow-y-auto">
                  {contracts.length > 0 ? (
                    contracts.map((contract) => (
                       <div key={contract.id} className="p-3 border rounded-lg space-y-3">
                         <div className="flex items-center justify-between">
                           <Badge variant="outline">Direto</Badge>
                           <Badge variant={
                             contract.estado === 'ganho' ? 'default' : 
                             contract.estado === 'perdido' ? 'destructive' : 'secondary'
                           }>
                             {contract.estado}
                           </Badge>
                         </div>
                         
                         {/* Commission Display */}
                         <ContractCommissionDisplay contract={contract} />
                         
                         <div className="text-sm text-muted-foreground">
                           <div>CMA: {contract.cma_kwh.toLocaleString()} kWh</div>
                           <div>Duração: {contract.duracao_meses} meses</div>
                           <div>Margem K: {contract.margem_k}</div>
                         </div>

                         {/* Contract Activities */}
                         <ContractActivities 
                           contractId={contract.id}
                           contractStatus={contract.estado}
                           contractName={deal.nome_empresa || 'Cliente Direto'}
                         />

                         <div className="text-xs text-muted-foreground">
                           Criado em {format(new Date(contract.created_at), 'dd/MM/yyyy')}
                         </div>
                       </div>
                    ))
                  ) : (
                    <div className="text-center text-muted-foreground text-sm py-8">
                      Nenhum contrato associado
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}