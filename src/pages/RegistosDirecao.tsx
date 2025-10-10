import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, TrendingUp, Target, Building2, BarChart3, Sparkles, History } from "lucide-react";
import { DirectionAIInsightsPanel } from "@/components/direcao/DirectionAIInsightsPanel";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { HistoricoRegistosList } from "@/components/coordenacao/HistoricoRegistosList";

export default function RegistosDirecao() {
  const { data: statsGlobais } = useQuery({
    queryKey: ["stats-globais-direcao"],
    queryFn: async () => {
      const mesAtual = new Date();
      const mesAnterior = new Date(mesAtual);
      mesAnterior.setMonth(mesAnterior.getMonth() - 1);

      const { data: mesAtualData } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares, num_at, num_modulos_solares")
        .eq("status", "aprovado")
        .gte("data_registo", mesAtual.toISOString().split('T')[0].slice(0, 7) + '-01');

      const { data: mesAnteriorData } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares, num_at")
        .eq("status", "aprovado")
        .gte("data_registo", mesAnterior.toISOString().split('T')[0].slice(0, 7) + '-01')
        .lt("data_registo", mesAtual.toISOString().split('T')[0].slice(0, 7) + '-01');

      const calcTotal = (data: any[]) => 
        data?.reduce((sum, r) => sum + r.contratos_energia + r.contratos_gas + r.contratos_solares, 0) || 0;

      const totalAtual = calcTotal(mesAtualData || []);
      const totalAnterior = calcTotal(mesAnteriorData || []);
      const totalEnergia = mesAtualData?.reduce((sum, r) => sum + r.contratos_energia, 0) || 0;
      const totalGas = mesAtualData?.reduce((sum, r) => sum + r.contratos_gas, 0) || 0;
      const totalSolares = mesAtualData?.reduce((sum, r) => sum + r.contratos_solares, 0) || 0;
      const totalAT = mesAtualData?.reduce((sum, r) => sum + r.num_at, 0) || 0;
      const totalModulos = mesAtualData?.reduce((sum, r) => sum + r.num_modulos_solares, 0) || 0;

      const crescimento = totalAnterior > 0 
        ? ((totalAtual - totalAnterior) / totalAnterior) * 100 
        : 0;

      return {
        totalAtual,
        totalAnterior,
        crescimento,
        totalEnergia,
        totalGas,
        totalSolares,
        totalAT,
        totalModulos
      };
    },
  });

  const { data: previsaoGlobal } = useQuery({
    queryKey: ["previsao-global-direcao"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("prever_producao_mensal");
      if (error) throw error;
      
      const totalPrevisao = data?.reduce((sum: number, p: any) => sum + (p.previsao_fim_mes || 0), 0) || 0;
      const totalRealizado = data?.reduce((sum: number, p: any) => sum + (p.contratos_realizados || 0), 0) || 0;
      
      return { totalPrevisao, totalRealizado, numComerciais: data?.length || 0 };
    },
  });

  const { data: rankingLojas } = useQuery({
    queryKey: ["ranking-lojas-direcao"],
    queryFn: async () => {
      const { data } = await supabase.rpc("calcular_rankings_comerciais");
      if (!data) return [];

      const lojaStats = new Map();
      data.forEach((r: any) => {
        const loja = r.loja_nome || "Sem Loja";
        if (!lojaStats.has(loja)) {
          lojaStats.set(loja, {
            nome: loja,
            total: 0,
            comerciais: 0
          });
        }
        const stats = lojaStats.get(loja);
        stats.total += r.total_contratos;
        stats.comerciais += 1;
      });

      return Array.from(lojaStats.values())
        .sort((a, b) => b.total - a.total)
        .slice(0, 10);
    },
  });

  const metaMensal = 500; // Exemplo de meta
  const percentagemMeta = statsGlobais 
    ? ((statsGlobais.totalAtual / metaMensal) * 100).toFixed(1)
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Visão Estratégica B2C</h1>
            <p className="text-muted-foreground">Análise global de produção comercial</p>
          </div>
        </div>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">
              <BarChart3 className="w-4 h-4 mr-2" />
              Visão Geral
            </TabsTrigger>
            <TabsTrigger value="ia-apoio">
              <Sparkles className="w-4 h-4 mr-2" />
              IA Estratégica
            </TabsTrigger>
            <TabsTrigger value="historico">
              <History className="w-4 h-4 mr-2" />
              Histórico
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" />
                Total Mês Atual
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statsGlobais?.totalAtual || 0}</div>
              <p className="text-xs text-muted-foreground">contratos B2C</p>
              <div className="mt-2">
                <Badge variant={Number(percentagemMeta) >= 100 ? "default" : "secondary"}>
                  {percentagemMeta}% da meta
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Crescimento
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {statsGlobais?.crescimento ? `${statsGlobais.crescimento > 0 ? '+' : ''}${statsGlobais.crescimento.toFixed(1)}%` : '-'}
              </div>
              <p className="text-xs text-muted-foreground">vs mês anterior</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                Previsão Fim Mês
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{previsaoGlobal?.totalPrevisao || 0}</div>
              <p className="text-xs text-muted-foreground">contratos estimados</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary" />
                Comerciais Ativos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{previsaoGlobal?.numComerciais || 0}</div>
              <p className="text-xs text-muted-foreground">em produção</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Breakdown por Produto</CardTitle>
              <CardDescription>Distribuição de contratos no mês</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Energia</span>
                  <div className="flex items-center gap-2">
                    <div className="w-48 h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${((statsGlobais?.totalEnergia || 0) / (statsGlobais?.totalAtual || 1)) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold w-12 text-right">{statsGlobais?.totalEnergia || 0}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Gás</span>
                  <div className="flex items-center gap-2">
                    <div className="w-48 h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-accent rounded-full"
                        style={{ width: `${((statsGlobais?.totalGas || 0) / (statsGlobais?.totalAtual || 1)) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold w-12 text-right">{statsGlobais?.totalGas || 0}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Solares</span>
                  <div className="flex items-center gap-2">
                    <div className="w-48 h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-yellow-500 rounded-full"
                        style={{ width: `${((statsGlobais?.totalSolares || 0) / (statsGlobais?.totalAtual || 1)) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold w-12 text-right">{statsGlobais?.totalSolares || 0}</span>
                  </div>
                </div>
                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">AT (Alterações de Titularidade)</span>
                    <span className="font-bold">{statsGlobais?.totalAT || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-2">
                    <span className="font-medium">Módulos Solares</span>
                    <span className="font-bold">{statsGlobais?.totalModulos || 0}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Top 10 Lojas</CardTitle>
              <CardDescription>Ranking por produção total</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {rankingLojas?.map((loja: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Badge variant={idx < 3 ? "default" : "outline"}>#{idx + 1}</Badge>
                      <div>
                        <div className="font-medium">{loja.nome}</div>
                        <div className="text-xs text-muted-foreground">
                          {loja.comerciais} comerciais
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold">{loja.total}</div>
                      <div className="text-xs text-muted-foreground">contratos</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-primary/20 bg-gradient-to-r from-primary/10 to-accent/10">
          <CardContent className="pt-6">
            {!statsGlobais || (statsGlobais.totalAtual || 0) === 0 ? (
              <p className="text-center text-sm">
                🎯 <strong>Ainda não há produção registada este mês.</strong> Vamos mobilizar a equipa!
              </p>
            ) : (statsGlobais.totalAtual || 0) < 63 * (previsaoGlobal?.numComerciais || 1) ? (
              <p className="text-center text-sm">
                💪 <strong>Pipeline B2C em construção:</strong> Com {statsGlobais.totalAtual} contratos realizados,
                a empresa está em <strong>{percentagemMeta}% da meta</strong>. Continuamos a acelerar! 📈
              </p>
            ) : (
              <p className="text-center text-sm">
                ✨ <strong>Pipeline B2C:</strong> Com {statsGlobais.totalAtual} contratos realizados e previsão de{" "}
                <strong className="text-primary">{previsaoGlobal?.totalPrevisao || 0} até ao fim do mês</strong>,
                a empresa já alcançou <strong>{percentagemMeta}% da meta</strong>. Mantendo o ritmo, o objetivo será ultrapassado! 🚀
              </p>
            )}
          </CardContent>
        </Card>
          </TabsContent>

          <TabsContent value="ia-apoio" className="mt-6">
            <DirectionAIInsightsPanel />
          </TabsContent>

          <TabsContent value="historico" className="mt-6">
            <HistoricoRegistosList />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
