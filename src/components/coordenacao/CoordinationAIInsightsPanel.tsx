import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useCoordinationAIInsights } from "@/hooks/useCoordinationAIInsights";
import { RefreshCw, TrendingUp, AlertCircle, Target, Sparkles, Building2, Users, AlertTriangle, Store } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function CoordinationAIInsightsPanel() {
  const { data: insights, isLoading, refetch } = useCoordinationAIInsights();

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

  // Safe access to store_evaluation with fallbacks
  const storeEvaluation = insights.store_evaluation || {
    resumo_por_loja: [],
    top_5: [],
    bottom_5: [],
    status_ia_por_loja: [],
  };

  return (
    <div className="space-y-6">
      {/* Header with Refresh Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            IA de Apoio Inteligente - Coordenação
          </h2>
          <p className="text-sm text-muted-foreground">
            Análise automática da produção global e performance das equipas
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
          <CardDescription>Visão geral da produção e lojas que necessitam atenção</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Mês Atual (Global)</p>
              <p className="text-2xl font-bold">{insights.strategic.contratos_mes_atual}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Previsão Fim Mês</p>
              <p className="text-2xl font-bold text-primary">{insights.strategic.previsao_global}</p>
              {insights.strategic.previsao_global >= 102 && (
                <Badge className="bg-green-500">Excelente</Badge>
              )}
              {insights.strategic.previsao_global >= 63 && insights.strategic.previsao_global < 102 && (
                <Badge className="bg-yellow-500">Positivo</Badge>
              )}
              {insights.strategic.previsao_global < 63 && (
                <Badge variant="destructive">Abaixo do Mínimo</Badge>
              )}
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

          {/* Note: Lojas breakdown not available in current schema */}
          {insights.strategic.lojas_abaixo_minimo.length === 0 && (
            <div className="pt-4 border-t text-center text-sm text-muted-foreground">
              ℹ️ Análise por loja não disponível no schema atual
            </div>
          )}
        </CardContent>
      </Card>

      {/* IA Insights - Quality & Coherence */}
      <Card className="border-amber-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-500" />
            IA Insights - Qualidade & Coerência
          </CardTitle>
          <CardDescription>Alertas de pendentes, incoerências e falta de registos</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Pendentes por Loja */}
          {insights.insights.pendentes_por_loja.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-500" />
                Pendentes por Loja
              </p>
              <div className="space-y-2">
                {insights.insights.pendentes_por_loja.slice(0, 3).map((item) => (
                  <div key={item.loja_id} className="flex items-center justify-between p-2 bg-yellow-500/10 rounded">
                    <span className="text-sm">{item.loja_id}</span>
                    <Badge variant="outline">{item.pendentes} pendentes</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Incoerências por Utilizador */}
          {insights.insights.incoerencias_por_user.length > 0 && (
            <div className="pt-3 border-t">
              <p className="text-sm font-medium mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500" />
                Incoerências Detectadas
              </p>
              <div className="space-y-2">
                {insights.insights.incoerencias_por_user.slice(0, 5).map((item) => (
                  <div key={item.user_id} className="flex items-center justify-between p-2 bg-red-500/10 rounded">
                    <div className="text-sm">
                      <span className="font-medium">User: {item.user_id.substring(0, 8)}...</span>
                      <span className="text-xs text-muted-foreground ml-2">({item.loja_id})</span>
                    </div>
                    <Badge variant="destructive">{item.incoerencias} erros</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Utilizadores Sem Registo */}
          {insights.insights.users_sem_registo.length > 0 && (
            <div className="pt-3 border-t">
              <p className="text-sm font-medium mb-2 flex items-center gap-2">
                <Users className="w-4 h-4 text-orange-500" />
                Utilizadores com Dias Sem Registo
              </p>
              <div className="space-y-2">
                {insights.insights.users_sem_registo.slice(0, 5).map((item) => (
                  <div key={item.user_id} className="flex items-center justify-between p-2 bg-orange-500/10 rounded">
                    <span className="text-sm">User: {item.user_id.substring(0, 8)}...</span>
                    <Badge variant="outline">{item.dias_sem_registo} dias</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {insights.insights.pendentes_por_loja.length === 0 && 
           insights.insights.incoerencias_por_user.length === 0 && 
           insights.insights.users_sem_registo.length === 0 && (
            <div className="text-center py-4 text-muted-foreground">
              ✅ Sem alertas de qualidade! Todos os registos estão em ordem.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Store Evaluation */}
      <Card className="border-blue-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="w-5 h-5 text-blue-500" />
            Avaliação por Loja
          </CardTitle>
          <CardDescription>Resumo, rankings e status IA de cada loja</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Resumo por Loja - Table */}
          {storeEvaluation.resumo_por_loja.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3">📊 Resumo por Loja (Mês Atual)</h3>
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Loja</TableHead>
                      <TableHead className="text-right">Aprovados</TableHead>
                      <TableHead className="text-right">Pendentes</TableHead>
                      <TableHead className="text-right">Rejeitados</TableHead>
                      <TableHead className="text-right">Previsão</TableHead>
                      <TableHead>Classificação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {storeEvaluation.resumo_por_loja.map((loja) => (
                      <TableRow key={loja.loja_id}>
                        <TableCell className="font-medium">{loja.loja_id}</TableCell>
                        <TableCell className="text-right">{loja.contratos_aprovados}</TableCell>
                        <TableCell className="text-right">{loja.pendentes}</TableCell>
                        <TableCell className="text-right">{loja.rejeitados}</TableCell>
                        <TableCell className="text-right font-semibold">{loja.previsao_fim_mes}</TableCell>
                        <TableCell>
                          {loja.classificacao === 'excelente' && (
                            <Badge className="bg-green-500">Excelente</Badge>
                          )}
                          {loja.classificacao === 'positivo' && (
                            <Badge className="bg-yellow-500">Positivo</Badge>
                          )}
                          {loja.classificacao === 'abaixo_meta' && (
                            <Badge variant="destructive">Abaixo Meta</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {/* Rankings */}
          {storeEvaluation.top_5.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
              <div>
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  🏆 Top 5 Lojas
                </h3>
                <div className="space-y-2">
                  {storeEvaluation.top_5.map((loja, idx) => (
                    <div key={loja.loja_id} className="flex items-center justify-between p-3 bg-green-500/10 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-bold text-green-600">#{idx + 1}</span>
                        <span className="text-sm font-medium">{loja.loja_id}</span>
                      </div>
                      <span className="text-sm font-bold">{loja.contratos_aprovados} contratos</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  ⚠️ Bottom 5 Lojas
                </h3>
                <div className="space-y-2">
                  {storeEvaluation.bottom_5.map((loja, idx) => (
                    <div key={loja.loja_id} className="flex items-center justify-between p-3 bg-red-500/10 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-bold text-red-600">#{storeEvaluation.resumo_por_loja.length - idx}</span>
                        <span className="text-sm font-medium">{loja.loja_id}</span>
                      </div>
                      <span className="text-sm font-bold">{loja.contratos_aprovados} contratos</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Status IA por Loja */}
          {storeEvaluation.status_ia_por_loja.length > 0 && (
            <div className="pt-4 border-t">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-500" />
                Status IA por Loja
              </h3>
              <ul className="space-y-2">
                {storeEvaluation.status_ia_por_loja.map((status, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm p-2 bg-blue-500/5 rounded">
                    <span className="text-blue-500 mt-1">•</span>
                    <span>{status}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {storeEvaluation.resumo_por_loja.length === 0 && (
            <div className="text-center py-8 text-muted-foreground space-y-2">
              <p className="text-sm">📊 Ainda não existem registos aprovados este mês para as lojas.</p>
              <p className="text-xs">Os dados serão apresentados assim que houver registos validados.</p>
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
          <CardDescription>Ações prioritárias para a coordenação esta semana</CardDescription>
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
