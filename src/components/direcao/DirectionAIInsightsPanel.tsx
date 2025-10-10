import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useDirectionAIInsights } from "@/hooks/useDirectionAIInsights";
import { RefreshCw, TrendingUp, AlertCircle, Target, Sparkles, BarChart3, Users, TrendingDown, Store } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function DirectionAIInsightsPanel() {
  const { data: insights, isLoading, refetch } = useDirectionAIInsights();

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

  // Safe access to store_strategic_evaluation with fallbacks
  const storeEval = insights.store_strategic_evaluation || {
    lojas: [],
    alertas: {
      nao_atingirao_63: [],
      em_queda: [],
      em_destaque: [],
    },
  };

  return (
    <div className="space-y-6">
      {/* Header with Refresh Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            Visão Estratégica IA - Direção
          </h2>
          <p className="text-sm text-muted-foreground">
            Análise global, risco/oportunidade e recomendações de decisão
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

      {/* Strategic Vision - Global */}
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Visão Estratégica Global
          </CardTitle>
          <CardDescription>Performance mensal, origens e distribuição de produtos</CardDescription>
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
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Variação vs Mês Anterior</p>
              <p className={`text-2xl font-bold ${insights.strategic.variacao_percent && insights.strategic.variacao_percent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {insights.strategic.variacao_percent !== null 
                  ? `${insights.strategic.variacao_percent >= 0 ? '+' : ''}${insights.strategic.variacao_percent}%`
                  : 'N/A'}
              </p>
            </div>
          </div>

          {/* Contribuição por Origem */}
          <div className="pt-4 border-t">
            <p className="text-sm font-medium mb-3 flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Contribuição por Origem
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 bg-blue-500/10 rounded-lg">
                <p className="text-xs text-muted-foreground">Direto</p>
                <p className="text-lg font-bold">{insights.strategic.origens.direto}</p>
              </div>
              <div className="p-3 bg-green-500/10 rounded-lg">
                <p className="text-xs text-muted-foreground">MGM</p>
                <p className="text-lg font-bold">{insights.strategic.origens.mgm}</p>
              </div>
              <div className="p-3 bg-purple-500/10 rounded-lg">
                <p className="text-xs text-muted-foreground">Social</p>
                <p className="text-lg font-bold">{insights.strategic.origens.social}</p>
              </div>
              <div className="p-3 bg-orange-500/10 rounded-lg">
                <p className="text-xs text-muted-foreground">Parceiro</p>
                <p className="text-lg font-bold">{insights.strategic.origens.parceiro_contrato}</p>
              </div>
            </div>
          </div>

          {/* Distribuição por Produto */}
          <div className="pt-4 border-t">
            <p className="text-sm font-medium mb-3 flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Distribuição por Produto
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">Energia</p>
                <p className="text-lg font-bold">{insights.strategic.distribuicao_produtos.energia}</p>
              </div>
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">Gás</p>
                <p className="text-lg font-bold">{insights.strategic.distribuicao_produtos.gas}</p>
              </div>
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">Solares</p>
                <p className="text-lg font-bold">{insights.strategic.distribuicao_produtos.solares}</p>
              </div>
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">AT</p>
                <p className="text-lg font-bold">{insights.strategic.distribuicao_produtos.at}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Risk & Opportunity Insights */}
      <Card className="border-amber-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-500" />
            IA Insights - Risco & Oportunidade
          </CardTitle>
          <CardDescription>Top/Bottom performers e análise de risco</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Lojas em Risco */}
          {insights.insights.lojas_em_risco > 0 && (
            <div className="p-4 bg-red-500/10 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-5 h-5 text-red-500" />
                <p className="font-medium">Utilizadores em Risco</p>
              </div>
              <p className="text-sm text-muted-foreground">
                ⚠️ {insights.insights.lojas_em_risco} utilizador{insights.insights.lojas_em_risco > 1 ? 'es' : ''} abaixo de 63 contratos → risco de não atingir positivo
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Top 5 Performers */}
            <div>
              <p className="text-sm font-medium mb-2 flex items-center gap-2">
                <Users className="w-4 h-4 text-green-500" />
                Top 5 Performers
              </p>
              <div className="space-y-2">
                {insights.insights.top_5_performers.map((performer, idx) => (
                  <div key={performer.user_id} className="flex items-center justify-between p-2 bg-green-500/10 rounded">
                    <div className="flex items-center gap-2">
                      <Badge variant="default">#{idx + 1}</Badge>
                      <span className="text-sm font-medium">{performer.nome}</span>
                    </div>
                    <span className="text-sm font-bold">{performer.contratos}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom 5 Performers */}
            <div>
              <p className="text-sm font-medium mb-2 flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-red-500" />
                Bottom 5 Performers
              </p>
              <div className="space-y-2">
                {insights.insights.bottom_5_performers.map((performer, idx) => (
                  <div key={performer.user_id} className="flex items-center justify-between p-2 bg-red-500/10 rounded">
                    <span className="text-sm font-medium">{performer.nome}</span>
                    <Badge variant="destructive">{performer.contratos}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Store Strategic Evaluation */}
      <Card className="border-blue-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="w-5 h-5 text-blue-500" />
            Avaliação Estratégica por Loja
          </CardTitle>
          <CardDescription>Tabela comparativa e alertas estratégicos para decisão</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Tabela Comparativa */}
          {storeEval.lojas.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3">📊 Tabela Comparativa (Mês Atual)</h3>
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Loja</TableHead>
                      <TableHead className="text-right">Total Atual</TableHead>
                      <TableHead className="text-right">Mês Anterior</TableHead>
                      <TableHead className="text-right">Crescimento</TableHead>
                      <TableHead className="text-right">Previsão</TableHead>
                      <TableHead>Classificação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {storeEval.lojas.map((loja) => (
                      <TableRow key={loja.loja_id}>
                        <TableCell className="font-medium">{loja.loja_id}</TableCell>
                        <TableCell className="text-right font-semibold">{loja.contratos_mes_atual}</TableCell>
                        <TableCell className="text-right text-muted-foreground">{loja.contratos_mes_anterior}</TableCell>
                        <TableCell className={`text-right font-medium ${loja.variacao_percent !== null && loja.variacao_percent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {loja.variacao_percent !== null 
                            ? `${loja.variacao_percent >= 0 ? '▲' : '▼'} ${Math.abs(loja.variacao_percent)}%`
                            : 'N/A'}
                        </TableCell>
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

          {/* Alertas Estratégicos */}
          {(storeEval.alertas.nao_atingirao_63.length > 0 || 
            storeEval.alertas.em_queda.length > 0 || 
            storeEval.alertas.em_destaque.length > 0) && (
            <div className="pt-4 border-t space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                Alertas Estratégicos
              </h3>

              {/* Lojas que não atingirão 63 */}
              {storeEval.alertas.nao_atingirao_63.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-red-600">⚠️ Lojas em risco (não atingirão 63):</p>
                  <div className="space-y-1">
                    {storeEval.alertas.nao_atingirao_63.map((alerta, idx) => (
                      <div key={idx} className="text-xs p-2 bg-red-500/10 rounded flex items-start gap-2">
                        <span className="text-red-500">•</span>
                        <span>{alerta}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lojas em queda */}
              {storeEval.alertas.em_queda.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-orange-600">📉 Lojas em queda vs mês anterior:</p>
                  <div className="space-y-1">
                    {storeEval.alertas.em_queda.map((alerta, idx) => (
                      <div key={idx} className="text-xs p-2 bg-orange-500/10 rounded flex items-start gap-2">
                        <span className="text-orange-500">•</span>
                        <span>{alerta}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lojas em destaque */}
              {storeEval.alertas.em_destaque.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-green-600">🌟 Lojas em destaque (&gt;102):</p>
                  <div className="space-y-1">
                    {storeEval.alertas.em_destaque.map((alerta, idx) => (
                      <div key={idx} className="text-xs p-2 bg-green-500/10 rounded flex items-start gap-2">
                        <span className="text-green-500">•</span>
                        <span>{alerta}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {storeEval.lojas.length === 0 && (
            <div className="text-center py-8 text-muted-foreground space-y-2">
              <p className="text-sm">📊 Ainda não existem registos aprovados este mês para as lojas.</p>
              <p className="text-xs">Os dados serão apresentados assim que houver registos validados.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Decision Recommendations */}
      <Card className="border-green-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-green-500" />
            Recomendações de Decisão
          </CardTitle>
          <CardDescription>Ações estratégicas prioritárias para a direção</CardDescription>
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
