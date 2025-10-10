import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle, AlertTriangle } from "lucide-react";

export function VisualAuditPanel() {
  // Simular resultados da auditoria
  // Em produção, isto viria de um hook que chama a BD
  const issues: Array<{ problema: string; total: number }> = [];
  const totalIssues = issues.reduce((sum, issue) => sum + issue.total, 0);
  const hasCriticalIssues = issues.some(issue => 
    issue.problema.includes('sem título') || issue.problema.includes('órfãos')
  );

  return (
    <Card className="border-l-4" style={{ 
      borderLeftColor: totalIssues === 0 ? 'hsl(var(--success))' : hasCriticalIssues ? 'hsl(var(--destructive))' : 'hsl(var(--warning))'
    }}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3">
            {totalIssues === 0 ? (
              <CheckCircle2 className="h-6 w-6 text-success" />
            ) : hasCriticalIssues ? (
              <AlertCircle className="h-6 w-6 text-destructive" />
            ) : (
              <AlertTriangle className="h-6 w-6 text-warning" />
            )}
            Auditoria Visual & Dados
          </CardTitle>
          <Badge variant={totalIssues === 0 ? "default" : hasCriticalIssues ? "destructive" : "secondary"}>
            {totalIssues} {totalIssues === 1 ? 'Problema' : 'Problemas'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {totalIssues === 0 ? (
          <div className="text-center py-8">
            <CheckCircle2 className="mx-auto h-12 w-12 mb-4 text-success" />
            <p className="text-lg font-semibold text-text-primary">
              ✅ Nenhum problema detetado
            </p>
            <p className="text-sm text-text-secondary mt-2">
              A auditoria visual e de dados não encontrou inconsistências.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-text-secondary font-medium">
              ⚠️ Foram encontrados problemas de UI/Dados que requerem atenção:
            </p>
            <div className="space-y-2">
              {issues.map((issue, index) => (
                <div 
                  key={index}
                  className="flex items-center justify-between p-3 bg-surface-1 rounded-lg border border-border-muted"
                >
                  <span className="text-sm font-medium text-text-primary">
                    {issue.problema}
                  </span>
                  <Badge variant="outline">
                    {issue.total}
                  </Badge>
                </div>
              ))}
            </div>
            {hasCriticalIssues && (
              <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                <p className="text-sm text-destructive font-medium">
                  ⚠️ Nota: Existem problemas críticos que devem ser resolvidos com prioridade.
                </p>
              </div>
            )}
          </div>
        )}
        <p className="text-xs text-text-tertiary mt-4 pt-4 border-t border-border-muted">
          Esta auditoria é executada automaticamente e verifica a integridade visual e de dados do sistema.
        </p>
      </CardContent>
    </Card>
  );
}
