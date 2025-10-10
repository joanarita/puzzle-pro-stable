import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Brain, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Zap,
  BarChart3
} from "lucide-react";
import { useCRMAI } from "@/hooks/useCRMAI";
import { useAuth } from "@/hooks/useAuth";

interface QuickInsightsProps {
  className?: string;
}

export function QuickInsights({ className }: QuickInsightsProps) {
  const { profile } = useAuth();
  const { insights, isLoading, getTopPriorities } = useCRMAI();
  const [autoRefresh, setAutoRefresh] = useState(true);

  const isKAM = profile?.role === 'kam';
  const kam_id = isKAM ? profile?.user_id : undefined;

  // Auto-refresh insights every 30 minutes
  useEffect(() => {
    if (!autoRefresh || !profile?.user_id) return;

    const interval = setInterval(() => {
      getTopPriorities(kam_id);
    }, 30 * 60 * 1000); // 30 minutes

    return () => clearInterval(interval);
  }, [autoRefresh, profile?.user_id, kam_id, getTopPriorities]);

  const getUrgencyStats = () => {
    if (!insights?.priorities) return { critical: 0, high: 0, medium: 0, low: 0 };
    
    return insights.priorities.reduce((acc, priority) => {
      acc[priority.urgency] = (acc[priority.urgency] || 0) + 1;
      return acc;
    }, { critical: 0, high: 0, medium: 0, low: 0 });
  };

  const urgencyStats = getUrgencyStats();

  return (
    <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 ${className}`}>
      {/* Performance Overview */}
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-blue-500" />
            Performance Geral
          </CardTitle>
        </CardHeader>
        <CardContent>
          {insights?.data_summary ? (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Taxa Conversão:</span>
                <Badge variant={insights.data_summary.conversion_rate > 50 ? 'default' : 'secondary'}>
                  {insights.data_summary.conversion_rate}%
                </Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span>Pipeline Ativo:</span>
                <span className="font-medium">
                  {insights.data_summary.total_partners + insights.data_summary.total_direct_deals}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Atividades:</span>
                <span className="font-medium">{insights.data_summary.total_activities}</span>
              </div>
            </div>
          ) : (
            <div className="text-center text-sm text-text-secondary">
              <Brain className="h-8 w-8 mx-auto mb-2 text-text-tertiary" />
              <p>Carregue insights para ver performance</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Priority Urgency */}
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-orange-500" />
            Urgência das Prioridades
          </CardTitle>
        </CardHeader>
        <CardContent>
          {insights?.priorities ? (
            <div className="space-y-2">
              {urgencyStats.critical > 0 && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                    <span className="text-sm">Crítico</span>
                  </div>
                  <Badge variant="destructive">{urgencyStats.critical}</Badge>
                </div>
              )}
              {urgencyStats.high > 0 && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                    <span className="text-sm">Alto</span>
                  </div>
                  <Badge variant="destructive">{urgencyStats.high}</Badge>
                </div>
              )}
              {urgencyStats.medium > 0 && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                    <span className="text-sm">Médio</span>
                  </div>
                  <Badge variant="secondary">{urgencyStats.medium}</Badge>
                </div>
              )}
              <div className="text-xs text-muted-foreground mt-2">
                Total: {insights.priorities.length} prioridades ativas
              </div>
            </div>
          ) : (
            <div className="text-center text-sm text-text-secondary">
              <Clock className="h-8 w-8 mx-auto mb-2 text-text-tertiary" />
              <p>Nenhuma prioridade detectada</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* AI Health */}
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Brain className="h-4 w-4 text-purple-500" />
            Status IA
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm">Estado:</span>
              <div className="flex items-center gap-1">
                {isLoading ? (
                  <>
                    <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                    <span className="text-xs text-yellow-600">Analisando</span>
                  </>
                ) : insights ? (
                  <>
                    <CheckCircle className="h-3 w-3 text-green-500" />
                    <span className="text-xs text-green-600">Ativo</span>
                  </>
                ) : (
                  <>
                    <div className="w-2 h-2 bg-text-tertiary rounded-full"></div>
                    <span className="text-xs text-text-tertiary">Inativo</span>
                  </>
                )}
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm">Última Análise:</span>
              <span className="text-xs text-muted-foreground">
                {insights?.generated_at 
                  ? new Date(insights.generated_at).toLocaleTimeString('pt-PT', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })
                  : 'Nunca'
                }
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">Auto-refresh:</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setAutoRefresh(!autoRefresh)}
                className="h-6 px-2"
              >
                {autoRefresh ? (
                  <Zap className="h-3 w-3 text-green-500" />
                ) : (
                  <Clock className="h-3 w-3 text-text-tertiary" />
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}