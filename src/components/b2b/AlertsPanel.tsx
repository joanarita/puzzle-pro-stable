import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  AlertTriangle, 
  Bell, 
  CheckCircle2, 
  Clock, 
  Eye, 
  EyeOff, 
  RefreshCw,
  Target,
  TrendingUp,
  Users,
  Zap
} from 'lucide-react';
import { useB2BAlerts, B2BAlert } from '@/hooks/useB2BAlerts';
import { useAuth } from '@/hooks/useAuth';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface AlertsPanelProps {
  className?: string;
  kam_id?: string;
}

const severityConfig = {
  critica: {
    color: 'bg-red-50 border-red-200 text-gray-900',
    badge: 'destructive' as const,
    icon: AlertTriangle,
    iconColor: 'text-red-500'
  },
  alta: {
    color: 'bg-orange-50 border-orange-200 text-gray-900',
    badge: 'destructive' as const,
    icon: Zap,
    iconColor: 'text-orange-500'
  },
  media: {
    color: 'bg-yellow-50 border-yellow-200 text-gray-900',
    badge: 'secondary' as const,
    icon: Clock,
    iconColor: 'text-yellow-500'
  },
  baixa: {
    color: 'bg-blue-50 border-blue-200 text-gray-900',
    badge: 'outline' as const,
    icon: Target,
    iconColor: 'text-blue-500'
  }
};

const typeIcons = {
  pipeline: TrendingUp,
  pos_venda: Users,
  estrategico: Target,
  coordenacao: Bell
};

const typeLabels = {
  pipeline: 'Pipeline',
  pos_venda: 'Pós-Venda',
  estrategico: 'Estratégico',
  coordenacao: 'Coordenação'
};

export default function AlertsPanel({ className, kam_id }: AlertsPanelProps) {
  const { profile } = useAuth();
  const {
    alerts,
    isLoading,
    isProcessing,
    resolveAlert,
    processAlerts,
    getActiveAlerts,
    getCriticalAlerts,
    getAlertsByType
  } = useB2BAlerts(kam_id);

  const [activeTab, setActiveTab] = useState('active');
  
  const activeAlerts = getActiveAlerts();
  const criticalAlerts = getCriticalAlerts();
  const canProcessAlerts = profile?.role === 'coordenacao' || profile?.role === 'direcao';

  const renderAlert = (alert: B2BAlert) => {
    const config = severityConfig[alert.severidade];
    const TypeIcon = typeIcons[alert.tipo];
    const SeverityIcon = config.icon;

    return (
      <Card key={alert.id} className={`transition-all duration-200 hover:shadow-md ${config.color}`}>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex flex-col items-center gap-1">
              <div className="p-2 rounded-full bg-background/50">
                <TypeIcon className={`h-4 w-4 ${config.iconColor}`} />
              </div>
              <SeverityIcon className={`h-3 w-3 ${config.iconColor}`} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="text-xs">
                  {typeLabels[alert.tipo]}
                </Badge>
                <Badge variant={config.badge} className="text-xs">
                  {alert.severidade}
                </Badge>
                <span className="text-xs text-text-secondary font-medium">
                  {format(new Date(alert.data_criacao), 'dd/MM HH:mm')}
                </span>
              </div>

              <h4 className="font-medium text-sm mb-2 leading-tight">
                {alert.mensagem_texto}
              </h4>

              <div className="bg-background/80 rounded-md p-2 mb-3">
                <p className="text-sm text-foreground/80 leading-relaxed">
                  💡 <strong>Ação sugerida:</strong> {alert.sugestao_acao}
                </p>
              </div>

              {/* Metadata display */}
              {alert.metadata && Object.keys(alert.metadata).length > 0 && (
                <div className="text-xs text-text-secondary mb-3 space-x-3 font-medium">
                  {alert.metadata.days_stalled && (
                    <span>⏰ {alert.metadata.days_stalled} dias parado</span>
                  )}
                  {alert.metadata.potential_kwh && (
                    <span>⚡ {alert.metadata.potential_kwh.toLocaleString()} kWh</span>
                  )}
                  {alert.metadata.days_to_expiry && (
                    <span>📅 {alert.metadata.days_to_expiry} dias para expirar</span>
                  )}
                  {alert.metadata.concentration_percentage && (
                    <span>📊 {Math.round(alert.metadata.concentration_percentage)}% concentração</span>
                  )}
                </div>
              )}

              {alert.status === 'pendente' && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => resolveAlert(alert.id, 'resolvido')}
                    className="gap-1 text-xs hover-scale"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Resolver
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => resolveAlert(alert.id, 'ignorado')}
                    className="gap-1 text-xs"
                  >
                    <EyeOff className="h-3 w-3" />
                    Ignorar
                  </Button>
                </div>
              )}

              {alert.status !== 'pendente' && (
                <div className="flex items-center gap-2 mt-2">
                  <Badge 
                    variant={alert.status === 'resolvido' ? 'default' : 'secondary'}
                    className="text-xs"
                  >
                    {alert.status === 'resolvido' ? '✅ Resolvido' : '👁️ Ignorado'}
                  </Badge>
                  {alert.data_resolucao && (
                    <span className="text-xs text-muted-foreground">
                      em {format(new Date(alert.data_resolucao), 'dd/MM HH:mm')}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-orange-500" />
            Alertas & Oportunidades
            {criticalAlerts.length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {criticalAlerts.length} crítico{criticalAlerts.length > 1 ? 's' : ''}
              </Badge>
            )}
            {activeAlerts.length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {activeAlerts.length} ativo{activeAlerts.length > 1 ? 's' : ''}
              </Badge>
            )}
          </CardTitle>

          {canProcessAlerts && (
            <Button
              variant="outline"
              size="sm"
              onClick={processAlerts}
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
                  <RefreshCw className="h-3 w-3" />
                  Processar Alertas
                </>
              )}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="active" className="gap-2">
                <Bell className="h-3 w-3" />
                Ativos ({activeAlerts.length})
              </TabsTrigger>
              <TabsTrigger value="critical" className="gap-2">
                <AlertTriangle className="h-3 w-3" />
                Críticos ({criticalAlerts.length})
              </TabsTrigger>
              <TabsTrigger value="pipeline" className="gap-2">
                <TrendingUp className="h-3 w-3" />
                Pipeline
              </TabsTrigger>
              <TabsTrigger value="resolved" className="gap-2">
                <CheckCircle2 className="h-3 w-3" />
                Histórico
              </TabsTrigger>
            </TabsList>

            <TabsContent value="active" className="space-y-4 mt-4">
              {activeAlerts.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle2 className="h-12 w-12 mx-auto text-green-500 mb-4" />
                  <h3 className="text-lg font-medium mb-2">Sem Alertas Ativos! 🎉</h3>
                  <p className="text-muted-foreground">
                    Tudo sob controlo. Continue o excelente trabalho!
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-3">
                    {activeAlerts.map(renderAlert)}
                  </div>
                </ScrollArea>
              )}
            </TabsContent>

            <TabsContent value="critical" className="space-y-4 mt-4">
              {criticalAlerts.length === 0 ? (
                <div className="text-center py-8">
                  <Target className="h-12 w-12 mx-auto text-blue-500 mb-4" />
                  <h3 className="text-lg font-medium mb-2">Sem Alertas Críticos</h3>
                  <p className="text-muted-foreground">
                    Situações críticas sob controlo
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-3">
                    {criticalAlerts.map(renderAlert)}
                  </div>
                </ScrollArea>
              )}
            </TabsContent>

            <TabsContent value="pipeline" className="space-y-4 mt-4">
              <ScrollArea className="h-96">
                <div className="space-y-3">
                  {getAlertsByType('pipeline')
                    .filter(alert => alert.status === 'pendente')
                    .map(renderAlert)}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="resolved" className="space-y-4 mt-4">
              <ScrollArea className="h-96">
                <div className="space-y-3">
                  {alerts
                    .filter(alert => alert.status !== 'pendente')
                    .slice(0, 20)
                    .map(renderAlert)}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}