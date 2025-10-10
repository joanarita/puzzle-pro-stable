import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileCheck, FileWarning, Users, TrendingUp, Wrench, Award, Target } from "lucide-react";
import { useComercialRegistosMetrics } from "@/hooks/useComercialRegistosMetrics";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DisciplinaDiariaPanel } from "./DisciplinaDiariaPanel";

export function VisaoGeralB2C() {
  const { data: metrics, isLoading } = useComercialRegistosMetrics();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Sem dados disponíveis
      </div>
    );
  }

  const getClassificacaoBadge = () => {
    if (!metrics.previsao) return null;
    
    const config = {
      abaixo_meta: { label: "Abaixo do Mínimo (<63)", variant: "destructive" as const },
      positivo: { label: "Positivo (63-102)", variant: "default" as const },
      excelente: { label: "Excelente (>102)", variant: "default" as const },
    };
    
    return config[metrics.previsao.classificacao];
  };

  const getMotivationalMessage = () => {
    if (!metrics.previsao) return "Sem produção validada este mês.";
    
    const contratos = metrics.contratosAprovados;
    
    if (contratos === 0) return "Sem produção validada este mês.";
    if (contratos < 63) return `A caminho do patamar positivo (63). Tens ${contratos} contratos.`;
    if (contratos <= 102) return `Em positivo. Pressiona para excelente (102+). Tens ${contratos} contratos.`;
    return `Em excelente. Mantém o ritmo! Tens ${contratos} contratos.`;
  };

  const kpis = [
    { 
      title: "Contratos Aprovados", 
      value: metrics.contratosAprovados,
      icon: FileCheck, 
      color: "text-green-500",
      bgColor: "bg-green-500/10"
    },
    { 
      title: "Pendentes Validação", 
      value: metrics.contratosPendentes,
      icon: FileWarning, 
      color: "text-amber-500",
      bgColor: "bg-amber-500/10"
    },
    { 
      title: "AT (Alterações de Titularidade)", 
      value: metrics.at_total,
      icon: Wrench, 
      color: "text-blue-500",
      bgColor: "bg-blue-500/10"
    },
    { 
      title: "MGM", 
      value: metrics.origens.mgm,
      icon: Users, 
      color: "text-purple-500",
      bgColor: "bg-purple-500/10"
    },
  ];

  return (
    <div className="space-y-6">
      {/* Disciplina Diária - Destaque */}
      <DisciplinaDiariaPanel />

      {/* KPIs */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.title} className="hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {kpi.title}
                </CardTitle>
                <div className={`${kpi.bgColor} p-2 rounded-lg`}>
                  <Icon className={`h-4 w-4 ${kpi.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{kpi.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Origem dos Contratos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Origem dos Contratos (Aprovados)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Direto</span>
              <span className="text-2xl font-bold text-blue-500">{metrics.origens.direto}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">MGM</span>
              <span className="text-2xl font-bold text-purple-500">{metrics.origens.mgm}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Parceiro Social</span>
              <span className="text-2xl font-bold text-green-500">{metrics.origens.social}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Parceiro Contrato</span>
              <span className="text-2xl font-bold text-amber-500">{metrics.origens.parceiro_contrato}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Rankings */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" />
              Ranking Loja
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {metrics.ranking.loja ? `#${metrics.ranking.loja}` : "N/A"}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Posição na tua loja
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" />
              Ranking Global
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {metrics.ranking.global ? `#${metrics.ranking.global}` : "N/A"}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Posição em toda a empresa
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Previsão e Classificação */}
      {metrics.previsao && (
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                Previsão de Fecho do Mês
              </div>
              {getClassificacaoBadge() && (
                <Badge variant={getClassificacaoBadge()!.variant}>
                  {getClassificacaoBadge()!.label}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <p className="text-sm text-muted-foreground">Contratos Até Hoje</p>
                <p className="text-2xl font-bold">{metrics.previsao.contratos_ate_hoje}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Previsão Fim do Mês</p>
                <p className="text-2xl font-bold text-primary">{metrics.previsao.previsao_fim_mes}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Dias Úteis</p>
                <p className="text-2xl font-bold">
                  {metrics.previsao.dias_uteis_passados}/{metrics.previsao.dias_uteis_mes}
                </p>
              </div>
            </div>
            
            <div className="pt-4 border-t">
              <p className="text-sm text-center font-medium">
                {getMotivationalMessage()}
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
