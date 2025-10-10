import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useDirectionPremiumDashboard } from "@/hooks/useDirectionPremiumDashboard";
import { TrendingUp, DollarSign, Users, Award, AlertTriangle, Sparkles, PieChart, BarChart3 } from "lucide-react";
import { LineChart, Line, PieChart as RePieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import confetti from "canvas-confetti";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PremiumExtrasStats } from "./PremiumExtrasStats";

const COLORS = {
  nivel_25: "#eab308", // yellow-600
  nivel_30: "#f97316", // orange-500
  nivel_35: "#22c55e", // green-500
  premium: "#FFD700",
  nonPremium: "#3b82f6",
};

export function DirectionPremiumDashboard() {
  const { dashboardData, isLoading } = useDirectionPremiumDashboard();
  const [hasShownCelebration, setHasShownCelebration] = useState(false);

  // Trigger celebration when ROI exceeds 3.5x
  useEffect(() => {
    if (dashboardData?.roi_clube && dashboardData.roi_clube > 3.5 && !hasShownCelebration) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#FFD700", "#FFA500", "#FF8C00"],
      });
      setHasShownCelebration(true);
    }
  }, [dashboardData?.roi_clube, hasShownCelebration]);
  const [celebrationShown, setCelebrationShown] = useState(false);

  // Celebrate high ROI
  useEffect(() => {
    if (dashboardData && dashboardData.roi_clube > 3 && !celebrationShown) {
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 },
        colors: ["#FFD700", "#FFA500", "#FF8C00"],
      });
      setCelebrationShown(true);
    }
  }, [dashboardData, celebrationShown]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!dashboardData) return null;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-PT', {
      style: 'currency',
      currency: 'EUR',
    }).format(value);
  };

  const pieData = [
    { name: '25% Base', value: dashboardData.distribuicao.nivel_25, color: COLORS.nivel_25 },
    { name: '30% Extra', value: dashboardData.distribuicao.nivel_30, color: COLORS.nivel_30 },
    { name: '35% Máximo', value: dashboardData.distribuicao.nivel_35, color: COLORS.nivel_35 },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Highlight Banner */}
      {dashboardData.incremento_performance > 0 && (
        <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Sparkles className="h-8 w-8 text-yellow-600 animate-pulse" />
              <p className="text-lg font-semibold text-yellow-900 dark:text-yellow-100">
                ✨ O Clube Premium está a impulsionar <span className="text-2xl text-yellow-700 dark:text-yellow-300">
                  +{dashboardData.incremento_performance.toFixed(1)}%
                </span> de performance média face ao modelo tradicional.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 1. VISÃO GLOBAL */}
      <div>
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <PieChart className="h-6 w-6 text-primary" />
          Visão Global - KPIs Estratégicos
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="border-primary/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Membros Premium
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary">{dashboardData.total_membros_premium}</div>
              <p className="text-xs text-text-secondary mt-1 font-medium">
                {dashboardData.percentagem_forca_vendas.toFixed(1)}% da força de vendas
              </p>
            </CardContent>
          </Card>

          <Card className="border-yellow-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-yellow-600" />
                Custo Projetado (Mês)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">
                {formatCurrency(dashboardData.custo_projetado)}
              </div>
              <p className="text-xs text-text-secondary mt-1 font-medium">
                Trimestre: {formatCurrency(dashboardData.previsao_trimestre)}
              </p>
            </CardContent>
          </Card>

          <Card className="border-green-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Award className="h-4 w-4 text-green-600" />
                Nível 30%+
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {dashboardData.percentagem_nivel_30_plus.toFixed(0)}%
              </div>
              <p className="text-xs text-text-secondary mt-1 font-medium">
                {dashboardData.distribuicao.nivel_30 + dashboardData.distribuicao.nivel_35} colaboradores
              </p>
            </CardContent>
          </Card>

          <Card className="border-orange-500/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-orange-600" />
                ROI Clube Premium
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-600">
                {dashboardData.roi_clube.toFixed(1)}x
              </div>
              <p className="text-xs text-text-secondary mt-1 font-medium">
                Retorno por € investido
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Distribuição Donut */}
        <Card>
          <CardHeader>
            <CardTitle className="text-text-primary">Distribuição por Nível de Partilha</CardTitle>
            <CardDescription className="text-text-secondary">Percentagem de membros em cada escalão</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={(entry) => `${entry.name}: ${entry.value}`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RePieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-4">
              <div className="text-center">
                <Badge variant="outline" className="bg-yellow-500/10 text-yellow-700 border-yellow-500/30">
                  25% Base
                </Badge>
                <p className="text-2xl font-bold mt-2 text-text-primary">{dashboardData.distribuicao.nivel_25}</p>
              </div>
              <div className="text-center">
                <Badge variant="outline" className="bg-orange-500/10 text-orange-700 border-orange-500/30">
                  30% Extra
                </Badge>
                <p className="text-2xl font-bold mt-2 text-text-primary">{dashboardData.distribuicao.nivel_30}</p>
              </div>
              <div className="text-center">
                <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-500/30">
                  35% Máximo
                </Badge>
                <p className="text-2xl font-bold mt-2 text-text-primary">{dashboardData.distribuicao.nivel_35}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 2. ROI E IMPACTO */}
      <div>
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-primary" />
          ROI e Impacto na Performance
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 border-blue-500/30">
            <CardHeader>
              <CardTitle className="text-blue-900 dark:text-blue-100 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-blue-700 dark:text-blue-300" />
                Incremento Médio de Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-blue-700 dark:text-blue-300">
                +{dashboardData.incremento_performance.toFixed(1)}%
              </div>
              <p className="text-sm text-blue-800 dark:text-blue-200 mt-2 font-medium">
                Diferença entre membros Premium ({dashboardData.contratos_media_premium.toFixed(1)} contratos) 
                e não-Premium ({dashboardData.contratos_media_non_premium.toFixed(1)} contratos)
              </p>
            </CardContent>
          </Card>

          <Card className={`${dashboardData.roi_clube > 3.5 ? 'bg-gradient-to-br from-amber-500/10 to-yellow-500/10 border-amber-500/50 shadow-xl relative' : 'bg-gradient-to-br from-green-500/10 to-green-600/10 border-green-500/30'}`}>
            {dashboardData.roi_clube > 3.5 && (
              <div className="absolute -inset-0.5 bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 rounded-lg blur opacity-20 animate-pulse" />
            )}
            <CardHeader className="relative">
              <CardTitle className={`flex items-center gap-2 ${dashboardData.roi_clube > 3.5 ? 'text-amber-900 dark:text-amber-100' : 'text-green-900 dark:text-green-100'}`}>
                <DollarSign className={`h-5 w-5 ${dashboardData.roi_clube > 3.5 ? 'text-amber-600 dark:text-amber-400' : 'text-green-700 dark:text-green-300'}`} />
                ROI do Clube Premium
                {dashboardData.roi_clube > 3.5 && (
                  <Badge className="ml-auto bg-gradient-to-r from-amber-500 to-yellow-500 animate-pulse">
                    <Sparkles className="h-3 w-3 mr-1" />
                    Excecional!
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="relative">
              {dashboardData.roi_clube > 3.5 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-3 p-3 rounded-lg bg-gradient-to-r from-amber-500/10 to-yellow-500/10 border border-amber-500/30"
                >
                  <p className="text-sm font-medium flex items-center justify-center gap-2 text-amber-700 dark:text-amber-300">
                    <Sparkles className="h-4 w-4 animate-pulse" />
                    ✨ O Clube Premium está a gerar ROI excecional!
                  </p>
                </motion.div>
              )}
              <motion.div 
                className={`text-4xl font-bold ${dashboardData.roi_clube > 3.5 ? 'text-amber-600 dark:text-amber-400' : 'text-green-700 dark:text-green-300'}`}
                animate={dashboardData.roi_clube > 3.5 ? { scale: [1, 1.05, 1] } : {}}
                transition={{ duration: 2, repeat: Infinity }}
              >
                {dashboardData.roi_clube.toFixed(1)}x
              </motion.div>
              <p className="text-sm text-text-secondary mt-2 font-medium">
                Cada 1€ em partilha gera {dashboardData.roi_clube.toFixed(1)}€ em receita adicional
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Gráfico Comparativo */}
        <Card>
          <CardHeader>
            <CardTitle className="text-text-primary">Evolução Comparativa de Performance</CardTitle>
            <CardDescription className="text-text-secondary">Média de contratos: Premium vs Não-Premium (últimos 6 meses)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dashboardData.evolucao_mensal}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="mes" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="premium_avg" 
                    stroke={COLORS.premium} 
                    strokeWidth={3}
                    name="Premium" 
                    dot={{ fill: COLORS.premium, r: 6 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="non_premium_avg" 
                    stroke={COLORS.nonPremium} 
                    strokeWidth={2}
                    name="Não-Premium" 
                    dot={{ fill: COLORS.nonPremium, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. PREVISÃO E SUSTENTABILIDADE */}
      <div>
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <TrendingUp className="h-6 w-6 text-primary" />
          Previsão e Sustentabilidade
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Card className="border-purple-500/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-text-primary">
                📊 Previsão Trimestre Seguinte
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600">
                {formatCurrency(dashboardData.previsao_trimestre)}
              </div>
              <p className="text-sm text-text-secondary mt-2 font-medium">
                Com base nos dados históricos atuais
              </p>
            </CardContent>
          </Card>

          <Card className="border-cyan-500/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-text-primary">
                🎯 Cenário: +20% Novos Membros
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-text-secondary font-medium">Custo Esperado:</span>
                  <span className="font-bold text-text-primary">{formatCurrency(dashboardData.cenario_20_percent.custo_estimado)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-text-secondary font-medium">Receita Esperada:</span>
                  <span className="font-bold text-green-600">
                    {formatCurrency(dashboardData.cenario_20_percent.receita_estimada)}
                  </span>
                </div>
                <div className="pt-2 border-t">
                  <Badge variant="default" className="w-full justify-center">
                    ROI Projetado: {(dashboardData.cenario_20_percent.receita_estimada / 
                      dashboardData.cenario_20_percent.custo_estimado).toFixed(1)}x
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Alertas Automáticos */}
        {dashboardData.alertas.length > 0 && (
          <Card className="bg-gradient-to-br from-amber-500/10 to-red-500/10 border-amber-500/30">
            <CardHeader>
              <CardTitle className="text-amber-900 dark:text-amber-100 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-300" />
                Alertas e Sugestões Automáticas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {dashboardData.alertas.map((alerta, idx) => (
                  <Alert key={idx} className="border-l-4 border-l-amber-500">
                    <AlertDescription className="font-medium">
                      {alerta}
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Premium Extras Statistics */}
        <PremiumExtrasStats />

        {/* Exemplo Real */}
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              💡 Exemplo de Uso (Direção)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div>
                <span className="font-semibold">KPIs:</span>
                <p className="text-muted-foreground">
                  20 colaboradores no Clube Premium • Custo projetado: 9.240€ • 35% da equipa total
                </p>
              </div>
              <div>
                <span className="font-semibold">ROI e Impacto:</span>
                <p className="text-muted-foreground">
                  Incremento: +22% contratos • ROI: 3,5x
                </p>
              </div>
              <div>
                <span className="font-semibold">Previsão:</span>
                <p className="text-muted-foreground">
                  Se +20% entrarem → custo 11.000€, receita estimada +32.000€
                </p>
              </div>
              <div className="pt-2 border-t">
                <Badge variant="default" className="bg-green-600">
                  ✅ Sugestão: O ROI está muito acima da média. Expandir acesso gradual a mais 10% da equipa.
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
