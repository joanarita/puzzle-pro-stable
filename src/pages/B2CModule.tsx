import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useB2CModule } from '@/hooks/useB2CModule';
import { RegistoDiario } from '@/components/b2c/RegistoDiario';
import { RedeMGM } from '@/components/b2c/RedeMGM';
import { TarefasComerciais } from '@/components/b2c/TarefasComerciais';
import { 
  Target, 
  Users, 
  CheckCircle2, 
  AlertCircle, 
  TrendingUp, 
  Network, 
  Zap,
  Timer
} from 'lucide-react';

export default function B2CModule() {
  const [activeTab, setActiveTab] = useState('overview');
  const { 
    contratosDiarios, 
    redeMGM, 
    tarefas, 
    loading 
  } = useB2CModule();

  // Calculate metrics
  const contratosHoje = contratosDiarios.filter(c => 
    new Date(c.data_registo).toDateString() === new Date().toDateString()
  ).length;

  const redeAtiva = redeMGM.filter(c => c.estado === 'ativo').length;
  const tarefasPendentes = tarefas.filter(t => t.estado === 'pendente').length;
  const tarefasVencidas = tarefas.filter(t => 
    t.estado === 'pendente' && new Date(t.prazo) < new Date()
  ).length;

  const totalContratos = contratosDiarios.reduce((total, contrato) => 
    total + contrato.energia + contrato.gas + contrato.at + contrato.solares, 0
  );

  return (
    <div className="min-h-screen p-8" style={{ backgroundColor: 'hsl(var(--neon-bg))' }}>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <div className="p-3 rounded-xl" style={{ 
            background: 'var(--neon-gradient-primary)',
            boxShadow: '0 0 20px hsl(var(--neon-primary) / 0.3)'
          }}>
            <Target className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Supermódulo B2C + Rede MGM
            </h1>
            <p className="text-lg" style={{ color: 'hsl(var(--neon-text-muted))' }}>
              O coração da tua produção diária
            </p>
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="border border-cyan-500/30 bg-black/40 backdrop-blur-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-cyan-500/20">
                <Target className="w-5 h-5 text-cyan-400" />
              </div>
              <span className="text-2xl font-bold text-white">{contratosHoje}</span>
            </div>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-sm font-medium text-white mb-1">
              Contratos Hoje
            </CardTitle>
            <CardDescription className="text-cyan-400/70">
              Registo do dia atual
            </CardDescription>
          </CardContent>
        </Card>

        <Card className="border border-purple-500/30 bg-black/40 backdrop-blur-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <Network className="w-5 h-5 text-purple-400" />
              </div>
              <span className="text-2xl font-bold text-white">{redeAtiva}</span>
            </div>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-sm font-medium text-white mb-1">
              Rede MGM Ativa
            </CardTitle>
            <CardDescription className="text-purple-400/70">
              Contactos ativos na tua rede
            </CardDescription>
          </CardContent>
        </Card>

        <Card className="border border-yellow-500/30 bg-black/40 backdrop-blur-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-yellow-500/20">
                <Timer className="w-5 h-5 text-yellow-400" />
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-white">{tarefasPendentes}</span>
                {tarefasVencidas > 0 && (
                  <Badge variant="destructive" className="ml-2 text-xs">
                    {tarefasVencidas} vencidas
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-sm font-medium text-white mb-1">
              Tarefas Pendentes
            </CardTitle>
            <CardDescription className="text-yellow-400/70">
              Ações por completar
            </CardDescription>
          </CardContent>
        </Card>

        <Card className="border border-green-500/30 bg-black/40 backdrop-blur-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-green-500/20">
                <TrendingUp className="w-5 h-5 text-green-400" />
              </div>
              <span className="text-2xl font-bold text-white">{totalContratos}</span>
            </div>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-sm font-medium text-white mb-1">
              Total Contratos
            </CardTitle>
            <CardDescription className="text-green-400/70">
              Produção acumulada
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full bg-black/40 border border-gray-700/50">
          <TabsTrigger 
            value="overview" 
            className="text-white data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400"
          >
            <Target className="w-4 h-4 mr-2" />
            Visão Geral
          </TabsTrigger>
          <TabsTrigger 
            value="registo" 
            className="text-white data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400"
          >
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Registo Diário
          </TabsTrigger>
          <TabsTrigger 
            value="rede-mgm" 
            className="text-white data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400"
          >
            <Network className="w-4 h-4 mr-2" />
            Rede MGM
          </TabsTrigger>
          <TabsTrigger 
            value="tarefas" 
            className="text-white data-[state=active]:bg-yellow-500/20 data-[state=active]:text-yellow-400"
          >
            <Zap className="w-4 h-4 mr-2" />
            Tarefas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border border-cyan-500/30 bg-black/40 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Target className="w-5 h-5 text-cyan-400" />
                  Últimos Registos
                </CardTitle>
              </CardHeader>
              <CardContent>
                {contratosDiarios.slice(0, 5).map((contrato) => (
                  <div 
                    key={contrato.id} 
                    className="flex items-center justify-between py-3 border-b border-gray-700/30 last:border-b-0"
                  >
                    <div>
                      <p className="text-white font-medium">
                        {new Date(contrato.data_registo).toLocaleDateString('pt-PT')}
                      </p>
                      <p className="text-sm text-text-secondary">
                        {contrato.energia + contrato.gas + contrato.at + contrato.solares} contratos
                      </p>
                    </div>
                    <Badge 
                      variant={contrato.estado === 'aprovado' ? 'default' : contrato.estado === 'pendente' ? 'secondary' : 'destructive'}
                      className="capitalize"
                    >
                      {contrato.estado}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border border-purple-500/30 bg-black/40 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Users className="w-5 h-5 text-purple-400" />
                  Rede MGM Recente
                </CardTitle>
              </CardHeader>
              <CardContent>
                {redeMGM.slice(0, 5).map((contacto) => (
                  <div 
                    key={contacto.id} 
                    className="flex items-center justify-between py-3 border-b border-gray-700/30 last:border-b-0"
                  >
                    <div>
                      <p className="text-white font-medium">{contacto.nome}</p>
                      <p className="text-sm text-text-secondary">{contacto.telefone}</p>
                    </div>
                    <Badge 
                      variant={contacto.estado === 'convertido' ? 'default' : 'secondary'}
                      className="capitalize"
                    >
                      {contacto.estado}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {tarefasVencidas > 0 && (
            <Card className="border border-red-500/30 bg-red-500/10 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-400">
                  <AlertCircle className="w-5 h-5" />
                  Atenção: Tarefas Vencidas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-red-300 mb-4">
                  Tens {tarefasVencidas} tarefas vencidas que precisam da tua atenção imediata.
                </p>
                <Button 
                  onClick={() => setActiveTab('tarefas')}
                  className="bg-red-500 hover:bg-red-600 text-white"
                >
                  Ver Tarefas Vencidas
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="registo">
          <RegistoDiario />
        </TabsContent>

        <TabsContent value="rede-mgm">
          <RedeMGM />
        </TabsContent>

        <TabsContent value="tarefas">
          <TarefasComerciais />
        </TabsContent>
      </Tabs>
    </div>
  );
}