import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Briefcase, Network, Puzzle, BarChart3, FileText, AlertCircle, Crown } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useKAMDashboard } from '@/hooks/useKAMDashboard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { useAuth } from '@/hooks/useAuth';

export default function KAMDashboard() {
  const { stats, isLoading } = useKAMDashboard();
  const { profile } = useAuth();
  const isPremiumMember = profile?.clube_premium || false;

  const hasAlerts = (stats?.leadsAbertos || 0) > 10;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[hsl(222,47%,11%)] p-8">
        <Skeleton className="h-64 w-full rounded-3xl mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto mb-8">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const hasNoData = !stats || (stats.leadsAbertos === 0 && stats.contratosB2BFechados === 0);

  return (
    <div className="min-h-screen bg-[hsl(222,47%,11%)]">
      {/* Hero Banner with Emerald Green Gradient */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[hsl(160,70%,45%)] via-[hsl(150,70%,40%)] to-[hsl(140,70%,35%)] rounded-3xl mx-8 mt-8 mb-8 p-16 shadow-2xl">
        <div className="absolute top-8 left-1/2 -translate-x-1/2 flex gap-8 opacity-40">
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            🌟
          </div>
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            🎯
          </div>
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            💼
          </div>
        </div>
        
        {/* Premium Badge - Top Right */}
        {isPremiumMember && (
          <div className="absolute top-4 right-4 z-20">
            <Badge className="bg-gradient-to-r from-yellow-500 to-amber-600 text-white border-none px-4 py-2 text-sm font-semibold shadow-lg animate-pulse">
              <Crown className="w-4 h-4 mr-1.5" />
              Membro do Clube Premium ⭐
            </Badge>
          </div>
        )}
        
        <div className="relative z-10 text-center text-white">
          <div className="flex items-center justify-center gap-2 mb-4">
            <h1 className="text-5xl font-bold">
              🌟 Força de Elite no Terreno!
            </h1>
            {isPremiumMember && <span className="text-3xl animate-pulse">⭐</span>}
          </div>
          <p className="text-xl opacity-90">
            Cada contacto é uma vitória. Cada negócio é uma conquista estratégica.
          </p>
          {hasNoData && (
            <p className="text-lg mt-4 font-semibold bg-white/20 rounded-full px-6 py-2 inline-block">
              ✨ Ainda não tens leads B2B ativas, regista já a próxima oportunidade!
            </p>
          )}
        </div>
      </div>

      {/* B2B Priority - First Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto mb-8 px-8">
        <Card className="relative bg-gradient-to-br from-[hsl(160,70%,45%)] to-[hsl(160,70%,35%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            {hasAlerts && (
              <Badge variant="destructive" className="absolute top-2 right-2 h-6 w-6 p-0 flex items-center justify-center rounded-full bg-red-500">
                <AlertCircle className="h-3 w-3" />
              </Badge>
            )}
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Briefcase className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.leadsAbertos || 0}</div>
              <h3 className="text-lg font-semibold mb-1">Leads B2B Abertos</h3>
              <p className="text-sm opacity-80">Em pipeline</p>
            </div>
          </CardContent>
        </Card>

        <Card className="relative bg-gradient-to-br from-[hsl(150,70%,40%)] to-[hsl(150,70%,30%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <FileText className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.contratosB2BFechados || 0}</div>
              <h3 className="text-lg font-semibold mb-1">Contratos B2B</h3>
              <p className="text-sm opacity-80">Fechados este mês</p>
            </div>
          </CardContent>
        </Card>

        <Card className="relative bg-gradient-to-br from-[hsl(140,70%,35%)] to-[hsl(140,70%,25%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <BarChart3 className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.consumoTotalkWh || 0}</div>
              <h3 className="text-lg font-semibold mb-1">Consumo Total kWh</h3>
              <p className="text-sm opacity-80">Pipeline B2B</p>
            </div>
          </CardContent>
        </Card>

        <Card className="relative bg-gradient-to-br from-[hsl(130,70%,40%)] to-[hsl(130,70%,30%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                💰
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">€{stats?.ganhosEstimados || 0}</div>
              <h3 className="text-lg font-semibold mb-1">Ganhos Estimados</h3>
              <p className="text-sm opacity-80">Comissões previstas</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* B2C Complementary - Second Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-7xl mx-auto mb-12 px-8">
        <Card className="relative bg-gradient-to-br from-[hsl(270,70%,65%)] to-[hsl(270,70%,55%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                📄
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.contratosB2CDoMes || 0}</div>
              <h3 className="text-lg font-semibold mb-1">Contratos B2C</h3>
              <p className="text-sm opacity-80">Este mês</p>
            </div>
          </CardContent>
        </Card>

        <Card className="relative bg-gradient-to-br from-[hsl(240,80%,60%)] to-[hsl(240,80%,50%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Network className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.redeMGMConvertida || 0}</div>
              <h3 className="text-lg font-semibold mb-1">Rede MGM</h3>
              <p className="text-sm opacity-80">Convertidos este mês</p>
            </div>
          </CardContent>
        </Card>

        <Card className="relative bg-gradient-to-br from-[hsl(210,100%,55%)] to-[hsl(210,100%,45%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Puzzle className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.puzzleProgresso || 0}/20</div>
              <h3 className="text-lg font-semibold mb-1">Puzzle Mágico</h3>
              <p className="text-sm opacity-80">Peças desbloqueadas</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-7xl mx-auto px-8 mb-12">
        <Card className="bg-card/95 backdrop-blur">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Pipeline B2B por Fase</h3>
            {stats?.pipelineByPhase && stats.pipelineByPhase.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={stats.pipelineByPhase}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="fase" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="total" fill="hsl(160, 70%, 45%)" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-text-secondary text-center py-8 font-medium">Sem dados disponíveis</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/95 backdrop-blur">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Evolução Semanal B2C</h3>
            {stats?.weeklyB2CEvolution && stats.weeklyB2CEvolution.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={stats.weeklyB2CEvolution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="semana" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="total" stroke="hsl(270, 70%, 65%)" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-text-secondary text-center py-8 font-medium">Sem dados disponíveis</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
