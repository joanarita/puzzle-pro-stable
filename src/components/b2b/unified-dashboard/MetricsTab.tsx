
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3, TrendingUp, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface Props {
  isKAM: boolean;
  metrics: {
    followups_criados: number;
    followups_concluidos: number;
    followups_atrasados: number;
    taxa_eficacia: number;
    tempo_medio_conclusao: number;
    evolucao_semanal: Array<{
      semana: string;
      criados: number;
      concluidos: number;
      atrasados: number;
    }>;
    comparacao_carteiras?: Array<{
      carteira: string;
      total: number;
      concluidos: number;
      taxa: number;
    }>;
  };
}

export function MetricsTab({ isKAM, metrics }: Props) {
  return (
    <div className="space-y-6">
      {/* KPIs de Desempenho */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <BarChart3 className="h-4 w-4 text-blue-600" />
              Follow-ups Criados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {metrics.followups_criados}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Último período
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle className="h-4 w-4 text-green-600" />
              Concluídos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {metrics.followups_concluidos}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Com sucesso
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <AlertCircle className="h-4 w-4 text-red-600" />
              Em Atraso
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">
              {metrics.followups_atrasados}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Requerem atenção
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <TrendingUp className="h-4 w-4 text-purple-600" />
              Taxa de Eficácia
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">
              {metrics.taxa_eficacia.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Objetivo: 85%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Evolução Temporal */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Evolução Semanal/Mensal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={metrics.evolucao_semanal}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="semana" 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="criados" 
                stroke="hsl(var(--primary))" 
                strokeWidth={2}
                name="Criados"
                dot={{ fill: 'hsl(var(--primary))' }}
              />
              <Line 
                type="monotone" 
                dataKey="concluidos" 
                stroke="#10b981" 
                strokeWidth={2}
                name="Concluídos"
                dot={{ fill: '#10b981' }}
              />
              <Line 
                type="monotone" 
                dataKey="atrasados" 
                stroke="#ef4444" 
                strokeWidth={2}
                name="Atrasados"
                dot={{ fill: '#ef4444' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Comparação entre Carteiras (apenas Coordenação) */}
      {!isKAM && metrics.comparacao_carteiras && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              Comparação entre Carteiras B2B
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={metrics.comparacao_carteiras}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="carteira" 
                  className="text-xs"
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <YAxis 
                  className="text-xs"
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Bar 
                  dataKey="total" 
                  fill="hsl(var(--primary))" 
                  name="Total"
                  radius={[8, 8, 0, 0]}
                />
                <Bar 
                  dataKey="concluidos" 
                  fill="#10b981" 
                  name="Concluídos"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Tempo Médio */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-orange-600" />
            Tempo Médio de Conclusão
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="text-5xl font-bold text-orange-600">
              {metrics.tempo_medio_conclusao.toFixed(1)}
            </div>
            <p className="text-muted-foreground mt-2">dias</p>
            <Badge variant="outline" className="mt-4">
              Benchmark: 3-5 dias
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
