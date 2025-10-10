
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Euro, TrendingUp, Users } from "lucide-react";
import type { B2BContract } from "@/hooks/useCRMB2B";
import { useB2BParameters } from "@/hooks/useB2BParameters";

interface ContractCommissionDisplayProps {
  contract: B2BContract;
}

export function ContractCommissionDisplay({ contract }: ContractCommissionDisplayProps) {
  const { getMaxPartnerMargin } = useB2BParameters();
  
  // Calculate commission breakdown dynamically for partner contracts
  const calculateCommissionBreakdown = () => {
    if (contract.origem !== 'parceiro' || !contract.comissao_calculada) {
      return null;
    }

    // Use stored values if available, otherwise calculate using defaults
    if (contract.comissao_kam && contract.comissao_parceiro) {
      return {
        kam: contract.comissao_kam,
        partner: contract.comissao_parceiro
      };
    }

    // Fallback calculation using current parameters
    const maxPartnerMargin = getMaxPartnerMargin();
    const assumedPartnerMargin = Math.min(15, maxPartnerMargin); // Default 15% or max allowed
    const partnerValue = (contract.comissao_calculada * assumedPartnerMargin) / 100;
    const kamValue = contract.comissao_calculada - partnerValue;

    return {
      kam: kamValue,
      partner: partnerValue
    };
  };

  const breakdown = calculateCommissionBreakdown();
  
  // Show "--" if commission is 0 or null
  const hasValidCommission = contract.comissao_calculada && contract.comissao_calculada > 0;

  if (!hasValidCommission) {
    return (
      <div className="flex items-center gap-2">
        <Euro className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">—</span>
      </div>
    );
  }

  if (breakdown) {
    return (
      <div className="space-y-2">
        {/* Total Commission */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Euro className="h-4 w-4 text-green-600" />
            <span className="text-sm font-medium">Total:</span>
          </div>
          <span className="text-sm font-bold text-green-600">
            {contract.comissao_calculada.toLocaleString('pt-PT', {
              style: 'currency',
              currency: 'EUR'
            })}
          </span>
        </div>

        {/* Breakdown */}
        <Card className="bg-muted/50">
          <CardContent className="p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-blue-600" />
                <span className="text-muted-foreground">KAM:</span>
              </div>
              <span className="font-medium text-blue-600">
                {breakdown.kam.toLocaleString('pt-PT', {
                  style: 'currency',
                  currency: 'EUR'
                })}
              </span>
            </div>
            
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1">
                <Users className="h-3 w-3 text-orange-600" />
                <span className="text-muted-foreground">Parceiro:</span>
              </div>
              <span className="font-medium text-orange-600">
                {breakdown.partner.toLocaleString('pt-PT', {
                  style: 'currency',
                  currency: 'EUR'
                })}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Simple display for direct deals or contracts without breakdown
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Euro className="h-4 w-4 text-green-600" />
        <span className="text-sm font-medium">Comissão:</span>
      </div>
      <span className="text-sm font-bold text-green-600">
        {contract.comissao_calculada.toLocaleString('pt-PT', {
          style: 'currency',
          currency: 'EUR'
        })}
      </span>
    </div>
  );
}