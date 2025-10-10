import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  BarChart, 
  PieChart, 
  LineChart, 
  Bar, 
  Pie, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  Legend
} from "recharts";
import { 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  Target, 
  AlertTriangle,
  CheckCircle,
  Users,
  Zap,
  Calendar,
  BarChart3,
  PieChart as PieChartIcon,
  RefreshCw
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useB2BReports, B2BKPIs } from "@/hooks/useB2BReports";
import { format } from "date-fns";

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7c7c', '#8dd1e1'];
const STATUS_COLORS = {
  success: '#10b981',
  warning: '#f59e0b', 
  danger: '#ef4444',
  info: '#3b82f6'
};

interface B2BReportsDashboardProps {
  className?: string;
}

export function B2BReportsDashboard({ className }: B2BReportsDashboardProps) {
  const { profile } = useAuth();
  const { 
    performanceData, 
    lossAnalysis, 
    postSaleAlerts, 
    isLoading,
    getKAMKPIs,
    getTeamPerformance,
    getLossAnalysis,
    getPostSaleAlerts,
    updatePostSaleStatus,
    calculatePerformanceForKAM
  } = useB2BReports();

  const [kpis, setKpis] = useState<B2BKPIs>({
    total_contratos_ativos: 0,
    volume_total_kwh: 0,
    taxa_conversao: 0,
    tempo_medio_pipeline: 0,
    contratos_pos_venda_pendentes: 0,
    alertas_expiracao: 0
  });
  const [activeTab, setActiveTab] = useState("overview");

  const isKAM = profile?.role === 'kam';
  const isCoordination = profile?.role === 'coordenacao' || profile?.role === 'direcao';

  // Load data on mount
  useEffect(() => {
    if (profile?.user_id) {
      loadDashboardData();
    }
  }, [profile?.user_id]);

  const loadDashboardData = async () => {
    if (isKAM && profile?.user_id) {
      const kamKPIs = await getKAMKPIs(profile.user_id);
      setKpis(kamKPIs);
      await getPostSaleAlerts(profile.user_id);
    } else if (isCoordination) {
      await getTeamPerformance();
      await getPostSaleAlerts();
    }
    
    await getLossAnalysis();
  };

  const refreshData = async () => {
    if (isKAM && profile?.user_id) {
      await calculatePerformanceForKAM(profile.user_id);
    }
    await loadDashboardData();
  };

  const getStatusColor = (value: number, thresholds: { good: number; warning: number }) => {
    if (value >= thresholds.good) return STATUS_COLORS.success;
    if (value >= thresholds.warning) return STATUS_COLORS.warning;
    return STATUS_COLORS.danger;
  };

  const formatKwh = (value: number) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M kWh`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}k kWh`;
    return `${value} kWh`;
  };

  const getPipelineHealthColor = (days: number) => {
    if (days <= 30) return STATUS_COLORS.success;
    if (days <= 60) return STATUS_COLORS.warning;
    return STATUS_COLORS.danger;
  };

  const getPostSaleAlertColor = (diasAtraso: number) => {
    if (diasAtraso <= 0) return STATUS_COLORS.info;
    if (diasAtraso <= 7) return STATUS_COLORS.warning;
    return STATUS_COLORS.danger;
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
            Relatórios & Inteligência B2B
          </h2>
          <p className="text-text-secondary font-medium">
            {isKAM ? 'Dashboard pessoal de performance' : 'Visão global da equipa B2B'}
          </p>
        </div>
        <Button onClick={refreshData} disabled={isLoading} className="gap-2">
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      {/* KAM KPIs */}
      {isKAM && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">
                {kpis.total_contratos_ativos}
              </div>
              <div className="text-sm text-text-secondary font-medium">Contratos Ativos</div>
              <Target className="h-4 w-4 mx-auto mt-2 text-blue-500" />
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 text-center">
              <div className="text-lg font-bold text-green-600">
                {formatKwh(kpis.volume_total_kwh)}
              </div>
              <div className="text-sm text-text-secondary font-medium">Volume Total</div>
              <Zap className="h-4 w-4 mx-auto mt-2 text-green-500" />
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 text-center">
              <div 
                className="text-2xl font-bold"
                style={{ color: getStatusColor(kpis.taxa_conversao, { good: 50, warning: 30 }) }}
              >
                {kpis.taxa_conversao.toFixed(1)}%
              </div>
              <div className="text-sm text-muted-foreground">Taxa Conversão</div>
              <TrendingUp className="h-4 w-4 mx-auto mt-2" style={{ color: getStatusColor(kpis.taxa_conversao, { good: 50, warning: 30 }) }} />
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 text-center">
              <div 
                className="text-2xl font-bold"
                style={{ color: getPipelineHealthColor(kpis.tempo_medio_pipeline) }}
              >
                {kpis.tempo_medio_pipeline}
              </div>
              <div className="text-sm text-muted-foreground">Dias Médios</div>
              <Clock className="h-4 w-4 mx-auto mt-2" style={{ color: getPipelineHealthColor(kpis.tempo_medio_pipeline) }} />
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-600">
                {kpis.contratos_pos_venda_pendentes}
              </div>
              <div className="text-sm text-muted-foreground">Pós-Venda</div>
              <Users className="h-4 w-4 mx-auto mt-2 text-orange-500" />
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-red-600">
                {kpis.alertas_expiracao}
              </div>
              <div className="text-sm text-muted-foreground">Expirações</div>
              <AlertTriangle className="h-4 w-4 mx-auto mt-2 text-red-500" />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            Visão Geral
          </TabsTrigger>
          <TabsTrigger value="performance" className="gap-2" disabled={!isCoordination}>
            <TrendingUp className="h-4 w-4" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="analysis" className="gap-2">
            <PieChartIcon className="h-4 w-4" />
            Análise Perdas
          </TabsTrigger>
          <TabsTrigger value="postsale" className="gap-2">
            <Users className="h-4 w-4" />
            Pós-Venda
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pipeline Health */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-blue-500" />
                  Saúde do Pipeline
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span>Conversão Atual</span>
                    <Badge 
                      variant={kpis.taxa_conversao >= 50 ? 'default' : kpis.taxa_conversao >= 30 ? 'secondary' : 'destructive'}
                    >
                      {kpis.taxa_conversao.toFixed(1)}%
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Tempo Médio</span>
                    <Badge 
                      variant={kpis.tempo_medio_pipeline <= 30 ? 'default' : kpis.tempo_medio_pipeline <= 60 ? 'secondary' : 'destructive'}
                    >
                      {kpis.tempo_medio_pipeline} dias
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Volume Ativo</span>
                    <span className="font-medium">{formatKwh(kpis.volume_total_kwh)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-green-500" />
                  Atividade Recente
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {postSaleAlerts.slice(0, 3).map((alert, index) => (
                    <div key={index} className="flex items-center gap-3 p-2 bg-accent/50 rounded">
                      <div 
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: getPostSaleAlertColor(alert.dias_atraso) }}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{alert.nome_empresa}</p>
                        <p className="text-xs text-muted-foreground">
                          {alert.dias_atraso > 0 ? `${alert.dias_atraso} dias em atraso` : 'Em dia'}
                        </p>
                      </div>
                    </div>
                  ))}
                  {postSaleAlerts.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Nenhum alerta pós-venda pendente
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Performance Tab (Coordination only) */}
        <TabsContent value="performance" className="space-y-6">
          {isCoordination && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Team Performance Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Performance por KAM</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={performanceData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="kam_nome" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="taxa_conversao" fill={STATUS_COLORS.info} name="Taxa Conversão %" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Volume Comparison */}
              <Card>
                <CardHeader>
                  <CardTitle>Volume por KAM (kWh)</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={performanceData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="kam_nome" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="volume_kwh_total" fill={STATUS_COLORS.success} name="Volume kWh" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* Loss Analysis Tab */}
        <TabsContent value="analysis" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Loss Reasons Pie Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChartIcon className="h-5 w-5 text-red-500" />
                  Motivos de Perda
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={lossAnalysis}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ motivo, percentage }) => `${motivo}: ${percentage}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {lossAnalysis.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Loss Analysis Details */}
            <Card>
              <CardHeader>
                <CardTitle>Análise Detalhada</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {lossAnalysis.map((loss, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">{loss.motivo}</p>
                        <p className="text-sm text-muted-foreground">
                          {loss.count} contratos • {formatKwh(loss.volume_perdido_kwh)}
                        </p>
                      </div>
                      <Badge variant="outline">{loss.percentage}%</Badge>
                    </div>
                  ))}
                  {lossAnalysis.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">
                      Nenhuma perda registrada no período
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Post-Sale Tab */}
        <TabsContent value="postsale" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-orange-500" />
                Alertas Pós-Venda
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {postSaleAlerts.map((alert, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: getPostSaleAlertColor(alert.dias_atraso) }}
                      />
                      <div>
                        <p className="font-medium">{alert.nome_empresa}</p>
                        <p className="text-sm text-muted-foreground">
                          KAM: {alert.kam_nome} • 
                          {alert.dias_atraso > 0 
                            ? ` ${alert.dias_atraso} dias em atraso`
                            : ` Prazo: ${format(new Date(alert.proximo_followup), 'dd/MM/yyyy')}`
                          }
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updatePostSaleStatus(alert.contrato_id, 'completo', 'Follow-up realizado')}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Concluído
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updatePostSaleStatus(alert.contrato_id, 'reagendado')}
                      >
                        <Calendar className="h-4 w-4 mr-1" />
                        Reagendar
                      </Button>
                    </div>
                  </div>
                ))}
                {postSaleAlerts.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">
                    Nenhum alerta pós-venda pendente
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}