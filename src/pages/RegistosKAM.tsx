import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, BarChart3, TrendingUp, Building2, Network, Sparkles, History } from "lucide-react";
import { RegistoDiarioForm } from "@/components/b2c-mgm/RegistoDiarioForm";
import { VisaoGeralB2C } from "@/components/b2c-mgm/VisaoGeralB2C";
import { KAMAIInsightsPanel } from "@/components/b2c/KAMAIInsightsPanel";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PuzzleAssistantFloatingButton } from "@/components/PuzzleAssistantFloatingButton";
import { HistoricoRegistosList } from "@/components/coordenacao/HistoricoRegistosList";
import { useAuth } from "@/hooks/useAuth";

export default function RegistosKAM() {
  const { profile } = useAuth();
  const { data: rankings } = useQuery({
    queryKey: ["rankings-kam"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      
      const { data, error } = await supabase.rpc("calcular_rankings_comerciais");
      if (error) throw error;
      
      return data?.find((r: any) => r.user_id === user.id);
    },
  });

  const { data: previsao } = useQuery({
    queryKey: ["previsao-kam"],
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

  // Query para produção em substituição
  const { data: substituicoes } = useQuery({
    queryKey: ["substituicoes-producao"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];
      
      const { data, error } = await supabase
        .from("registos_diarios")
        .select("*, substituicoes!inner(*)")
        .eq("substituicoes.id_kam_substituto", user.id)
        .gte("data_registo", new Date(new Date().setDate(1)).toISOString().split('T')[0]);
      
      if (error) throw error;
      return data || [];
    },
  });

  const totalSubstituicoes = substituicoes?.reduce(
    (sum, r: any) => sum + r.contratos_energia + r.contratos_gas + r.contratos_solares, 
    0
  ) || 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Registos Comerciais</h1>
            <p className="text-muted-foreground">Gestão da tua produção B2C e substituições</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
              <p className="text-xs text-muted-foreground">contratos previstos</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary" />
                Substituições
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalSubstituicoes}</div>
              <p className="text-xs text-muted-foreground">contratos em lojas</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Network className="w-4 h-4 text-primary" />
                Produção Própria
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {(previsao?.contratos_realizados || 0) - totalSubstituicoes}
              </div>
              <p className="text-xs text-muted-foreground">via MGM própria</p>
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
              <div className="text-2xl font-bold">#{rankings?.ranking_global || "-"}</div>
              <p className="text-xs text-muted-foreground">posição geral</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="registo" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="registo">
              <FileText className="w-4 h-4 mr-2" />
              Registo Diário
            </TabsTrigger>
            <TabsTrigger value="substituicoes">
              <Building2 className="w-4 h-4 mr-2" />
              Substituições
            </TabsTrigger>
            <TabsTrigger value="producao">
              <Network className="w-4 h-4 mr-2" />
              Produção Própria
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

          <TabsContent value="registo" className="mt-6">
            <RegistoDiarioForm />
          </TabsContent>

          <TabsContent value="substituicoes" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Produção em Substituições</CardTitle>
                <CardDescription>
                  Registos feitos enquanto substituis em lojas ({totalSubstituicoes} contratos)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <VisaoGeralB2C />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="producao" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Produção Própria (MGM)</CardTitle>
                <CardDescription>
                  Contratos da tua rede MGM pessoal
                </CardDescription>
              </CardHeader>
              <CardContent>
                <VisaoGeralB2C />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ia-apoio" className="mt-6">
            <KAMAIInsightsPanel />
          </TabsContent>

          <TabsContent value="historico" className="mt-6">
            <HistoricoRegistosList />
          </TabsContent>
        </Tabs>

        <Card className="border-primary/20 bg-gradient-to-r from-primary/10 to-accent/10">
          <CardContent className="pt-6">
            {!previsao || (previsao.contratos_realizados || 0) === 0 ? (
              <p className="text-center text-sm">
                🎯 <strong>Ainda não tens produção registada este mês.</strong> Vamos a isso!
              </p>
            ) : (previsao.contratos_realizados || 0) < 63 ? (
              <p className="text-center text-sm">
                💪 <strong>Continua!</strong> Ainda não atingiste o patamar positivo (63 contratos).
                Tens <strong className="text-primary">{previsao.contratos_realizados}</strong> contratos realizados
                ({totalSubstituicoes} em substituições + {(previsao.contratos_realizados || 0) - totalSubstituicoes} MGM).
              </p>
            ) : (
              <p className="text-center text-sm">
                ✨ <strong>Ritmo excelente!</strong> Com {totalSubstituicoes} contratos em substituições e{" "}
                {(previsao.contratos_realizados || 0) - totalSubstituicoes} via MGM própria,
                vais fechar <strong className="text-primary">{previsao.previsao_fim_mes} contratos</strong> este mês! 🚀
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      
      <PuzzleAssistantFloatingButton />
    </div>
  );
}
