
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Trophy, TrendingUp, AlertTriangle, Clock, Target } from "lucide-react";

interface KAMPerformance {
  kam_id: string;
  kam_nome: string;
  total_atividades: number;
  concluidas_prazo: number;
  atrasadas: number;
  taxa_cumprimento: number;
  pontos_gamificacao: number;
}

interface Props {
  kamPerformance: KAMPerformance[];
  isKAM: boolean;
  currentUserId?: string;
  globalMetrics: {
    taxa_media_cumprimento: number;
    total_contratos_risco: number;
    atrasos_por_categoria: Record<string, number>;
  };
}

export function StrategicVisionTab({ kamPerformance, isKAM, currentUserId, globalMetrics }: Props) {
  const displayData = isKAM 
    ? kamPerformance.filter(k => k.kam_id === currentUserId)
    : kamPerformance;

  const getRankColor = (index: number) => {
    if (index === 0) return "text-yellow-500";
    if (index === 1) return "text-text-tertiary";
    if (index === 2) return "text-amber-600";
    return "text-muted-foreground";
  };

  const getRankIcon = (index: number) => {
    if (index < 3) return <Trophy className={`h-5 w-5 ${getRankColor(index)}`} />;
    return <Target className="h-5 w-5 text-muted-foreground" />;
  };

  return (
    <div className="space-y-6">
      {/* Alertas Inteligentes Agregados */}
      {!isKAM && (
        <div className="grid md:grid-cols-3 gap-4">
          <Card className="border-orange-200 bg-orange-50/50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <AlertTriangle className="h-4 w-4 text-orange-600" />
                Contratos em Risco
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-600">
                {globalMetrics.total_contratos_risco}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Esta semana
              </p>
            </CardContent>
          </Card>

          <Card className="border-blue-200 bg-blue-50/50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <TrendingUp className="h-4 w-4 text-blue-600" />
                Taxa Média Global
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">
                {globalMetrics.taxa_media_cumprimento.toFixed(1)}%
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Cumprimento de prazos
              </p>
            </CardContent>
          </Card>

          <Card className="border-red-200 bg-red-50/50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <Clock className="h-4 w-4 text-red-600" />
                Atrasos Críticos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">
                {Object.values(globalMetrics.atrasos_por_categoria).reduce((a, b) => a + b, 0)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Requerem ação imediata
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Ranking de KAMs */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            {isKAM ? "Minha Performance" : "Ranking de KAMs por Cumprimento de Prazos"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {displayData.map((kam, index) => (
              <div
                key={kam.kam_id}
                className="flex items-center gap-4 p-4 rounded-lg border bg-card hover:bg-accent/5 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="flex items-center gap-2 w-12">
                    {getRankIcon(index)}
                    <span className="text-sm font-medium text-muted-foreground">
                      #{index + 1}
                    </span>
                  </div>
                  
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {kam.kam_nome.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1">
                    <div className="font-medium">{kam.kam_nome}</div>
                    <div className="text-sm text-muted-foreground">
                      {kam.concluidas_prazo}/{kam.total_atividades} atividades no prazo
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary">
                      {kam.taxa_cumprimento.toFixed(1)}%
                    </div>
                    <Progress value={kam.taxa_cumprimento} className="w-24 h-2 mt-1" />
                  </div>

                  {kam.atrasadas > 0 && (
                    <Badge variant="destructive" className="ml-2">
                      {kam.atrasadas} atrasadas
                    </Badge>
                  )}

                  <Badge variant="secondary" className="ml-2">
                    {kam.pontos_gamificacao} pts
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Distribuição de Atrasos por Categoria */}
      {!isKAM && Object.keys(globalMetrics.atrasos_por_categoria).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              Distribuição de Atrasos por Categoria
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(globalMetrics.atrasos_por_categoria).map(([categoria, count]) => (
                <div key={categoria} className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium capitalize">{categoria}</span>
                      <span className="text-sm text-muted-foreground">{count}</span>
                    </div>
                    <Progress 
                      value={(count / Object.values(globalMetrics.atrasos_por_categoria).reduce((a, b) => a + b, 0)) * 100} 
                      className="h-2"
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
