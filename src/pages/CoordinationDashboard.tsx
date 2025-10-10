import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, Users, Network, Puzzle, AlertCircle, Crown, LayoutDashboard, TrendingUp, TrendingDown } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCoordinationDashboard } from '@/hooks/useCoordinationDashboard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { PremiumClubManagement } from '@/components/coordenacao/PremiumClubManagement';
import { PremiumClubDashboard } from '@/components/coordenacao/PremiumClubDashboard';
import { AdvancedPremiumClubCard } from '@/components/coordenacao/AdvancedPremiumClubCard';
import { motion } from "framer-motion";
import { MonthlyReportsPanel } from '@/components/reports/MonthlyReportsPanel';

export default function CoordinationDashboard() {
  const { stats, isLoading } = useCoordinationDashboard();

  const hasAlerts = (stats?.alertasCriticos?.length || 0) > 0;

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
      {/* Hero Banner with Orange → Golden Gradient */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[hsl(24,100%,50%)] via-[hsl(38,92%,50%)] to-[hsl(43,96%,56%)] rounded-3xl mx-8 mt-8 mb-8 p-16 shadow-2xl">
        {/* Decorative icons */}
        <div className="absolute top-8 left-1/2 -translate-x-1/2 flex gap-8 opacity-40">
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            🏆
          </div>
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            👥
          </div>
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            📊
          </div>
        </div>
        
        <div className="relative z-10 text-center text-white">
          <h1 className="text-5xl font-bold mb-4">
            🏆 Coordenação em Ação!
          </h1>
          <p className="text-xl opacity-90">
            Cada equipa alinhada é uma vitória para o todo.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-8 mb-8">
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="premium" className="flex items-center gap-2">
              <Crown className="w-4 h-4" />
              Clube Premium
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            {/* Alertas críticos */}
      {hasAlerts && (
        <div className="max-w-7xl mx-auto px-8 mb-6">
          {stats?.alertasCriticos.map((alerta, idx) => (
            <Alert key={idx} variant="destructive" className="mb-2">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{alerta.mensagem}</AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {/* KPIs - 4 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto mb-12 px-8">
        {/* Lojas Ativas */}
        <Card className="relative bg-gradient-to-br from-[hsl(24,100%,50%)] to-[hsl(24,100%,40%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Building2 className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.lojasAtivas || 0}</div>
              <h3 className="text-lg font-semibold mb-1">Lojas Ativas</h3>
              <p className="text-sm opacity-80">Operacionais</p>
            </div>
          </CardContent>
        </Card>

        {/* Equipa Comercial */}
        <Card className="relative bg-gradient-to-br from-[hsl(38,92%,50%)] to-[hsl(38,92%,40%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            {hasAlerts && (
              <Badge variant="destructive" className="absolute top-2 right-2 h-6 w-6 p-0 flex items-center justify-center rounded-full bg-red-500">
                <AlertCircle className="h-3 w-3" />
              </Badge>
            )}
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Users className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.equipaComercialAtiva || 0}</div>
              <h3 className="text-lg font-semibold mb-1">Equipa Comercial</h3>
              <p className="text-sm opacity-80">Membros ativos</p>
            </div>
          </CardContent>
        </Card>

        {/* MGM Global */}
        <Card className="relative bg-gradient-to-br from-[hsl(43,96%,56%)] to-[hsl(43,96%,46%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Network className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.mgmGlobal || 0}</div>
              <h3 className="text-lg font-semibold mb-1">MGM Global</h3>
              <p className="text-sm opacity-80">Total de contactos</p>
            </div>
          </CardContent>
        </Card>

        {/* Puzzle Global */}
        <Card className="relative bg-gradient-to-br from-[hsl(48,96%,53%)] to-[hsl(48,96%,43%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Puzzle className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.puzzleGlobalMedia || 0}%</div>
              <h3 className="text-lg font-semibold mb-1">Puzzle Global</h3>
              <p className="text-sm opacity-80">Média da equipa</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-7xl mx-auto px-8 mb-12">
        <Card className="bg-card/95 backdrop-blur">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              Top 5 Comerciais do Mês
            </h3>
            {stats?.topComerciais && stats.topComerciais.length > 0 ? (
              <div className="space-y-3">
                {stats.topComerciais.map((comercial: any, index: number) => {
                  const isTopPerformer = index === 0;
                  const isLowPerformer = comercial.contratos < 30; // Threshold example
                  
                  return (
                    <motion.div
                      key={comercial.nome}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`flex items-center justify-between p-3 rounded-lg border ${
                        isTopPerformer 
                          ? 'bg-gradient-to-r from-amber-500/10 to-yellow-500/10 border-amber-500/50 shadow-lg' 
                          : isLowPerformer
                          ? 'bg-red-500/5 border-red-500/30'
                          : 'bg-muted/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold ${
                          isTopPerformer 
                            ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-white animate-pulse' 
                            : isLowPerformer
                            ? 'bg-red-500/20 text-red-500'
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          {index + 1}
                        </div>
                        <span className="font-medium">{comercial.nome}</span>
                        {isTopPerformer && <Crown className="h-4 w-4 text-amber-500 animate-bounce" />}
                        {isLowPerformer && <AlertCircle className="h-4 w-4 text-red-500" />}
                      </div>
                      <Badge variant={isTopPerformer ? "default" : "secondary"} className={
                        isTopPerformer ? 'bg-gradient-to-r from-amber-500 to-yellow-500' : ''
                      }>
                        {comercial.contratos} contratos
                      </Badge>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">Sem dados disponíveis</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/95 backdrop-blur">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Distribuição por Loja</h3>
            {stats?.contratosPorLoja && stats.contratosPorLoja.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={stats.contratosPorLoja}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="loja" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="total" fill="hsl(38, 92%, 50%)" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-center py-8">Sem dados disponíveis</p>
            )}
          </CardContent>
        </Card>
      </div>
          </TabsContent>

          {/* Premium Club Tab */}
          <TabsContent value="premium" className="space-y-4">
            <Tabs defaultValue="dashboard" className="space-y-4">
              <TabsList>
                <TabsTrigger value="dashboard">📊 Dashboard Premium</TabsTrigger>
                <TabsTrigger value="management">⚙️ Gestão de Acessos</TabsTrigger>
              </TabsList>

              <TabsContent value="dashboard" className="space-y-6">
                <AdvancedPremiumClubCard />
                <PremiumClubDashboard />
              </TabsContent>

              <TabsContent value="management">
                <PremiumClubManagement />
              </TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>

        {/* Monthly Reports Section */}
        <div className="mt-8">
          <MonthlyReportsPanel userRole="coordenacao" />
        </div>
      </div>
    </div>
  );
}
