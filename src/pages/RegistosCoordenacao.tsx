import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, CheckCircle2, XCircle, BarChart3, Users, AlertTriangle, Sparkles, History } from "lucide-react";
import { GestaoRegistos } from "@/components/coordenacao/GestaoRegistos";
import { CoordinationAIInsightsPanel } from "@/components/coordenacao/CoordinationAIInsightsPanel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { HistoricoRegistosList } from "@/components/coordenacao/HistoricoRegistosList";

export default function RegistosCoordenacao() {
  const { data: stats } = useQuery({
    queryKey: ["registos-stats-coordenacao"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("registos_diarios")
        .select("status, user_id, data_registo")
        .gte("data_registo", new Date(new Date().setDate(1)).toISOString().split('T')[0]);
      
      if (error) throw error;
      
      const pendentes = data.filter(r => r.status === "pendente").length;
      const aprovados = data.filter(r => r.status === "aprovado").length;
      const rejeitados = data.filter(r => r.status === "rejeitado").length;
      
      return { pendentes, aprovados, rejeitados, total: data.length };
    },
  });

  const { data: rankings } = useQuery({
    queryKey: ["rankings-global"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("calcular_rankings_comerciais");
      if (error) throw error;
      return data?.slice(0, 10) || [];
    },
  });

  const { data: previsoes } = useQuery({
    queryKey: ["previsoes-global"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("prever_producao_mensal");
      if (error) throw error;
      return data || [];
    },
  });

  // Alertas de comerciais sem registo
  const { data: alertas } = useQuery({
    queryKey: ["alertas-sem-registo"],
    queryFn: async () => {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, nome")
        .eq("role", "comercial")
        .eq("estado", "ativo");
      
      if (!profiles) return [];
      
      const hoje = new Date().toISOString().split('T')[0];
      const alerts: any[] = [];
      
      for (const profile of profiles) {
        const { data: registos } = await supabase
          .from("registos_diarios")
          .select("data_registo")
          .eq("user_id", profile.user_id)
          .order("data_registo", { ascending: false })
          .limit(1);
        
        if (!registos || registos.length === 0) {
          alerts.push({ ...profile, dias_sem_registo: 999 });
        } else {
          const lastDate = new Date(registos[0].data_registo);
          const diffDays = Math.floor((Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays >= 3) {
            alerts.push({ ...profile, dias_sem_registo: diffDays });
          }
        }
      }
      
      return alerts.sort((a, b) => b.dias_sem_registo - a.dias_sem_registo);
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Gestão de Registos Comerciais</h1>
            <p className="text-muted-foreground">Validação e análise de produção da equipa</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-500" />
                Pendentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.pendentes || 0}</div>
              <p className="text-xs text-muted-foreground">aguardam aprovação</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                Aprovados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.aprovados || 0}</div>
              <p className="text-xs text-muted-foreground">este mês</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-500" />
                Rejeitados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.rejeitados || 0}</div>
              <p className="text-xs text-muted-foreground">com problemas</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                Total Registos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.total || 0}</div>
              <p className="text-xs text-muted-foreground">no mês</p>
            </CardContent>
          </Card>
        </div>

        {/* Alertas de Falta de Registo */}
        {alertas && alertas.length > 0 && (
          <Card className="border-yellow-500/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-yellow-500" />
                Alertas - Comerciais sem Registo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {alertas.slice(0, 5).map((alert: any) => (
                  <div key={alert.user_id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="font-medium">{alert.nome}</span>
                    <Badge variant="destructive">
                      {alert.dias_sem_registo} dias sem registo
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="validacao" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="validacao">
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Validação
            </TabsTrigger>
            <TabsTrigger value="rankings">
              <BarChart3 className="w-4 h-4 mr-2" />
              Rankings
            </TabsTrigger>
            <TabsTrigger value="previsoes">
              <BarChart3 className="w-4 h-4 mr-2" />
              Previsões
            </TabsTrigger>
            <TabsTrigger value="ia-apoio">
              <Sparkles className="w-4 h-4 mr-2" />
              IA de Apoio
            </TabsTrigger>
            <TabsTrigger value="historico">
              <History className="w-4 h-4 mr-2" />
              Histórico
            </TabsTrigger>
          </TabsList>

          <TabsContent value="validacao" className="mt-6">
            <GestaoRegistos />
          </TabsContent>

          <TabsContent value="rankings" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Top 10 Comerciais/KAMs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {rankings?.map((rank: any, idx: number) => (
                    <div key={rank.user_id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Badge variant={idx < 3 ? "default" : "outline"}>
                          #{idx + 1}
                        </Badge>
                        <div>
                          <div className="font-medium">{rank.nome}</div>
                          <div className="text-xs text-muted-foreground">{rank.loja_nome}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold">{rank.total_contratos}</div>
                        <div className="text-xs text-muted-foreground">contratos</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="previsoes" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Previsões de Fim de Mês</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {previsoes?.slice(0, 10).map((prev: any) => (
                    <div key={prev.user_id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{prev.nome}</div>
                        <div className="text-xs text-muted-foreground">
                          {prev.contratos_realizados} realizados • Média: {prev.media_diaria}/dia
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-primary">{prev.previsao_fim_mes}</div>
                        <div className="text-xs text-muted-foreground">previsão</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ia-apoio" className="mt-6">
            <CoordinationAIInsightsPanel />
          </TabsContent>

          <TabsContent value="historico" className="mt-6">
            <HistoricoRegistosList />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
