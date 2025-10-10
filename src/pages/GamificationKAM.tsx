import { GamificationBadge } from "@/components/gamification/GamificationBadge";
import { GamificationLeaderboard } from "@/components/gamification/GamificationLeaderboard";
import { ActivityCompletionModal } from "@/components/gamification/ActivityCompletionModal";
import { PuzzlePieceAnimation } from "@/components/gamification/PuzzlePieceAnimation";
import { useGamification } from "@/hooks/useGamification";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Target, Zap, Star } from "lucide-react";
import { useState } from "react";

export default function GamificationKAM() {
  const { userStats, recentActivities, leaderboard, getUserRank, getPuzzleLevel } = useGamification();
  const [showAnimation, setShowAnimation] = useState(false);

  const currentRank = getUserRank((userStats?.total_points || 0).toString());
  const puzzleLevel = getPuzzleLevel(userStats?.total_points || 0);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Puzzle Mágico - KAM</h1>
          <p className="text-muted-foreground">Sua jornada de gamificação e conquistas</p>
        </div>
        <GamificationBadge showDetails />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Pontos</CardTitle>
            <Star className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userStats?.total_points || 0}</div>
            <p className="text-xs text-muted-foreground">
              Ranking #{currentRank}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Nível Puzzle</CardTitle>
            <Trophy className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{puzzleLevel.level}</div>
            <Badge variant="secondary" className={puzzleLevel.color}>
              Nível {puzzleLevel.level}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Atividades Concluídas</CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userStats?.activities_completed || 0}</div>
            <p className="text-xs text-muted-foreground">
              Este mês
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Streak Atual</CardTitle>
            <Zap className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userStats?.current_streak || 0}</div>
            <p className="text-xs text-muted-foreground">
              Dias consecutivos
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Ranking da Equipa</CardTitle>
            <CardDescription>
              Veja como você se posiciona entre os KAMs
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GamificationLeaderboard maxItems={10} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Atividades Recentes</CardTitle>
            <CardDescription>
              Suas últimas conquistas de pontos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentActivities?.slice(0, 5).map((activity) => (
                <div key={activity.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{activity.activity_type}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(activity.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="secondary">
                    +{activity.points} pts
                  </Badge>
                </div>
              ))}
              {(!recentActivities || recentActivities.length === 0) && (
                <p className="text-center text-muted-foreground py-4">
                  Nenhuma atividade recente encontrada
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <PuzzlePieceAnimation
        isVisible={showAnimation}
        puzzleLevel={puzzleLevel.level}
        onComplete={() => setShowAnimation(false)}
      />
    </div>
  );
}