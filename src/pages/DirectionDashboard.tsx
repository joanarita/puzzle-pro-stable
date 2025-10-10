import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Crown, Settings, Network, Building2, AlertCircle, Sparkles, LayoutDashboard, Database } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDirectionDashboard } from '@/hooks/useDirectionDashboard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { PremiumExtrasManagement } from '@/components/direcao/PremiumExtrasManagement';
import { DirectionPremiumDashboard } from '@/components/direcao/DirectionPremiumDashboard';
import { AdvancedPremiumClubCard } from '@/components/coordenacao/AdvancedPremiumClubCard';
import { MonthlyReportsPanel } from '@/components/reports/MonthlyReportsPanel';

export default function DirectionDashboard() {
  const { stats, isLoading } = useDirectionDashboard();

  const hasAlerts = false;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[hsl(222,47%,11%)] p-8">
        <Skeleton className="h-64 w-full rounded-3xl mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[hsl(222,47%,11%)]">
      {/* Hero Banner with Royal Blue → Turquoise Gradient */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[hsl(224,76%,48%)] via-[hsl(207,90%,54%)] to-[hsl(180,78%,55%)] rounded-3xl mx-8 mt-8 mb-8 p-16 shadow-2xl">
        {/* Decorative icons */}
        <div className="absolute top-8 left-1/2 -translate-x-1/2 flex gap-8 opacity-40">
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            👑
          </div>
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            📈
          </div>
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            🎯
          </div>
        </div>
        
        <div className="relative z-10 text-center text-white">
          <h1 className="text-5xl font-bold mb-4">
            👑 Direção Estratégica!
          </h1>
          <p className="text-xl opacity-90">
            Onde visão e execução se unem para transformar resultados.
          </p>
          {stats?.kpisEstrategicos && stats.kpisEstrategicos.percentual >= 70 && (
            <p className="text-lg mt-4 font-semibold bg-white/20 rounded-full px-6 py-2 inline-block">
              ✨ Já atingiste {stats.kpisEstrategicos.percentual}% da meta trimestral.
            </p>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-8 mb-8">
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full max-w-3xl grid-cols-3">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="premium-dashboard" className="flex items-center gap-2">
              <Crown className="w-4 h-4" />
              Dashboard Premium
            </TabsTrigger>
            <TabsTrigger value="extras" className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Extras Clube Premium
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            {/* KPIs - 4 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto mb-12 px-8">
        {/* Estratégia Global */}
        <Card className="relative bg-gradient-to-br from-[hsl(224,76%,48%)] to-[hsl(224,76%,38%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Crown className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.kpisEstrategicos.percentual || 0}%</div>
              <h3 className="text-lg font-semibold mb-1">Meta Trimestral</h3>
              <p className="text-sm opacity-80">{stats?.kpisEstrategicos.realizadoTrimestral || 0} / {stats?.kpisEstrategicos.metaTrimestral || 0}</p>
            </div>
          </CardContent>
        </Card>

        {/* Parametrização */}
        <Card className="relative bg-gradient-to-br from-[hsl(207,90%,54%)] to-[hsl(207,90%,44%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            {hasAlerts && (
              <Badge variant="destructive" className="absolute top-2 right-2 h-6 w-6 p-0 flex items-center justify-center rounded-full bg-red-500">
                <AlertCircle className="h-3 w-3" />
              </Badge>
            )}
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Settings className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.totalB2CGlobal || 0}</div>
              <h3 className="text-lg font-semibold mb-1">B2C Global</h3>
              <p className="text-sm opacity-80">Total aprovados</p>
            </div>
          </CardContent>
        </Card>

        {/* MGM Global */}
        <Card className="relative bg-gradient-to-br from-[hsl(180,78%,55%)] to-[hsl(180,78%,45%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Network className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.mgmGlobal || 0}</div>
              <h3 className="text-lg font-semibold mb-1">MGM Global</h3>
              <p className="text-sm opacity-80">Total empresa</p>
            </div>
          </CardContent>
        </Card>

        {/* B2B Global */}
        <Card className="relative bg-gradient-to-br from-[hsl(195,92%,62%)] to-[hsl(195,92%,52%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Building2 className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.totalB2BkWhAngariados || 0}</div>
              <h3 className="text-lg font-semibold mb-1">B2B Global (kWh)</h3>
              <p className="text-sm opacity-80">kWh angariados</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-7xl mx-auto px-8 mb-12">
        <Card className="bg-card/95 backdrop-blur">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Evolução Trimestral B2C vs B2B</h3>
            {stats?.evolucaoTrimestral && stats.evolucaoTrimestral.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={stats.evolucaoTrimestral}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="mes" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="b2c" stroke="hsl(270, 70%, 65%)" strokeWidth={2} name="B2C" />
                  <Line type="monotone" dataKey="b2b" stroke="hsl(160, 70%, 45%)" strokeWidth={2} name="B2B" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-center py-8">Sem desvios globais no momento 🎯</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/95 backdrop-blur">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Impacto MGM</h3>
            {stats?.impactoMGM && stats.impactoMGM.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={stats.impactoMGM} dataKey="total" nameKey="origem" cx="50%" cy="50%" outerRadius={80} label>
                    <Cell fill="hsl(270, 70%, 65%)" />
                    <Cell fill="hsl(160, 70%, 45%)" />
                    <Cell fill="hsl(24, 100%, 50%)" />
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-center py-8">Sem desvios globais no momento 🎯</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/95 backdrop-blur lg:col-span-2">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Pipeline B2B Consolidado</h3>
            {stats?.pipelineB2BConsolidado && stats.pipelineB2BConsolidado.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={stats.pipelineB2BConsolidado}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="fase" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="valor" fill="hsl(224, 76%, 48%)" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-center py-8">Sem desvios globais no momento 🎯</p>
            )}
          </CardContent>
        </Card>
      </div>
          </TabsContent>

          {/* Dashboard Clube Premium Tab */}
          <TabsContent value="premium-dashboard" className="space-y-6">
            <AdvancedPremiumClubCard />
            <DirectionPremiumDashboard />
          </TabsContent>

          {/* Extras Clube Premium Tab */}
          <TabsContent value="extras">
            <PremiumExtrasManagement />
          </TabsContent>
        </Tabs>

        {/* Monthly Reports Section */}
        <div className="mt-8">
          <MonthlyReportsPanel userRole="direcao" />
        </div>
      </div>
    </div>
  );
}
