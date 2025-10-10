import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, BarChart3, TrendingUp, Calendar, Sparkles, History } from "lucide-react";
import { RegistoDiarioForm } from "@/components/b2c-mgm/RegistoDiarioForm";
import { VisaoGeralB2C } from "@/components/b2c-mgm/VisaoGeralB2C";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PuzzleAssistantFloatingButton } from "@/components/PuzzleAssistantFloatingButton";
import { ComercialAIInsightsPanel } from "@/components/b2c/ComercialAIInsightsPanel";
import { usePerformanceMonitor } from "@/hooks/usePerformanceMonitor";
import { HistoricoRegistosList } from "@/components/coordenacao/HistoricoRegistosList";
import { useAuth } from "@/hooks/useAuth";

export default function RegistosComercial() {
  usePerformanceMonitor('Registos Comerciais');
  const { profile } = useAuth();
  const { data: rankings } = useQuery({
    queryKey: ["rankings-comerciais"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      
      const { data, error } = await supabase.rpc("calcular_rankings_comerciais");
      if (error) throw error;
      
      return data?.find((r: any) => r.user_id === user.id);
    },
  });

  const { data: previsao } = useQuery({
    queryKey: ["previsao-mensal"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      
      const { data, error } = await supabase.rpc("prever_producao_mensal", {
        p_user_id: user.id
      });
      if (error) throw error;
      
      return data?.[0];
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Registos Comerciais</h1>
            <p className="text-muted-foreground">Gestão da tua produção diária</p>
          </div>
        </div>

        {/* Cards de Previsão e Rankings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Previsão Mensal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {previsao?.previsao_fim_mes || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                contratos previstos até ao fim do mês
              </p>
              {previsao && (
                <p className="text-xs text-primary mt-2">
                  Média: {previsao.media_diaria} contratos/dia
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                Ranking Loja
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                #{rankings?.ranking_loja || "-"}
              </div>
              <p className="text-xs text-muted-foreground">
                na tua loja
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                Ranking Global
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                #{rankings?.ranking_global || "-"}
              </div>
              <p className="text-xs text-muted-foreground">
                em toda a empresa
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="registo" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="registo" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Registo Diário
            </TabsTrigger>
            <TabsTrigger value="producao" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Visão de Produção
            </TabsTrigger>
            <TabsTrigger value="ia" className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              IA de Apoio
            </TabsTrigger>
            <TabsTrigger value="historico" className="flex items-center gap-2">
              <History className="w-4 h-4" />
              Histórico
            </TabsTrigger>
          </TabsList>

          <TabsContent value="registo" className="mt-6">
            <RegistoDiarioForm />
          </TabsContent>

          <TabsContent value="producao" className="mt-6">
            <VisaoGeralB2C />
          </TabsContent>

          <TabsContent value="ia" className="mt-6">
            <ComercialAIInsightsPanel />
          </TabsContent>

          <TabsContent value="historico" className="mt-6">
            <HistoricoRegistosList />
          </TabsContent>
        </Tabs>

        {/* Mensagem Motivacional */}
        <Card className="border-primary/20 bg-gradient-to-r from-primary/10 to-accent/10">
          <CardContent className="pt-6">
            {!previsao || (previsao.contratos_realizados || 0) === 0 ? (
              <p className="text-center text-sm">
                🎯 <strong>Ainda não tens produção registada este mês.</strong> Vamos a isso!
              </p>
            ) : (previsao.contratos_realizados || 0) < 63 ? (
              <p className="text-center text-sm">
                💪 <strong>Continua!</strong> Ainda não atingiste o patamar positivo (63 contratos).
                Tens <strong className="text-primary">{previsao.contratos_realizados}</strong> contratos realizados.
              </p>
            ) : (
              <p className="text-center text-sm">
                ✨ <strong>Excelente trabalho!</strong> Mantendo este ritmo, vais fechar{" "}
                <strong className="text-primary">{previsao.previsao_fim_mes} contratos</strong> este mês! 🚀
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      
      <PuzzleAssistantFloatingButton />
    </div>
  );
}
