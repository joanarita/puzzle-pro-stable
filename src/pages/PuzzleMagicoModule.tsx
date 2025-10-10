import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, Users, DollarSign, Trophy, Sparkles } from "lucide-react";
import { MissoesTab } from "@/components/puzzle-magico/MissoesTab";
import { CampanhasTab } from "@/components/puzzle-magico/CampanhasTab";
import { ComissoesTab } from "@/components/puzzle-magico/ComissoesTab";
import { HistoricoTab } from "@/components/puzzle-magico/HistoricoTab";
import { useRealtimeMissions } from "@/hooks/useRealtimeMissions";
import { PuzzleGrid } from "@/components/puzzle-magico/PuzzleGrid";
import { PuzzleUnlockAnimation } from "@/components/puzzle-magico/PuzzleUnlockAnimation";
import { usePuzzleMagicoModule } from "@/hooks/usePuzzleMagicoModule";
import { usePerformanceMonitor } from "@/hooks/usePerformanceMonitor";

export default function PuzzleMagicoModule() {
  usePerformanceMonitor('Puzzle Mágico');
  useRealtimeMissions(); // Enable realtime subscription for missions
  const [showUnlockAnimation, setShowUnlockAnimation] = useState(false);
  const [unlockedPiece, setUnlockedPiece] = useState(0);

  const {
    missoes,
    campanhas,
    contratosMes,
    historico,
    loadingMissoes,
    loadingCampanhas,
    loadingContratos,
    loadingHistorico,
    completeMission,
    getMensagemMotivacional,
    isKAM,
  } = usePuzzleMagicoModule();

  // Fetch puzzle progress - mock for now until table is configured
  const puzzleProgress = {
    pecas_desbloqueadas: historico.filter((h) => h.tipo === "peca_desbloqueada").length
  };

  // Generate puzzle pieces (20 pieces total)
  const puzzlePieces = Array.from({ length: 20 }, (_, i) => ({
    number: i + 1,
    unlocked: puzzleProgress.pecas_desbloqueadas >= i + 1,
    unlockedAt: null,
    sourceType: null,
  }));

  const handleCompleteMission = (id: string) => {
    completeMission.mutate(id);
    setUnlockedPiece(puzzleProgress.pecas_desbloqueadas + 1);
    setShowUnlockAnimation(true);
  };

  return (
    <div className="container max-w-7xl mx-auto p-6 space-y-6 animate-fade-in">
      {/* Unlock Animation */}
      <PuzzleUnlockAnimation 
        show={showUnlockAnimation}
        pieceNumber={unlockedPiece}
        onComplete={() => setShowUnlockAnimation(false)}
      />

      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent">
          ✨ Puzzle Mágico
        </h1>
        <p className="text-muted-foreground text-lg">
          Completa missões, desbloqueia peças e revela a imagem final!
        </p>
      </div>

      {/* Puzzle Visual */}
      <Card className="overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-blue-500/10">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            O Teu Puzzle
            <span className="ml-auto text-sm font-normal text-muted-foreground">
              {puzzleProgress.pecas_desbloqueadas}/20 peças
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <PuzzleGrid pieces={puzzlePieces} />
          <div className="mt-4 text-center">
            <p className="text-sm text-muted-foreground">
              {puzzleProgress.pecas_desbloqueadas === 20
                ? "🎉 Puzzle Completo! Parabéns!"
                : `Faltam ${20 - puzzleProgress.pecas_desbloqueadas} peças para completar o puzzle`}
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="missoes" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:w-auto">
          <TabsTrigger value="missoes" className="gap-2">
            <Target className="h-4 w-4" />
            <span className="hidden sm:inline">Missões</span>
          </TabsTrigger>
          <TabsTrigger value="campanhas" className="gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Campanhas</span>
          </TabsTrigger>
          <TabsTrigger value="comissoes" className="gap-2">
            <DollarSign className="h-4 w-4" />
            <span className="hidden sm:inline">Comissões</span>
          </TabsTrigger>
          <TabsTrigger value="historico" className="gap-2">
            <Trophy className="h-4 w-4" />
            <span className="hidden sm:inline">Histórico</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="missoes" className="space-y-4">
          {loadingMissoes ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">A carregar missões...</p>
            </div>
          ) : (
            <MissoesTab
              missoes={missoes}
              onCompleteMission={handleCompleteMission}
              isKAM={isKAM}
            />
          )}
        </TabsContent>

        <TabsContent value="campanhas" className="space-y-4">
          {loadingCampanhas ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">A carregar campanhas...</p>
            </div>
          ) : (
            <CampanhasTab campanhas={campanhas} />
          )}
        </TabsContent>

        <TabsContent value="comissoes" className="space-y-4">
          {loadingContratos ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">A calcular comissões...</p>
            </div>
          ) : (
            <ComissoesTab
              contratosMes={contratosMes}
              mensagemMotivacional={getMensagemMotivacional()}
              isKAM={isKAM}
            />
          )}
        </TabsContent>

        <TabsContent value="historico" className="space-y-4">
          {loadingHistorico ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">A carregar histórico...</p>
            </div>
          ) : (
            <HistoricoTab historico={historico} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
