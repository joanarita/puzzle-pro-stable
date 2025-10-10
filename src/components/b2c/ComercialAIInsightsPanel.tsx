import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Sparkles, 
  TrendingUp, 
  AlertTriangle, 
  Lightbulb,
  RefreshCw,
  Target,
  BarChart3,
  AlertCircle
} from "lucide-react";
import { useComercialAIInsights } from "@/hooks/useComercialAIInsights";
import { Skeleton } from "@/components/ui/skeleton";

export function ComercialAIInsightsPanel() {
  const { data: insights, isLoading, refetch, isRefetching } = useComercialAIInsights();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-20 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!insights) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-muted-foreground">
            Sem dados disponíveis
          </div>
        </CardContent>
      </Card>
    );
  }

  const getClassificationBadge = () => {
    const config = {
      abaixo_meta: { label: "Abaixo do Mínimo", variant: "destructive" as const, color: "text-red-500" },
      positivo: { label: "Positivo", variant: "default" as const, color: "text-blue-500" },
      excelente: { label: "Excelente", variant: "default" as const, color: "text-green-500" },
    };
    return config[insights.strategic.classificacao];
  };

  const badge = getClassificationBadge();

  return (
    <div className="space-y-4">
      {/* Header with Refresh Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-primary" />
          <h2 className="text-xl font-semibold">IA de Apoio Inteligente</h2>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isRefetching}
          className="gap-2"
        >
          {isRefetching ? (
            <>
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current"></div>
              Atualizando...
            </>
          ) : (
            <>
              <RefreshCw className="h-3 w-3" />
              Atualizar Análise IA
            </>
          )}
        </Button>
      </div>

      {/* Strategic Suggestions */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Target className="h-5 w-5 text-primary" />
            Sugestões Estratégicas IA
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Este Mês</p>
              <p className="text-2xl font-bold">{insights.strategic.contratos_mes_atual}</p>
              <p className="text-xs text-muted-foreground">contratos</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Previsão</p>
              <p className={`text-2xl font-bold ${badge.color}`}>{insights.strategic.previsao}</p>
              <Badge variant={badge.variant} className="text-xs">
                {badge.label}
              </Badge>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Mês Anterior</p>
              <p className="text-2xl font-bold">{insights.strategic.contratos_mes_anterior}</p>
              {insights.strategic.crescimento_percent !== null && (
                <div className="flex items-center gap-1">
                  <TrendingUp className={`h-3 w-3 ${insights.strategic.crescimento_percent >= 0 ? 'text-green-500' : 'text-red-500'}`} />
                  <p className={`text-xs font-medium ${insights.strategic.crescimento_percent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {insights.strategic.crescimento_percent > 0 ? '+' : ''}{insights.strategic.crescimento_percent}%
                  </p>
                </div>
              )}
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <p className="text-sm font-medium">Análise:</p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {insights.strategic.contratos_mes_atual === 0 ? (
                "Ainda não tens produção registada este mês. Vamos começar!"
              ) : (
                `Tens ${insights.strategic.contratos_mes_atual} contratos este mês, a previsão é ${insights.strategic.previsao} → estás ${
                  insights.strategic.classificacao === 'abaixo_meta' ? 'abaixo do mínimo (63)' :
                  insights.strategic.classificacao === 'positivo' ? 'em positivo (63-102)' :
                  'em excelente (>102)'
                }.`
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* IA Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertCircle className="h-5 w-5 text-primary" />
            IA Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {insights.insights.dias_sem_registo > 0 && (
            <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800">
              <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                  Atenção: Dias Sem Registo
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                  Tens {insights.insights.dias_sem_registo} dia{insights.insights.dias_sem_registo > 1 ? 's' : ''} útil{insights.insights.dias_sem_registo > 1 ? 'eis' : ''} sem registo este mês.
                </p>
              </div>
            </div>
          )}

          {insights.insights.registos_pendentes > 0 && (
            <div className="flex items-start gap-3 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <AlertCircle className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  Registos Pendentes
                </p>
                <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                  Tens {insights.insights.registos_pendentes} registo{insights.insights.registos_pendentes > 1 ? 's' : ''} pendente{insights.insights.registos_pendentes > 1 ? 's' : ''} de validação.
                </p>
              </div>
            </div>
          )}

          {insights.insights.incoerencias > 0 && (
            <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800">
              <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-red-900 dark:text-red-100">
                  Incoerências Detectadas
                </p>
                <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                  {insights.insights.incoerencias} registo{insights.insights.incoerencias > 1 ? 's' : ''} com possíveis incoerências nos dados.
                </p>
              </div>
            </div>
          )}

          {insights.insights.dias_sem_registo === 0 && 
           insights.insights.registos_pendentes === 0 && 
           insights.insights.incoerencias === 0 && (
            <div className="text-center py-4">
              <div className="inline-flex items-center gap-2 text-green-600 dark:text-green-400">
                <Sparkles className="h-4 w-4" />
                <p className="text-sm font-medium">Tudo em ordem! Sem alertas.</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Weekly Recommendations */}
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Lightbulb className="h-5 w-5 text-primary" />
            Recomendações Semanais
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {insights.recommendations.map((rec, index) => (
              <div 
                key={index}
                className="flex items-start gap-3 p-3 bg-accent/50 rounded-lg hover:bg-accent transition-colors"
              >
                <BarChart3 className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <p className="text-sm leading-relaxed">{rec}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
