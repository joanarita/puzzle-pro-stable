import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { BarChart3, Users, TrendingUp, AlertCircle, Store } from 'lucide-react';

export default function B2CMGMCoordination() {
  // Fetch global MGM stats
  const { data: globalStats } = useQuery({
    queryKey: ['b2c-mgm-global-stats'],
    queryFn: async () => {
      const { data: contacts } = await supabase
        .from('rede_mgm')
        .select('estado, origem, comercial_id');

      const { data: tasks } = await supabase
        .from('b2c_tasks')
        .select('status, comercial_id');

      return {
        totalContacts: contacts?.length || 0,
        newContacts: contacts?.filter(c => c.estado === 'nao_contactado').length || 0,
        activeContacts: contacts?.filter(c => c.estado === 'em_contacto').length || 0,
        convertedContacts: contacts?.filter(c => c.estado === 'convertido').length || 0,
        totalTasks: tasks?.length || 0,
        pendingTasks: tasks?.filter(t => t.status === 'pendente').length || 0,
        completedTasks: tasks?.filter(t => t.status === 'concluida').length || 0,
      };
    },
  });

  // Fetch comercial rankings
  const { data: rankings } = useQuery({
    queryKey: ['b2c-comercial-rankings'],
    queryFn: async () => {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, nome')
        .eq('role', 'comercial')
        .eq('estado', 'ativo');

      if (!profiles) return [];

      const rankings = await Promise.all(
        profiles.map(async (profile) => {
          const { data: contacts } = await supabase
            .from('rede_mgm')
            .select('estado')
            .eq('comercial_id', profile.user_id);

          const { data: tasks } = await supabase
            .from('b2c_tasks')
            .select('status')
            .eq('comercial_id', profile.user_id);

          const totalContacts = contacts?.length || 0;
          const converted = contacts?.filter(c => c.estado === 'convertido').length || 0;
          const conversionRate = totalContacts > 0 ? (converted / totalContacts) * 100 : 0;

          return {
            nome: profile.nome,
            totalContacts,
            converted,
            conversionRate: Math.round(conversionRate),
            taskCompletionRate: tasks?.length > 0
              ? Math.round((tasks.filter(t => t.status === 'concluida').length / tasks.length) * 100)
              : 0,
          };
        })
      );

      return rankings.sort((a, b) => b.conversionRate - a.conversionRate);
    },
  });

  // Fetch inactive networks (>7 days without update)
  const { data: inactiveNetworks } = useQuery({
    queryKey: ['b2c-inactive-networks'],
    queryFn: async () => {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const { data } = await supabase
        .from('rede_mgm')
        .select('*, profiles!inner(nome)')
        .eq('estado', 'em_contacto')
        .lt('updated_at', sevenDaysAgo.toISOString())
        .order('updated_at', { ascending: true });

      return data || [];
    },
  });

  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-background via-secondary/5 to-background">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              B2C + MGM — Coordenação
            </h1>
            <p className="text-muted-foreground mt-2">
              Visão consolidada por loja e comercial
            </p>
          </div>
        </div>

        {/* Global Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 border-blue-500/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-500" />
                Total Contactos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{globalStats?.totalContacts || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {globalStats?.newContacts || 0} novos
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/10 border-yellow-500/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-yellow-500" />
                Em Contacto
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{globalStats?.activeContacts || 0}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500/10 to-green-600/10 border-green-500/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-green-500" />
                Convertidos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{globalStats?.convertedContacts || 0}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/10 border-purple-500/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-purple-500" />
                Tarefas Pendentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">{globalStats?.pendingTasks || 0}</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="rankings" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="rankings">🏆 Rankings</TabsTrigger>
            <TabsTrigger value="alerts">🚨 Alertas</TabsTrigger>
            <TabsTrigger value="validation">✅ Validação</TabsTrigger>
          </TabsList>

          <TabsContent value="rankings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Ranking de Comerciais por Eficácia MGM</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {rankings && rankings.map((rank, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-card rounded-lg border">
                      <div className="flex items-center gap-4">
                        <div className="text-2xl font-bold text-muted-foreground">
                          #{index + 1}
                        </div>
                        <div>
                          <div className="font-medium">{rank.nome}</div>
                          <div className="text-sm text-muted-foreground">
                            {rank.totalContacts} contactos • {rank.converted} convertidos
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge variant="outline" className="text-sm">
                          {rank.conversionRate}% conversão
                        </Badge>
                        <Badge variant="secondary" className="text-sm">
                          {rank.taskCompletionRate}% tarefas
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="alerts" className="space-y-4">
            <Card className="border-red-500/50">
              <CardHeader>
                <CardTitle className="text-red-600 flex items-center gap-2">
                  <AlertCircle className="h-5 w-5" />
                  Redes Inativas ({inactiveNetworks?.length || 0})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {inactiveNetworks && inactiveNetworks.length > 0 ? (
                    inactiveNetworks.map((network) => (
                      <div key={network.id} className="p-4 bg-red-500/5 rounded-lg border border-red-500/20">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{network.nome}</div>
                            <div className="text-sm text-muted-foreground">
                              Comercial: {network.profiles?.nome} • Sem atividade há +7 dias
                            </div>
                          </div>
                          <Badge variant="destructive">Inativa</Badge>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-muted-foreground py-8">
                      ✅ Todas as redes estão ativas!
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="validation" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Validação de Contactos</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-center text-muted-foreground py-8">
                  Sistema de validação em desenvolvimento...
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
