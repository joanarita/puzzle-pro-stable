import { Crown, Trophy, Medal, Star, TrendingUp } from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useGamification } from '@/hooks/useGamification';
import { useAuth } from '@/hooks/useAuth';

interface GamificationLeaderboardProps {
  className?: string;
  showFullLeaderboard?: boolean;
  maxItems?: number;
}

export const GamificationLeaderboard = ({ 
  className, 
  showFullLeaderboard = false,
  maxItems = 5 
}: GamificationLeaderboardProps) => {
  const { leaderboard, userStats, leaderboardLoading, getPuzzleLevel } = useGamification();
  const { user } = useAuth();

  if (leaderboardLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5" />
            Ranking Puzzle Pro
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="w-8 h-8 bg-muted rounded-full" />
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded w-24 mb-1" />
                  <div className="h-3 bg-muted rounded w-16" />
                </div>
                <div className="h-6 bg-muted rounded w-12" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!leaderboard || leaderboard.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5" />
            Ranking Puzzle Pro
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-text-secondary">
            <Star className="w-8 h-8 mx-auto mb-2 text-text-tertiary" />
            <p>Nenhum dado disponível</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const displayItems = showFullLeaderboard ? leaderboard : leaderboard.slice(0, maxItems);
  const currentUserRank = leaderboard.findIndex(entry => entry.user_id === user?.id) + 1;

  const getRankIcon = (position: number) => {
    switch (position) {
      case 1: return <Crown className="w-4 h-4 text-yellow-500" />;
      case 2: return <Medal className="w-4 h-4 text-text-tertiary" />;
      case 3: return <Medal className="w-4 h-4 text-orange-400" />;
      default: return <span className="w-4 h-4 flex items-center justify-center text-xs font-medium text-muted-foreground">#{position}</span>;
    }
  };

  const getRankBadgeVariant = (position: number) => {
    switch (position) {
      case 1: return "default";
      case 2: return "secondary";
      case 3: return "outline";
      default: return "outline";
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="w-5 h-5" />
          Ranking Puzzle Pro
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {displayItems.map((entry, index) => {
            const position = index + 1;
            const puzzleLevel = getPuzzleLevel(entry.total_points);
            const isCurrentUser = entry.user_id === user?.id;
            
            return (
              <div 
                key={entry.id}
                className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                  isCurrentUser ? 'bg-primary/10 border border-primary/20' : 'hover:bg-muted/50'
                }`}
              >
                {/* Rank */}
                <div className="flex items-center justify-center w-8">
                  {getRankIcon(position)}
                </div>

                {/* Avatar */}
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="text-xs">
                    {entry.profiles?.nome?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>

                {/* User Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`font-medium text-sm ${isCurrentUser ? 'text-primary' : ''}`}>
                      {entry.profiles?.nome || 'Unknown User'}
                    </span>
                    {isCurrentUser && (
                      <Badge variant="outline" className="text-xs px-1 py-0">
                        Tu
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className={puzzleLevel.color}>{puzzleLevel.level}</span>
                    {entry.current_streak > 0 && (
                      <>
                        <span>•</span>
                        <div className="flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          <span>{entry.current_streak} dias</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Points */}
                <div className="text-right">
                  <Badge variant={getRankBadgeVariant(position)} className="text-xs">
                    {entry.total_points} pts
                  </Badge>
                  <div className="text-xs text-muted-foreground mt-1">
                    {entry.activities_completed} atividades
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Current User Position (if not in top list) */}
        {!showFullLeaderboard && currentUserRank > maxItems && userStats && (
          <div className="mt-4 pt-3 border-t">
            <div className="flex items-center gap-3 p-2 rounded-lg bg-primary/10 border border-primary/20">
              <div className="flex items-center justify-center w-8">
                <span className="text-xs font-medium text-primary">#{currentUserRank}</span>
              </div>
              <Avatar className="w-8 h-8">
                <AvatarFallback className="text-xs bg-primary/20">
                  Tu
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <span className="font-medium text-sm text-primary">Tua Posição</span>
                <div className="text-xs text-muted-foreground">
                  {getPuzzleLevel(userStats.total_points).level}
                </div>
              </div>
              <Badge variant="default" className="text-xs">
                {userStats.total_points} pts
              </Badge>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};