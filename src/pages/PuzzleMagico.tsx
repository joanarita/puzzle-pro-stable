import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePuzzleMagico } from "@/hooks/usePuzzleMagico";
import { PuzzleGrid } from "@/components/puzzle-magico/PuzzleGrid";
import { Sparkles, Trophy, Target, TrendingUp, History } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useEnchantedEffects } from "@/hooks/useEnchantedEffects";
import { PuzzleUnlockAnimation } from "@/components/puzzle-magico/PuzzleUnlockAnimation";
import { useState, useEffect } from "react";
import { EncantamentoLateral } from "@/components/comercial/EncantamentoLateral";
import { useActiveMissionsAndCampaigns } from "@/hooks/useActiveMissionsAndCampaigns";
import { MissionCard } from "@/components/puzzle-magico/MissionCard";
import { CampaignCard } from "@/components/puzzle-magico/CampaignCard";
import { supabase } from "@/integrations/supabase/client";

const sourceTypeLabels: Record<string, string> = {
  comissao: "Comissão",
  missao: "Missão",
  campanha: "Campanha",
  bonus: "Bónus",
};

export default function PuzzleMagico() {
  const { pieces, completed, totalPieces, progressPercent, history, isLoading } = usePuzzleMagico();
  const { triggerPuzzleUnlock } = useEnchantedEffects();
  const [showUnlockAnimation, setShowUnlockAnimation] = useState(false);
  const [unlockedPieceNumber, setUnlockedPieceNumber] = useState(0);
  const [previousCompleted, setPreviousCompleted] = useState(completed);
  const [userId, setUserId] = useState<string>();

  // Get current user ID
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUserId(data.user.id);
      }
    });
  }, []);

  const { missions, campaigns, isLoading: loadingMissionsCampaigns } = useActiveMissionsAndCampaigns(userId);

  // Trigger animation when a new piece is unlocked
  useEffect(() => {
    if (completed > previousCompleted && !isLoading) {
      setUnlockedPieceNumber(completed);
      setShowUnlockAnimation(true);
      triggerPuzzleUnlock();
      
      setTimeout(() => {
        setShowUnlockAnimation(false);
      }, 3000);
    }
    setPreviousCompleted(completed);
  }, [completed, previousCompleted, isLoading, triggerPuzzleUnlock]);

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-64"></div>
          <div className="h-4 bg-muted rounded w-96"></div>
          <div className="h-32 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <PuzzleUnlockAnimation 
        show={showUnlockAnimation} 
        pieceNumber={unlockedPieceNumber}
        onComplete={() => setShowUnlockAnimation(false)}
      />
      <EncantamentoLateral />
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Sparkles className="w-8 h-8 text-primary" />
          Puzzle Mágico
        </h1>
        <p className="text-muted-foreground mt-2">
          Constrói o teu puzzle completando missões, campanhas e atingindo metas de comissão
        </p>
      </div>

      {/* Progress Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Progresso do Mês</span>
            <span className="text-2xl font-bold text-primary">
              {completed}/{totalPieces}
            </span>
          </CardTitle>
          <CardDescription>
            {completed === 0
              ? "Começa a desbloquear peças completando objetivos!"
              : `${progressPercent}% concluído - continua assim!`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Progress value={progressPercent} className="h-3" />
          
          <PuzzleGrid pieces={pieces} />

          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-muted"></div>
                <span className="text-muted-foreground">Bloqueada</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-gradient-to-br from-purple-500 to-pink-500"></div>
                <span className="text-muted-foreground">Desbloqueada</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground italic">
              Encante-se com cada conquista!
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="missoes" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="missoes" className="flex items-center gap-2">
            <Target className="w-4 h-4" />
            Missões
          </TabsTrigger>
          <TabsTrigger value="campanhas" className="flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            Campanhas
          </TabsTrigger>
          <TabsTrigger value="comissoes" className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Comissões
          </TabsTrigger>
          <TabsTrigger value="historico" className="flex items-center gap-2">
            <History className="w-4 h-4" />
            Histórico
          </TabsTrigger>
        </TabsList>

        <TabsContent value="missoes" className="mt-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Missões Ativas</h3>
                <p className="text-sm text-muted-foreground">
                  Complete missões para desbloquear peças do puzzle
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-primary">
                  {missions.filter(m => m.concluida).length}/{missions.length}
                </p>
                <p className="text-xs text-muted-foreground">Concluídas</p>
              </div>
            </div>

            {loadingMissionsCampaigns ? (
              <div className="grid gap-4 md:grid-cols-2">
                {[1, 2].map((i) => (
                  <Card key={i}>
                    <CardContent className="p-6">
                      <div className="animate-pulse space-y-3">
                        <div className="h-4 bg-muted rounded w-3/4"></div>
                        <div className="h-3 bg-muted rounded w-full"></div>
                        <div className="h-3 bg-muted rounded w-5/6"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : missions.length === 0 ? (
              <Card>
                <CardContent className="p-12">
                  <div className="text-center text-muted-foreground">
                    <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="font-medium">Nenhuma missão ativa</p>
                    <p className="text-sm mt-2">
                      Aguarda novas missões da direção
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {missions.map((mission) => (
                  <MissionCard key={mission.id} mission={mission} />
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="campanhas" className="mt-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Campanhas Ativas</h3>
                <p className="text-sm text-muted-foreground">
                  Participa em campanhas para desbloquear múltiplas peças
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-primary">
                  {campaigns.filter(c => c.concluida).length}/{campaigns.length}
                </p>
                <p className="text-xs text-muted-foreground">Concluídas</p>
              </div>
            </div>

            {loadingMissionsCampaigns ? (
              <div className="grid gap-4 md:grid-cols-2">
                {[1, 2].map((i) => (
                  <Card key={i}>
                    <CardContent className="p-6">
                      <div className="animate-pulse space-y-3">
                        <div className="h-4 bg-muted rounded w-3/4"></div>
                        <div className="h-3 bg-muted rounded w-full"></div>
                        <div className="h-3 bg-muted rounded w-5/6"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : campaigns.length === 0 ? (
              <Card>
                <CardContent className="p-12">
                  <div className="text-center text-muted-foreground">
                    <Trophy className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="font-medium">Nenhuma campanha ativa</p>
                    <p className="text-sm mt-2">
                      Aguarda novas campanhas da direção
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {campaigns.map((campaign) => (
                  <CampaignCard key={campaign.id} campaign={campaign} />
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="comissoes" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Comissões</CardTitle>
              <CardDescription>Atinge patamares de comissão para desbloquear peças</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Aqui verás o teu patamar e progresso</p>
                <p className="text-sm mt-2">Em breve disponível</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="historico" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Histórico</CardTitle>
              <CardDescription>Todas as peças desbloqueadas</CardDescription>
            </CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Ainda não desbloqueaste nenhuma peça</p>
                  <p className="text-sm mt-2">Começa a completar objetivos!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {(history as any[]).map((item: any, index: number) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 rounded-lg border bg-card"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                          <span className="text-white font-bold text-sm">
                            {index + 1}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{item.descricao}</p>
                          <p className="text-sm text-muted-foreground">
                            {item.tipo || "Conquista"}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(item.data), "dd/MM/yyyy", {
                            locale: ptBR,
                          })}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(item.data), "HH:mm", {
                            locale: ptBR,
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
