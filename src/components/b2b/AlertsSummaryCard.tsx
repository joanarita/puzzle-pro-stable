
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle, 
  Bell, 
  Clock, 
  CheckCircle2, 
  Eye,
  TrendingUp
} from 'lucide-react';
import { useB2BAlerts } from '@/hooks/useB2BAlerts';
import { format } from 'date-fns';

interface AlertsSummaryCardProps {
  className?: string;
  onViewAll?: () => void;
}

export default function AlertsSummaryCard({ 
  className, 
  onViewAll 
}: AlertsSummaryCardProps) {
  const {
    getActiveAlerts,
    getCriticalAlerts,
    getAlertsByType,
    isLoading,
    resolveAlert
  } = useB2BAlerts();

  const activeAlerts = getActiveAlerts();
  const criticalAlerts = getCriticalAlerts();
  const pipelineAlerts = getAlertsByType('pipeline').filter(a => a.status === 'pendente');
  const posVendaAlerts = getAlertsByType('pos_venda').filter(a => a.status === 'pendente');

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }

  // Don't show if no active alerts
  if (activeAlerts.length === 0) {
    return (
      <Card className={`${className} border-green-200 bg-green-50/50`}>
        <CardContent className="flex items-center gap-3 py-4">
          <CheckCircle2 className="h-8 w-8 text-green-500" />
          <div>
            <h3 className="font-medium text-green-800">Sem Alertas Ativos</h3>
            <p className="text-sm text-green-600">Pipeline sob controlo! 🎉</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`${className} hover:shadow-md transition-shadow`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4 text-orange-500" />
            Alertas & Ações
            {criticalAlerts.length > 0 && (
              <Badge variant="destructive" className="text-xs">
                {criticalAlerts.length} crítico{criticalAlerts.length > 1 ? 's' : ''}
              </Badge>
            )}
          </CardTitle>
          {onViewAll && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onViewAll}
              className="gap-1 text-xs"
            >
              <Eye className="h-3 w-3" />
              Ver Todos
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 bg-red-50 rounded-lg">
            <div className="text-lg font-bold text-red-600">{criticalAlerts.length}</div>
            <div className="text-xs text-red-600">Críticos</div>
          </div>
          <div className="p-2 bg-yellow-50 rounded-lg">
            <div className="text-lg font-bold text-yellow-600">{pipelineAlerts.length}</div>
            <div className="text-xs text-yellow-600">Pipeline</div>
          </div>
          <div className="p-2 bg-blue-50 rounded-lg">
            <div className="text-lg font-bold text-blue-600">{posVendaAlerts.length}</div>
            <div className="text-xs text-blue-600">Pós-Venda</div>
          </div>
        </div>

        {/* Top 3 Most Critical Alerts */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Top 3 Prioridades:</h4>
          {activeAlerts
            .sort((a, b) => {
              const severityOrder = { critica: 0, alta: 1, media: 2, baixa: 3 };
              return severityOrder[a.severidade] - severityOrder[b.severidade];
            })
            .slice(0, 3)
            .map((alert, index) => (
              <div
                key={alert.id}
                className={`p-3 rounded-lg border-l-4 ${
                  alert.severidade === 'critica' 
                    ? 'border-l-red-500 bg-red-50/50' 
                    : alert.severidade === 'alta'
                    ? 'border-l-orange-500 bg-orange-50/50'
                    : 'border-l-yellow-500 bg-yellow-50/50'
                }`}
              >
                <div className="flex items-start gap-2">
                  <div className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-tight mb-1">
                      {alert.mensagem_texto.length > 60 
                        ? alert.mensagem_texto.substring(0, 60) + '...'
                        : alert.mensagem_texto
                      }
                    </p>
                    <p className="text-xs text-muted-foreground mb-2">
                      💡 {alert.sugestao_acao.length > 50 
                          ? alert.sugestao_acao.substring(0, 50) + '...'
                          : alert.sugestao_acao
                        }
                    </p>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={alert.severidade === 'critica' || alert.severidade === 'alta' ? 'destructive' : 'secondary'}
                        className="text-xs"
                      >
                        {alert.severidade}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(alert.data_criacao), 'dd/MM HH:mm')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
        </div>

        {activeAlerts.length > 3 && (
          <div className="text-center pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onViewAll}
              className="gap-2 w-full"
            >
              <TrendingUp className="h-3 w-3" />
              Ver Mais {activeAlerts.length - 3} Alertas
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}