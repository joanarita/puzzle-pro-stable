import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Brain, 
  TrendingUp, 
  Target, 
  Lightbulb, 
  AlertTriangle, 
  CheckCircle,
  Clock,
  Zap,
  BarChart3,
  Users,
  Eye
} from "lucide-react";
import { useCRMAI, AIInsight, Priority, Recommendation } from "@/hooks/useCRMAI";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";

interface SmartDashboardProps {
  className?: string;
}

export function SmartDashboard({ className }: SmartDashboardProps) {
  const { profile } = useAuth();
  const { 
    insights, 
    isLoading, 
    getPipelineAnalysis, 
    getRecommendations, 
    getTopPriorities, 
    getPatternAnalysis,
    markRecommendationActioned,
    clearInsights
  } = useCRMAI();
  
  const [activeTab, setActiveTab] = useState("priorities");
  const isKAM = profile?.role === 'kam';
  const kam_id = isKAM ? profile?.user_id : undefined;

  // Auto-load priorities on mount
  useEffect(() => {
    if (profile?.user_id) {
      getTopPriorities(kam_id);
    }
  }, [profile?.user_id, kam_id, getTopPriorities]);

  const handleAnalysisRequest = async (type: AIInsight['type']) => {
    clearInsights();
    
    switch (type) {
      case 'pipeline_analysis':
        await getPipelineAnalysis(kam_id);
        break;
      case 'recommendations':
        await getRecommendations(kam_id);
        break;
      case 'patterns':
        await getPatternAnalysis(kam_id);
        break;
      case 'top_priorities':
        await getTopPriorities(kam_id);
        break;
    }
  };

  const getPriorityIcon = (urgency: Priority['urgency']) => {
    switch (urgency) {
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'high':
        return <Zap className="h-4 w-4 text-orange-500" />;
      case 'medium':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <Target className="h-4 w-4 text-blue-500" />;
    }
  };

  const getRecommendationIcon = (type: Recommendation['type']) => {
    switch (type) {
      case 'follow_up':
        return <Users className="h-4 w-4 text-blue-500" />;
      case 'recovery':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'strategy':
        return <Target className="h-4 w-4 text-purple-500" />;
      case 'monitoring':
        return <Eye className="h-4 w-4 text-yellow-500" />;
      default:
        return <Lightbulb className="h-4 w-4 text-text-secondary" />;
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
            <Brain className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              CRM Inteligente
            </h2>
            <p className="text-muted-foreground">
              {isKAM ? 'Dashboard pessoal com IA' : 'Dashboard global com insights estratégicos'}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => handleAnalysisRequest('pipeline_analysis')}
            disabled={isLoading}
            className="gap-2"
          >
            <BarChart3 className="h-4 w-4" />
            Analisar Pipeline
          </Button>
          <Button
            onClick={() => handleAnalysisRequest('top_priorities')}
            disabled={isLoading}
            className="gap-2"
          >
            <Brain className="h-4 w-4" />
            {isLoading ? 'Analisando...' : 'Refresh IA'}
          </Button>
        </div>
      </div>

      {/* Data Summary */}
      {insights?.data_summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">
                {insights.data_summary.total_partners}
              </div>
              <div className="text-sm text-muted-foreground">Parceiros</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">
                {insights.data_summary.total_direct_deals}
              </div>
              <div className="text-sm text-muted-foreground">Negócios Diretos</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">
                {insights.data_summary.conversion_rate}%
              </div>
              <div className="text-sm text-muted-foreground">Taxa Conversão</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-600">
                {insights.data_summary.total_activities}
              </div>
              <div className="text-sm text-muted-foreground">Atividades</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger 
            value="priorities" 
            className="gap-2"
            onClick={() => handleAnalysisRequest('top_priorities')}
          >
            <Target className="h-4 w-4" />
            Top 5 Prioridades
          </TabsTrigger>
          <TabsTrigger 
            value="recommendations"
            className="gap-2"
            onClick={() => handleAnalysisRequest('recommendations')}
          >
            <Lightbulb className="h-4 w-4" />
            Recomendações
          </TabsTrigger>
          <TabsTrigger 
            value="patterns"
            className="gap-2"
            onClick={() => handleAnalysisRequest('patterns')}
          >
            <BarChart3 className="h-4 w-4" />
            Padrões
          </TabsTrigger>
          <TabsTrigger 
            value="analysis"
            className="gap-2"
            onClick={() => handleAnalysisRequest('pipeline_analysis')}
          >
            <Brain className="h-4 w-4" />
            Análise Completa
          </TabsTrigger>
        </TabsList>

        {/* Top Priorities */}
        <TabsContent value="priorities" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-500" />
                Top 5 Negócios para Agir Esta Semana
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : insights?.priorities ? (
                <div className="space-y-4">
                  {insights.priorities.map((priority, index) => (
                    <div key={index} className="flex items-start gap-3 p-4 border rounded-lg hover:bg-accent/50 transition-colors">
                      <div className="flex items-center gap-2">
                        <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">
                          {priority.rank}
                        </div>
                        {getPriorityIcon(priority.urgency)}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium">{priority.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1">{priority.action}</p>
                        <Badge variant="outline" className="mt-2">
                          {priority.urgency}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  Clique em "Refresh IA" para gerar prioridades inteligentes
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Recommendations */}
        <TabsContent value="recommendations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-yellow-500" />
                Recomendações de Ação Automáticas
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : insights?.recommendations ? (
                <div className="space-y-3">
                  {insights.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                      {getRecommendationIcon(rec.type)}
                      <div className="flex-1">
                        <p className="text-sm">{rec.action}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant={rec.priority === 'high' ? 'destructive' : 'secondary'} className="text-xs">
                            {rec.priority}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {rec.type}
                          </Badge>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markRecommendationActioned(index)}
                        disabled={rec.priority === 'low'}
                      >
                        {rec.priority === 'low' ? (
                          <CheckCircle className="h-4 w-4" />
                        ) : (
                          'Marcar Feito'
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  Clique na aba "Recomendações" para gerar sugestões de ação
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Patterns */}
        <TabsContent value="patterns" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-green-500" />
                Insights Estratégicos e Padrões
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : insights?.patterns ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium mb-2">Taxa de Conversão por Fonte</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Parceiros:</span>
                          <Badge variant="outline">{insights.patterns.conversion_by_source.partners}%</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Negócios Diretos:</span>
                          <Badge variant="outline">{insights.patterns.conversion_by_source.direct}%</Badge>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="font-medium mb-2">Top Setores</h4>
                      <div className="space-y-1">
                        {insights.patterns.top_sectors.map((sector, index) => (
                          <Badge key={index} variant="secondary" className="mr-1 mb-1">
                            {sector}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div>
                    <h4 className="font-medium mb-2">Análise Detalhada</h4>
                    <ScrollArea className="h-48">
                      <p className="text-sm text-muted-foreground whitespace-pre-line">
                        {insights.patterns.insights}
                      </p>
                    </ScrollArea>
                  </div>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  Clique na aba "Padrões" para gerar análise de padrões
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Full Analysis */}
        <TabsContent value="analysis" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-500" />
                Análise Completa do Pipeline
              </CardTitle>
              {insights?.generated_at && (
                <p className="text-sm text-muted-foreground">
                  Gerado em: {format(new Date(insights.generated_at), 'dd/MM/yyyy HH:mm')}
                </p>
              )}
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : insights?.summary ? (
                <ScrollArea className="h-96">
                  <div className="prose prose-sm max-w-none">
                    <p className="whitespace-pre-line text-sm leading-relaxed">
                      {insights.summary}
                    </p>
                  </div>
                </ScrollArea>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  Clique na aba "Análise Completa" para gerar insights detalhados
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}