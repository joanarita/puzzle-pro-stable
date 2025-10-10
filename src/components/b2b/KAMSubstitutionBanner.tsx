import { useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useKAMSubstitutions, KAMSubstitution } from '@/hooks/useKAMSubstitutions';
import { useAuth } from '@/hooks/useAuth';
import { 
  AlertTriangle, 
  Pause, 
  ArrowRightLeft, 
  Clock,
  CheckCircle,
  X
} from 'lucide-react';
import { format } from 'date-fns';
import { pt } from 'date-fns/locale';

export const KAMSubstitutionBanner = () => {
  const { user, profile } = useAuth();
  const { getActiveSubstitution, substitutions } = useKAMSubstitutions();
  const [activeSubstitution, setActiveSubstitution] = useState<KAMSubstitution | null>(null);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (user && profile?.role === 'kam') {
      const substitution = getActiveSubstitution(user.id);
      setActiveSubstitution(substitution);
      setIsVisible(!!substitution);
    }
  }, [user, profile, substitutions]);

  // Don't show banner if user is not a KAM or no active substitution
  if (!user || profile?.role !== 'kam' || !activeSubstitution || !isVisible) {
    return null;
  }

  const isOriginKAM = activeSubstitution.kam_origem === user.id;
  const isDestinationKAM = activeSubstitution.kam_destino === user.id;

  if (!isOriginKAM && !isDestinationKAM) {
    return null;
  }

  const getBannerVariant = () => {
    if (isOriginKAM) {
      return activeSubstitution.tipo === 'pausa_total' ? 'default' : 'warning';
    }
    return 'info';
  };

  const getBannerIcon = () => {
    if (isOriginKAM) {
      return activeSubstitution.tipo === 'pausa_total' ? <Pause className="h-4 w-4" /> : <ArrowRightLeft className="h-4 w-4" />;
    }
    return <CheckCircle className="h-4 w-4" />;
  };

  const getBannerMessage = () => {
    if (isOriginKAM) {
      if (activeSubstitution.tipo === 'pausa_total') {
        return {
          title: 'Está em modo Comercial',
          description: `As suas atividades B2B foram pausadas temporariamente. ${activeSubstitution.atividades_pausadas} atividades pausadas desde ${format(new Date(activeSubstitution.data_inicio), 'dd/MM/yyyy', { locale: pt })}.`,
        };
      } else {
        return {
          title: 'Está em modo Comercial',
          description: `${activeSubstitution.atividades_transferidas} atividades críticas foram transferidas temporariamente e ${activeSubstitution.atividades_pausadas} atividades pausadas desde ${format(new Date(activeSubstitution.data_inicio), 'dd/MM/yyyy', { locale: pt })}.`,
        };
      }
    } else {
      return {
        title: 'Atividades Temporárias Recebidas',
        description: `Recebeu ${activeSubstitution.atividades_transferidas} atividades críticas de ${activeSubstitution.kam_origem_profile?.nome || 'outro KAM'} durante substituição.`,
      };
    }
  };

  const { title, description } = getBannerMessage();

  return (
    <Alert className={`mb-4 border-l-4 ${
      getBannerVariant() === 'warning' ? 'border-l-orange-500 bg-orange-50 dark:bg-orange-950/20' :
      getBannerVariant() === 'info' ? 'border-l-blue-500 bg-blue-50 dark:bg-blue-950/20' :
      'border-l-red-500 bg-red-50 dark:bg-red-950/20'
    }`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3 flex-1">
          {getBannerIcon()}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-medium text-foreground">{title}</h4>
              <Badge variant="outline" className="text-xs">
                Substituição Ativa
              </Badge>
              {activeSubstitution.tipo === 'transferencia_criticas' && isOriginKAM && (
                <Badge variant="outline" className="text-xs bg-purple-500/20 text-purple-400">
                  Transferência Ativa
                </Badge>
              )}
            </div>
            <AlertDescription className="text-sm">
              {description}
            </AlertDescription>
            
            {/* Additional info for origin KAM */}
            {isOriginKAM && (
              <div className="mt-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Motivo: {activeSubstitution.motivo}</span>
                  </div>
                  {activeSubstitution.data_fim && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>Previsto até: {format(new Date(activeSubstitution.data_fim), 'dd/MM/yyyy', { locale: pt })}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Additional info for destination KAM */}
            {isDestinationKAM && (
              <div className="mt-2 text-xs text-muted-foreground">
                <span>Estas atividades serão devolvidas automaticamente quando a substituição terminar.</span>
              </div>
            )}
          </div>
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsVisible(false)}
          className="h-6 w-6 p-0 opacity-70 hover:opacity-100"
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    </Alert>
  );
};