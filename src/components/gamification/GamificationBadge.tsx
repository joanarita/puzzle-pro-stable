import { Trophy, Star, Zap, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useGamification } from '@/hooks/useGamification';

interface GamificationBadgeProps {
  className?: string;
  showDetails?: boolean;
}

export const GamificationBadge = ({ className, showDetails = false }: GamificationBadgeProps) => {
  const { userStats, getUserRank, getPuzzleLevel, getNextPuzzleThreshold, isLoading } = useGamification();

  if (isLoading || !userStats) {
    return (
      <div className={className}>
        <Badge variant="outline" className="animate-pulse">
          <Star className="w-3 h-3 mr-1" />
          Carregando...
        </Badge>
      </div>
    );
  }

  const puzzleLevel = getPuzzleLevel(userStats.total_points);
  const userRank = getUserRank(userStats.user_id);
  const nextThreshold = getNextPuzzleThreshold(userStats.total_points);
  const progressToNext = nextThreshold 
    ? ((userStats.total_points % nextThreshold) / nextThreshold) * 100 
    : 100;

  if (!showDetails) {
    return (
      <div className={className}>
        <Badge variant="outline" className={`${puzzleLevel.color} border-current animate-fade-in`}>
          <Trophy className="w-3 h-3 mr-1" />
          {userStats.total_points} pts
        </Badge>
      </div>
    );
  }

  return (
    <Card className={`${className} animate-scale-in`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Trophy className={`w-5 h-5 ${puzzleLevel.color}`} />
            <span className="font-semibold">{puzzleLevel.level}</span>
            {userRank && (
              <Badge variant="secondary" className="text-xs">
                #{userRank}
              </Badge>
            )}
          </div>
          <div className="text-right">
            <div className="font-bold text-lg">{userStats.total_points}</div>
            <div className="text-xs text-muted-foreground">pontos</div>
          </div>
        </div>

        {nextThreshold && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Próximo nível</span>
              <span>{nextThreshold - userStats.total_points} pts restantes</span>
            </div>
            <Progress value={progressToNext} className="h-2" />
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 mt-4 text-center">
          <div>
            <div className="flex items-center justify-center mb-1">
              <Target className="w-4 h-4 text-green-500" />
            </div>
            <div className="text-sm font-medium">{userStats.activities_completed}</div>
            <div className="text-xs text-muted-foreground">Atividades</div>
          </div>
          <div>
            <div className="flex items-center justify-center mb-1">
              <Zap className="w-4 h-4 text-orange-500" />
            </div>
            <div className="text-sm font-medium">{userStats.current_streak}</div>
            <div className="text-xs text-muted-foreground">Sequência</div>
          </div>
          <div>
            <div className="flex items-center justify-center mb-1">
              <Star className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-sm font-medium">{puzzleLevel.pieces}</div>
            <div className="text-xs text-muted-foreground">Peças</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};