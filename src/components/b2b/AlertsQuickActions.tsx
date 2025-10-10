import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  RefreshCw, 
  Play, 
  Settings, 
  Clock,
  Bell,
  BellOff
} from 'lucide-react';
import { useB2BAlerts } from '@/hooks/useB2BAlerts';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface AlertsQuickActionsProps {
  className?: string;
}

export default function AlertsQuickActions({ className }: AlertsQuickActionsProps) {
  const [autoProcessEnabled, setAutoProcessEnabled] = useState(true);
  const { profile } = useAuth();
  const { processAlerts, isProcessing } = useB2BAlerts();
  const { toast } = useToast();

  const canManageAlerts = profile?.role === 'coordenacao' || profile?.role === 'direcao';

  const handleManualProcess = async () => {
    if (!canManageAlerts) {
      toast({
        title: "Acesso Negado",
        description: "Apenas coordenação pode processar alertas",
        variant: "destructive",
      });
      return;
    }

    await processAlerts();
  };

  const toggleAutoProcess = () => {
    setAutoProcessEnabled(!autoProcessEnabled);
    toast({
      title: autoProcessEnabled ? "Auto-processamento Desativado" : "Auto-processamento Ativado",
      description: autoProcessEnabled 
        ? "Alertas não serão processados automaticamente" 
        : "Alertas serão processados automaticamente às 9h diariamente",
    });
  };

  if (!canManageAlerts) {
    return null;
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Button
        variant="outline"
        size="sm"
        onClick={handleManualProcess}
        disabled={isProcessing}
        className="gap-2"
      >
        {isProcessing ? (
          <>
            <RefreshCw className="h-3 w-3 animate-spin" />
            Processando...
          </>
        ) : (
          <>
            <Play className="h-3 w-3" />
            Processar Agora
          </>
        )}
      </Button>

      <Button
        variant="ghost"
        size="sm"
        onClick={toggleAutoProcess}
        className={`gap-2 ${autoProcessEnabled ? 'text-green-600' : 'text-text-secondary'}`}
      >
        {autoProcessEnabled ? (
          <>
            <Bell className="h-3 w-3" />
            Auto: ON
          </>
        ) : (
          <>
            <BellOff className="h-3 w-3" />
            Auto: OFF
          </>
        )}
      </Button>

      <div className="text-xs text-muted-foreground flex items-center gap-1">
        <Clock className="h-3 w-3" />
        Próx: 09:00h
      </div>
    </div>
  );
}