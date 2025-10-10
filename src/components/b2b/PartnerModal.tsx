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
import { Separator } from "@/components/ui/separator";
import { 
  Building2, 
  MapPin, 
  Phone, 
  Euro, 
  Plus, 
  Calendar, 
  MessageSquare,
  PhoneCall,
  Mail,
  FileText,
  Briefcase,
  Calculator
} from "lucide-react";
import { B2BPartner, B2BActivity, B2BContract } from "@/hooks/useCRMB2B";
import { DealActivitiesSection } from "@/components/b2b/DealActivitiesSection";
import { ContractCommissionDisplay } from "@/components/b2b/ContractCommissionDisplay";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

interface PartnerModalProps {
  partner: B2BPartner;
  activities: B2BActivity[];
  contracts: B2BContract[];
  onClose: () => void;
  canEdit: boolean;
  onUpdate: () => void;
}

const activityIcons = {
  reuniao: MessageSquare,
  chamada: PhoneCall,
  email: Mail,
  nota: FileText
};

const activityLabels = {
  reuniao: 'Reunião',
  chamada: 'Chamada',
  email: 'Email',
  nota: 'Nota'
};

export function PartnerModal({ 
  partner, 
  activities, 
  contracts, 
  onClose, 
  canEdit,
  onUpdate 
}: PartnerModalProps) {
  const navigate = useNavigate();

  const handleCreateContract = () => {
    // Navigate to simulator with partner context
    navigate('/kam/simulator', { state: { partnerId: partner.id, partnerName: partner.nome } });
    onClose();
  };

  const getStateColor = (estado: string) => {
    switch (estado) {
      case 'novo': return 'bg-blue-500';
      case 'negociacao': return 'bg-yellow-500';
      case 'fechado': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStateLabel = (estado: string) => {
    switch (estado) {
      case 'novo': return 'Novo';
      case 'negociacao': return 'Negociação';
      case 'fechado': return 'Fechado';
      default: return estado;
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            {partner.nome}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Partner Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Dados do Parceiro</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Nome:</span>
                    <span className="text-sm">{partner.nome}</span>
                  </div>
                  
                  {partner.setor && (
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Setor:</span>
                      <span className="text-sm">{partner.setor}</span>
                    </div>
                  )}
                  
                  {partner.localizacao && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Localização:</span>
                      <span className="text-sm">{partner.localizacao}</span>
                    </div>
                  )}
                </div>
                
                <div className="space-y-2">
                  {partner.contacto_principal && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Contacto:</span>
                      <span className="text-sm">{partner.contacto_principal}</span>
                    </div>
                  )}
                  
                  {partner.potencial_estimado && (
                    <div className="flex items-center gap-2">
                      <Euro className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Potencial:</span>
                      <span className="text-sm font-medium text-green-600">
                        {partner.potencial_estimado.toLocaleString()}€
                      </span>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${getStateColor(partner.estado)}`} />
                    <span className="text-sm font-medium">Estado:</span>
                    <Badge variant="secondary">{getStateLabel(partner.estado)}</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Activities Section */}
            <DealActivitiesSection
              dealId={partner.id}
              dealType="partner"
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
                      <div key={contract.id} className="p-3 border rounded-lg">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Badge variant="outline">
                              {contract.origem === 'parceiro' ? 'Parceiro' : 'Direto'}
                            </Badge>
                          </div>
                          
                          {/* Commission Display */}
                          <ContractCommissionDisplay contract={contract} />
                          
                          <div className="text-sm text-muted-foreground">
                            <div>CMA: {contract.cma_kwh.toLocaleString()} kWh</div>
                            <div>Duração: {contract.duracao_meses} meses</div>
                            <div>Margem K: {contract.margem_k}</div>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Criado em {format(new Date(contract.created_at), 'dd/MM/yyyy')}
                          </div>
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