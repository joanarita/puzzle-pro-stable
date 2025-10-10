import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useKAMAIInsights } from "@/hooks/useKAMAIInsights";
import { RefreshCw, TrendingUp, AlertCircle, Target, Sparkles, Building2, Network } from "lucide-react";

export function KAMAIInsightsPanel() {
  const { data: insights, isLoading, refetch } = useKAMAIInsights();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!insights) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          Sem dados disponíveis para análise.
        </CardContent>
      </Card>
    );
  }

  const getClassificationBadge = () => {
    const classification = insights.strategic.classificacao;
    if (classification === 'abaixo_meta') {
      return <Badge variant="destructive">Abaixo do Mínimo</Badge>;
    } else if (classification === 'positivo') {
      return <Badge className="bg-yellow-500">Positivo</Badge>;
    } else {
      return <Badge className="bg-green-500">Excelente</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Refresh Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            IA de Apoio Inteligente
          </h2>
          <p className="text-sm text-muted-foreground">
            Análise automática da tua produção (própria + substituições + MGM)
          </p>
        </div>
        <Button 
          onClick={() => refetch()} 
          variant="outline" 
          size="sm"
          className="gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Atualizar Análise
        </Button>
      </div>

      {/* Strategic Suggestions */}
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Sugestões Estratégicas IA
          </CardTitle>
          <CardDescription>Análise da tua produção e previsão de fim de mês</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Mês Atual</p>
              <p className="text-2xl font-bold">{insights.strategic.contratos_mes_atual}</p>
              <div className="flex items-center gap-2 text-xs">
                <Building2 className="w-3 h-3 text-blue-500" />
                <span>{insights.strategic.contratos_substituicoes} substituições</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Network className="w-3 h-3 text-green-500" />
                <span>{insights.strategic.contratos_mgm} MGM</span>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Previsão Fim Mês</p>
              <p className="text-2xl font-bold">{insights.strategic.previsao}</p>
              <div className="mt-1">{getClassificationBadge()}</div>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Mês Anterior</p>
              <p className="text-2xl font-bold">{insights.strategic.contratos_mes_anterior}</p>
              {insights.strategic.crescimento_percent !== null && (
                <p className={`text-xs ${insights.strategic.crescimento_percent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {insights.strategic.crescimento_percent >= 0 ? '▲' : '▼'} {Math.abs(insights.strategic.crescimento_percent)}%
                </p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t">
            <p className="text-sm">
              <strong>Análise:</strong> {insights.strategic.contratos_mes_atual > 0 ? (
                <>
                  Tens <strong className="text-primary">{insights.strategic.contratos_mes_atual} contratos</strong> este mês
                  ({insights.strategic.contratos_substituicoes} em substituições + {insights.strategic.contratos_mgm} via MGM própria).
                  A previsão aponta para <strong>{insights.strategic.previsao} contratos</strong> no final do mês.
                  {insights.strategic.classificacao === 'abaixo_meta' && ' Precisas de acelerar para atingir a meta mínima de 63.'}
                  {insights.strategic.classificacao === 'positivo' && ' Estás em bom caminho! Mantém o ritmo para alcançar excelência (102).'}
                  {insights.strategic.classificacao === 'excelente' && ' Excelente ritmo! Continua assim! 🚀'}
                </>
              ) : (
                'Ainda não tens produção registada este mês. É hora de começar!'
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* IA Insights */}
      <Card className="border-amber-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-500" />
            IA Insights
          </CardTitle>
          <CardDescription>Alertas e padrões detectados automaticamente</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {insights.insights.dias_sem_registo > 0 && (
            <div className="flex items-start gap-3 p-3 bg-amber-500/10 rounded-lg">
              <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5" />
              <div>
                <p className="font-medium">Dias Sem Registo</p>
                <p className="text-sm text-muted-foreground">
                  ⚠️ Atenção: tens {insights.insights.dias_sem_registo} dia{insights.insights.dias_sem_registo > 1 ? 's' : ''} útil{insights.insights.dias_sem_registo > 1 ? 'eis' : ''} sem registo este mês.
                </p>
              </div>
            </div>
          )}

          {insights.insights.registos_pendentes > 0 && (
            <div className="flex items-start gap-3 p-3 bg-blue-500/10 rounded-lg">
              <AlertCircle className="w-5 h-5 text-blue-500 mt-0.5" />
              <div>
                <p className="font-medium">Registos Pendentes</p>
                <p className="text-sm text-muted-foreground">
                  📌 Tens {insights.insights.registos_pendentes} registo{insights.insights.registos_pendentes > 1 ? 's' : ''} pendente{insights.insights.registos_pendentes > 1 ? 's' : ''} de aprovação.
                </p>
              </div>
            </div>
          )}

          {insights.insights.incoerencias > 0 && (
            <div className="flex items-start gap-3 p-3 bg-red-500/10 rounded-lg">
              <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
              <div>
                <p className="font-medium">Incoerências Detectadas</p>
                <p className="text-sm text-muted-foreground">
                  ⚠️ Encontrámos {insights.insights.incoerencias} registo{insights.insights.incoerencias > 1 ? 's' : ''} com possíveis incoerências entre totais e origens.
                </p>
              </div>
            </div>
          )}

          {insights.insights.contribuicao_mgm > 0 && (
            <div className="flex items-start gap-3 p-3 bg-green-500/10 rounded-lg">
              <Network className="w-5 h-5 text-green-500 mt-0.5" />
              <div>
                <p className="font-medium">Rede MGM Ativa</p>
                <p className="text-sm text-muted-foreground">
                  🔗 A tua rede MGM contribuiu com {insights.insights.contribuicao_mgm} contratos este mês.
                </p>
              </div>
            </div>
          )}

          {insights.strategic.contratos_substituicoes > 0 && (
            <div className="flex items-start gap-3 p-3 bg-blue-500/10 rounded-lg">
              <Building2 className="w-5 h-5 text-blue-500 mt-0.5" />
              <div>
                <p className="font-medium">Substituições Ativas</p>
                <p className="text-sm text-muted-foreground">
                  🏢 {insights.strategic.contratos_substituicoes} contratos registados em substituições → a produção conta para a loja onde substituis.
                </p>
              </div>
            </div>
          )}

          {insights.insights.dias_sem_registo === 0 && 
           insights.insights.registos_pendentes === 0 && 
           insights.insights.incoerencias === 0 && (
            <div className="text-center py-4 text-muted-foreground">
              ✅ Sem alertas! Tudo a correr bem.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Weekly Recommendations */}
      <Card className="border-green-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-green-500" />
            Recomendações Semanais
          </CardTitle>
          <CardDescription>Ações prioritárias para esta semana</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {insights.recommendations.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span className="text-sm">{rec}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
