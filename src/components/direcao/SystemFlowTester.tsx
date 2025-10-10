import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PlayCircle, CheckCircle2, XCircle, AlertTriangle, Loader2, Download, FileText, Sparkles } from "lucide-react";
import { useSystemFlowTests } from "@/hooks/useSystemFlowTests";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function SystemFlowTester() {
  const { 
    results, 
    stats, 
    isRunning, 
    runAllTests, 
    exportReport,
    cleanPlaceholders,
    resetSystemData
  } = useSystemFlowTests();

  const getStatusIcon = (status: 'success' | 'error' | 'warning') => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-success" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-destructive" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-warning" />;
    }
  };

  const getStatusBadge = (status: 'success' | 'error' | 'warning') => {
    const variants = {
      success: 'default',
      error: 'destructive',
      warning: 'secondary'
    } as const;

    return (
      <Badge variant={variants[status]}>
        {status === 'success' ? 'Sucesso' : status === 'error' ? 'Erro' : 'Aviso'}
      </Badge>
    );
  };

  const fluxoResults = results.filter(r => r.category === 'fluxo');
  const auditoriaResults = results.filter(r => r.category === 'auditoria');
  const integridadeResults = results.filter(r => r.category === 'integridade');

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-primary" />
              Testes & Auditoria Global
            </CardTitle>
            <CardDescription>
              Simulação completa dos fluxos de negócio, auditoria de dados e verificação de integridade
            </CardDescription>
          </div>
          <div className="flex gap-2">
            {stats.placeholders > 0 && (
              <Button
                onClick={cleanPlaceholders}
                disabled={isRunning}
                variant="default"
                size="lg"
                className="bg-warning hover:bg-warning/90"
              >
                <Sparkles className="mr-2 h-4 w-4" />
                Limpar {stats.placeholders} Placeholders
              </Button>
            )}
            <Button
              onClick={resetSystemData}
              disabled={isRunning}
              variant="destructive"
              size="lg"
            >
              <XCircle className="mr-2 h-4 w-4" />
              Reset Sistema
            </Button>
            {results.length > 0 && (
              <Button
                onClick={exportReport}
                variant="outline"
                size="lg"
              >
                <Download className="mr-2 h-4 w-4" />
                Exportar Relatório
              </Button>
            )}
            <Button
              onClick={runAllTests}
              disabled={isRunning}
              size="lg"
            >
              {isRunning ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  A Executar...
                </>
              ) : (
                <>
                  <PlayCircle className="mr-2 h-4 w-4" />
                  Executar Todos os Testes
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* Resumo Global */}
        {results.length > 0 && (
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card className="bg-success/10 border-success/20">
              <CardContent className="pt-6">
                <div className="text-center">
                  <CheckCircle2 className="h-8 w-8 text-success mx-auto mb-2" />
                  <div className="text-3xl font-bold text-success">{stats.success}</div>
                  <div className="text-sm text-text-secondary mt-1">Testes com Sucesso</div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-destructive/10 border-destructive/20">
              <CardContent className="pt-6">
                <div className="text-center">
                  <XCircle className="h-8 w-8 text-destructive mx-auto mb-2" />
                  <div className="text-3xl font-bold text-destructive">{stats.errors}</div>
                  <div className="text-sm text-text-secondary mt-1">Erros Detetados</div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-warning/10 border-warning/20">
              <CardContent className="pt-6">
                <div className="text-center">
                  <AlertTriangle className="h-8 w-8 text-warning mx-auto mb-2" />
                  <div className="text-3xl font-bold text-warning">{stats.warnings}</div>
                  <div className="text-sm text-text-secondary mt-1">Avisos</div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-primary/10 border-primary/20">
              <CardContent className="pt-6">
                <div className="text-center">
                  <FileText className="h-8 w-8 text-primary mx-auto mb-2" />
                  <div className="text-3xl font-bold text-primary">{stats.placeholders}</div>
                  <div className="text-sm text-text-secondary mt-1">Placeholders</div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Resultados por Categoria */}
        {results.length > 0 ? (
          <Tabs defaultValue="fluxo" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="fluxo">
                Testes de Fluxo ({fluxoResults.length})
              </TabsTrigger>
              <TabsTrigger value="auditoria">
                Auditorias ({auditoriaResults.length})
              </TabsTrigger>
              <TabsTrigger value="integridade">
                Integridade ({integridadeResults.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="fluxo">
              <ScrollArea className="h-[500px] rounded-lg border border-border-muted bg-surface-1 p-4">
                <div className="space-y-3">
                  {fluxoResults.map((result, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-4 rounded-lg bg-background border border-border-muted hover:bg-surface-1 transition-colors"
                    >
                      {getStatusIcon(result.status)}
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-text-primary">
                            {result.test}
                          </span>
                          {getStatusBadge(result.status)}
                        </div>
                        <p className="text-sm text-text-secondary">
                          {result.message}
                        </p>
                        {result.details && (
                          <pre className="mt-2 p-2 bg-surface-1 rounded text-xs overflow-auto">
                            {JSON.stringify(result.details, null, 2)}
                          </pre>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="auditoria">
              <ScrollArea className="h-[500px] rounded-lg border border-border-muted bg-surface-1 p-4">
                <div className="space-y-3">
                  {auditoriaResults.map((result, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-4 rounded-lg bg-background border border-border-muted hover:bg-surface-1 transition-colors"
                    >
                      {getStatusIcon(result.status)}
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-text-primary">
                            {result.test}
                          </span>
                          {getStatusBadge(result.status)}
                        </div>
                        <p className="text-sm text-text-secondary">
                          {result.message}
                        </p>
                        {result.details && (
                          <pre className="mt-2 p-2 bg-surface-1 rounded text-xs overflow-auto">
                            {JSON.stringify(result.details, null, 2)}
                          </pre>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="integridade">
              <ScrollArea className="h-[500px] rounded-lg border border-border-muted bg-surface-1 p-4">
                <div className="space-y-3">
                  {integridadeResults.map((result, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-4 rounded-lg bg-background border border-border-muted hover:bg-surface-1 transition-colors"
                    >
                      {getStatusIcon(result.status)}
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-text-primary">
                            {result.test}
                          </span>
                          {getStatusBadge(result.status)}
                        </div>
                        <p className="text-sm text-text-secondary">
                          {result.message}
                        </p>
                        {result.details && (
                          <pre className="mt-2 p-2 bg-surface-1 rounded text-xs overflow-auto">
                            {JSON.stringify(result.details, null, 2)}
                          </pre>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        ) : (
          <div className="text-center py-12 text-text-secondary">
            <PlayCircle className="mx-auto h-16 w-16 mb-4 opacity-20" />
            <p className="text-lg font-medium">Nenhum teste executado</p>
            <p className="text-sm mt-2">
              Clique em "Executar Todos os Testes" para iniciar a auditoria completa
            </p>
          </div>
        )}

        {/* Informação sobre os testes */}
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="p-4 bg-surface-1 rounded-lg border border-border-muted">
            <h4 className="font-semibold text-text-primary mb-3">Testes de Fluxo Avançados:</h4>
            <ul className="space-y-2 text-sm text-text-secondary">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span><strong>Comercial:</strong> Contratos diretos, comissões e propagação</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span><strong>KAM:</strong> Parceiros B2B, alertas e dashboard</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span><strong>Coordenação:</strong> Missões estratégicas e visibilidade</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span><strong>Direção:</strong> Regras de alerta e motor de regras</span>
              </li>
            </ul>
          </div>

          <div className="p-4 bg-surface-1 rounded-lg border border-border-muted">
            <h4 className="font-semibold text-text-primary mb-3">Auditorias Especiais:</h4>
            <ul className="space-y-2 text-sm text-text-secondary">
              <li className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-warning" />
                <span><strong>Placeholders:</strong> Deteção e limpeza automática de conteúdo temporário</span>
              </li>
              <li className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-warning" />
                <span><strong>Dados Órfãos:</strong> Registos sem foreign keys válidas</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span><strong>Realtime:</strong> Verificação de eventos em tempo real</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span><strong>Integridade:</strong> Consistência de dados e relações</span>
              </li>
            </ul>
            
            {stats.placeholders > 0 && (
              <div className="mt-4 p-3 bg-warning/10 border border-warning/20 rounded-lg">
                <p className="text-sm font-semibold text-warning flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Ação Recomendada
                </p>
                <p className="text-xs text-text-secondary mt-1">
                  {stats.placeholders} placeholders detetados. Clique em "Limpar Placeholders" para substituir automaticamente por conteúdo neutro.
                </p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
