import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useComercialDashboard } from '@/hooks/useComercialDashboard';
import { FileText, Network, Puzzle, TrendingUp, AlertCircle, Crown } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))'];

export default function ComercialDashboard() {
  const { stats, isLoading } = useComercialDashboard();
  const { profile } = useAuth();
  const isPremiumMember = profile?.clube_premium || false;

  if (isLoading) {
    return (
      <div className="min-h-screen p-8 space-y-8">
        <div className="text-center space-y-3">
          <Skeleton className="h-12 w-3/4 mx-auto" />
          <Skeleton className="h-6 w-1/2 mx-auto" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const totalPuzzlePieces = 20;
  const puzzlePercent = Math.round((stats?.puzzleProgresso || 0) / totalPuzzlePieces * 100);
  const hasRedeMGMAlert = (stats?.redeMGMAtraso || 0) > 10;
  const hasNoData = !stats || stats.contratosDoMes === 0;

  return (
    <div className="min-h-screen bg-[hsl(222,47%,11%)]">
      {/* Hero Banner with Gradient */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[hsl(252,71%,50%)] via-[hsl(261,64%,55%)] to-[hsl(217,91%,60%)] rounded-3xl mx-8 mt-8 mb-8 p-16 shadow-2xl">
        {/* Decorative icons */}
        <div className="absolute top-8 left-1/2 -translate-x-1/2 flex gap-8 opacity-40">
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            🚀
          </div>
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            ⚡
          </div>
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            💪
          </div>
        </div>
        
        {/* Premium Badge - Top Right */}
        {isPremiumMember && (
          <div className="absolute top-4 right-4 z-20">
            <Badge className="bg-gradient-to-r from-yellow-500 to-amber-600 text-white border-none px-4 py-2 text-sm font-semibold shadow-lg animate-pulse">
              <Crown className="w-4 w-4 mr-1.5" />
              Membro do Clube Premium ⭐
            </Badge>
          </div>
        )}
        
        <div className="relative z-10 text-center text-white">
          <div className="flex items-center justify-center gap-2 mb-4">
            <h1 className="text-5xl font-bold">
              🚀 Bem-vindo, Campeão Comercial!
            </h1>
            {isPremiumMember && <span className="text-3xl animate-pulse">⭐</span>}
          </div>
          <p className="text-xl opacity-90">
            Cada contacto é uma vitória. Cada vitória é energia em movimento.
          </p>
          {hasNoData && (
            <p className="text-lg mt-4 font-semibold bg-white/20 rounded-full px-6 py-2 inline-block">
              ✨ Ainda não tens contratos este mês, começa já a registar!
            </p>
          )}
        </div>
      </div>

      {/* KPIs - 4 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto mb-12 px-8">
        {/* Contratos do mês */}
        <Card className="relative bg-gradient-to-br from-[hsl(195,92%,62%)] to-[hsl(195,92%,52%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <FileText className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.contratosDoMes || 0}</div>
              <h3 className="text-lg font-semibold mb-1">Contratos Este Mês</h3>
              <p className="text-sm opacity-80">0 aprovados</p>
            </div>
          </CardContent>
        </Card>

        {/* Rede MGM */}
        <Card className="relative bg-gradient-to-br from-[hsl(261,47%,48%)] to-[hsl(261,47%,38%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            {hasRedeMGMAlert && (
              <Badge variant="destructive" className="absolute top-2 right-2 h-6 w-6 p-0 flex items-center justify-center rounded-full bg-red-500">
                <AlertCircle className="h-3 w-3" />
              </Badge>
            )}
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Network className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">{stats?.redeMGMConvertida || 0}</div>
              <h3 className="text-lg font-semibold mb-1">Rede MGM</h3>
              <p className="text-sm opacity-80">
                Convertidos este mês
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Puzzle Mágico */}
        <Card className="relative bg-gradient-to-br from-[hsl(43,96%,56%)] to-[hsl(43,96%,46%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Puzzle className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">
                {stats?.puzzleProgresso || 0}/{totalPuzzlePieces}
              </div>
              <h3 className="text-lg font-semibold mb-1">Puzzle Mágico</h3>
              <p className="text-sm opacity-80">Progresso do mês</p>
            </div>
          </CardContent>
        </Card>

        {/* Ganhos Estimados */}
        <Card className="relative bg-gradient-to-br from-[hsl(174,72%,56%)] to-[hsl(174,72%,46%)] border-none text-white overflow-hidden">
          <CardContent className="p-6">
            <div className="absolute top-4 left-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <TrendingUp className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-right mt-16">
              <div className="text-5xl font-bold mb-2">€0</div>
              <h3 className="text-lg font-semibold mb-1">Ganhos Estimados</h3>
              <p className="text-sm opacity-80">Este mês</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alertas */}
      {hasRedeMGMAlert && (
        <Alert variant="destructive" className="max-w-7xl mx-auto mb-8">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Atenção!</strong> Tens {stats?.redeMGMAtraso} contactos na Rede MGM sem atividade há mais de 7 dias.
            É hora de reagendar contactos!
          </AlertDescription>
        </Alert>
      )}

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-7xl mx-auto">
        {/* Evolução Semanal */}
        <Card>
          <CardHeader>
            <CardTitle>Evolução Semanal de Contratos</CardTitle>
            <p className="text-sm text-text-secondary font-medium">Últimos 3 meses</p>
          </CardHeader>
          <CardContent>
            {stats?.weeklyEvolution && stats.weeklyEvolution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={stats.weeklyEvolution}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis 
                    dataKey="semana" 
                    tick={{ fontSize: 12 }}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="total" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    name="Contratos"
                    dot={{ fill: 'hsl(var(--primary))' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-text-secondary">
                Sem dados disponíveis
              </div>
            )}
          </CardContent>
        </Card>

        {/* Distribuição por Origem */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição por Origem</CardTitle>
            <p className="text-sm text-text-secondary font-medium">Contratos deste mês</p>
          </CardHeader>
          <CardContent>
            {stats?.origemDistribution && stats.origemDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={stats.origemDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ origem, total, percent }) => 
                      `${origem}: ${total} (${(percent * 100).toFixed(0)}%)`
                    }
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="total"
                  >
                    {stats.origemDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-text-secondary">
                Sem dados disponíveis
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
