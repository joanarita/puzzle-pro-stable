import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Brain, 
  TrendingUp, 
  AlertCircle, 
  Clock, 
  CheckCircle,
  X,
  Lightbulb,
  Target
} from "lucide-react";
import { useCRMAI } from "@/hooks/useCRMAI";
import { useAuth } from "@/hooks/useAuth";

interface AIInsightsSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AIInsightsSidebar({ isOpen, onClose }: AIInsightsSidebarProps) {
  const { profile } = useAuth();
  const { insights, isLoading, getRecommendations, markRecommendationActioned } = useCRMAI();
  const [loadingRecs, setLoadingRecs] = useState(false);

  const loadQuickRecommendations = async () => {
    setLoadingRecs(true);
    try {
      const kam_id = profile?.role === 'kam' ? profile.user_id : undefined;
      await getRecommendations(kam_id);
    } finally {
      setLoadingRecs(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed top-0 right-0 h-full w-80 bg-background border-l shadow-lg z-50 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-blue-500" />
            <h3 className="font-semibold">Insights IA</h3>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {/* Quick Stats */}
          {insights?.data_summary && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Resumo Rápido</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2 text-xs">
                <div className="text-center p-2 bg-blue-50 rounded">
                  <div className="font-bold text-blue-600">{insights.data_summary.total_partners}</div>
                  <div className="text-muted-foreground">Parceiros</div>
                </div>
                <div className="text-center p-2 bg-purple-50 rounded">
                  <div className="font-bold text-purple-600">{insights.data_summary.total_direct_deals}</div>
                  <div className="text-muted-foreground">Diretos</div>
                </div>
                <div className="text-center p-2 bg-green-50 rounded">
                  <div className="font-bold text-green-600">{insights.data_summary.conversion_rate}%</div>
                  <div className="text-muted-foreground">Conversão</div>
                </div>
                <div className="text-center p-2 bg-orange-50 rounded">
                  <div className="font-bold text-orange-600">{insights.data_summary.total_activities}</div>
                  <div className="text-muted-foreground">Atividades</div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Top Priorities Mini */}
          {insights?.priorities && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Target className="h-4 w-4 text-blue-500" />
                  Top 3 Prioridades
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {insights.priorities.slice(0, 3).map((priority, index) => (
                  <div key={index} className="flex items-start gap-2 p-2 bg-accent/50 rounded text-xs">
                    <div className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
                      {priority.rank}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{priority.title}</p>
                      <Badge variant="outline" className="text-xs mt-1">
                        {priority.urgency}
                      </Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Quick Recommendations */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-yellow-500" />
                  Ações Rápidas
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={loadQuickRecommendations}
                  disabled={loadingRecs}
                >
                  {loadingRecs ? 'Loading...' : 'Refresh'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {insights?.recommendations ? (
                insights.recommendations.slice(0, 5).map((rec, index) => (
                  <div key={index} className="flex items-start gap-2 p-2 border rounded text-xs">
                    <div className="flex-1">
                      <p className="text-xs">{rec.action}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <Badge 
                          variant={rec.priority === 'high' ? 'destructive' : 'secondary'} 
                          className="text-xs"
                        >
                          {rec.priority}
                        </Badge>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markRecommendationActioned(index)}
                      disabled={rec.priority === 'low'}
                      className="p-1 h-6 w-6"
                    >
                      {rec.priority === 'low' ? (
                        <CheckCircle className="h-3 w-3 text-green-500" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-center py-4">
                  <p className="text-xs text-muted-foreground mb-2">
                    Sem recomendações ativas
                  </p>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={loadQuickRecommendations}
                    disabled={loadingRecs}
                    className="text-xs"
                  >
                    Gerar Recomendações
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pattern Insights */}
          {insights?.patterns && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  Insights Rápidos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="text-xs">
                  <div className="flex justify-between items-center">
                    <span>Conversão Parceiros:</span>
                    <Badge variant="outline" className="text-xs">
                      {insights.patterns.conversion_by_source.partners}%
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span>Conversão Diretos:</span>
                    <Badge variant="outline" className="text-xs">
                      {insights.patterns.conversion_by_source.direct}%
                    </Badge>
                  </div>
                </div>
                
                <Separator />
                
                <div className="text-xs">
                  <p className="font-medium mb-1">Top Setores:</p>
                  <div className="flex flex-wrap gap-1">
                    {insights.patterns.top_sectors.slice(0, 3).map((sector, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {sector}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Loading State */}
          {(isLoading || loadingRecs) && (
            <Card>
              <CardContent className="p-4 text-center">
                <div className="flex items-center justify-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                  <span className="text-sm text-muted-foreground">
                    Analisando dados...
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t">
        <p className="text-xs text-muted-foreground text-center">
          Powered by OpenAI GPT-4
        </p>
      </div>
    </div>
  );
}