import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useComercialMGMAIInsights } from '@/hooks/useComercialMGMAIInsights';
import { RefreshCw, AlertTriangle, CheckCircle2, TrendingUp, Users, Target, Clock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

export const ComercialMGMAIInsightsPanel = () => {
  const { data: insights, isLoading, refetch } = useComercialMGMAIInsights();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!insights) {
    return (
      <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
        <CardContent className="p-6">
          <p style={{ color: 'hsl(var(--muted-foreground))' }}>
            Ainda não existem dados suficientes para análise IA.
          </p>
        </CardContent>
      </Card>
    );
  }

  const getClassificationColor = (classification: string) => {
    switch (classification) {
      case 'excelente':
        return 'text-green-500';
      case 'positivo':
        return 'text-blue-500';
      default:
        return 'text-yellow-500';
    }
  };

  const getRecommendationIcon = (type: string) => {
    switch (type) {
      case 'critical':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <CheckCircle2 className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Refresh */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold" style={{ color: 'hsl(var(--foreground))' }}>
            Insights IA - Rede MGM
          </h3>
          <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
            Análise inteligente da tua rede e disciplina diária
          </p>
        </div>
        <Button
          onClick={() => refetch()}
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Atualizar IA
        </Button>
      </div>

      {/* Daily Discipline Alert */}
      {!insights.daily_stats.is_valid_day && (
        <Card style={{ 
          backgroundColor: 'hsl(var(--destructive) / 0.1)', 
          borderColor: 'hsl(var(--destructive))' 
        }}>
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5" />
              <div>
                <p className="font-semibold text-gray-900">
                  ⚠️ Ainda não registaste contactos hoje
                </p>
                <p className="text-sm mt-1 text-gray-900">
                  Sem contactos, não há contratos. Adiciona pelo menos 1 contacto hoje para manter a disciplina.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
              Contactos Hoje
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
              {insights.daily_stats.contacts_today}
            </div>
            <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
              {insights.daily_stats.missing_days_count > 0 
                ? `${insights.daily_stats.missing_days_count} dias sem registo este mês`
                : 'Disciplina diária mantida! 🎯'
              }
            </p>
          </CardContent>
        </Card>

        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
              Taxa de Conversão
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
              {insights.conversion_stats.conversion_rate.toFixed(1)}%
            </div>
            <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
              {insights.conversion_stats.contracts_month} contratos de {insights.conversion_stats.contacts_month} contactos
            </p>
          </CardContent>
        </Card>

        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Target className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
              Classificação
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold capitalize ${getClassificationColor(insights.conversion_stats.classification)}`}>
              {insights.conversion_stats.classification === 'abaixo_meta' ? 'Abaixo Meta' :
               insights.conversion_stats.classification === 'positivo' ? 'Positivo' : 'Excelente'}
            </div>
            <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
              {insights.conversion_stats.contracts_month} / 63 (mínimo)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Strategic Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Dead Networks */}
        {insights.dead_networks.count > 0 && (
          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="w-4 h-4 text-yellow-500" />
                Redes Mortas (+30 dias)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-3" style={{ color: 'hsl(var(--foreground))' }}>
                {insights.dead_networks.count}
              </div>
              <div className="space-y-2">
                {insights.dead_networks.contacts.slice(0, 3).map(contact => (
                  <div key={contact.id} className="flex justify-between items-center text-sm">
                    <span style={{ color: 'hsl(var(--foreground))' }}>{contact.nome}</span>
                    <Badge variant="outline" className="text-xs">
                      {contact.days_inactive} dias
                    </Badge>
                  </div>
                ))}
              </div>
              {insights.dead_networks.count > 3 && (
                <p className="text-xs mt-2" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  +{insights.dead_networks.count - 3} mais
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Pending Follow-ups */}
        {insights.pending_followups.count > 0 && (
          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-blue-500" />
                Follow-ups Pendentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-3" style={{ color: 'hsl(var(--foreground))' }}>
                {insights.pending_followups.count}
              </div>
              <div className="space-y-2">
                {insights.pending_followups.contacts.slice(0, 3).map(contact => (
                  <div key={contact.id} className="flex justify-between items-center text-sm">
                    <span style={{ color: 'hsl(var(--foreground))' }}>{contact.nome}</span>
                    <Badge variant="outline" className="text-xs capitalize">
                      {contact.estado.replace('_', ' ')}
                    </Badge>
                  </div>
                ))}
              </div>
              {insights.pending_followups.count > 3 && (
                <p className="text-xs mt-2" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  +{insights.pending_followups.count - 3} mais
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* AI Recommendations */}
      <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" style={{ color: 'hsl(var(--primary))' }} />
            Recomendações Estratégicas IA
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {insights.recommendations.map((rec, index) => (
              <div
                key={index}
                className="flex gap-3 p-3 rounded-lg"
                style={{
                  backgroundColor: rec.type === 'critical' 
                    ? 'hsl(var(--destructive) / 0.1)'
                    : rec.type === 'warning'
                    ? 'hsl(var(--warning) / 0.1)'
                    : 'hsl(var(--primary) / 0.1)'
                }}
              >
                {getRecommendationIcon(rec.type)}
                <div className="flex-1">
                  <p className="font-medium text-sm text-gray-900">
                    {rec.message}
                  </p>
                  {rec.action && (
                    <p className="text-xs mt-1 text-gray-900">
                      💡 {rec.action}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Last Updated */}
      <p className="text-xs text-center" style={{ color: 'hsl(var(--muted-foreground))' }}>
        Última atualização: {new Date(insights.last_updated).toLocaleString('pt-PT')}
      </p>
    </div>
  );
};

export default ComercialMGMAIInsightsPanel;
