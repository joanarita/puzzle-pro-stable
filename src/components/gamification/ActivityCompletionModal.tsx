import { useState } from 'react';
import { CheckCircle, Trophy, Star, Zap } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useGamification } from '@/hooks/useGamification';

interface ActivityCompletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  activityId: string;
  activityTitle: string;
  activityType?: string;
  onConfirm: () => void;
}

export const ActivityCompletionModal = ({
  isOpen,
  onClose,
  activityId,
  activityTitle,
  activityType = 'default',
  onConfirm
}: ActivityCompletionModalProps) => {
  const [isCompleting, setIsCompleting] = useState(false);
  const { getPointsForActivityType, getPuzzleLevel, userStats } = useGamification();

  const pointsToEarn = getPointsForActivityType(activityType);
  const currentLevel = userStats ? getPuzzleLevel(userStats.total_points) : null;
  const newLevel = userStats ? getPuzzleLevel(userStats.total_points + pointsToEarn) : null;
  const isLevelUp = currentLevel && newLevel && currentLevel.level !== newLevel.level;

  const handleConfirm = async () => {
    setIsCompleting(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Error completing activity:', error);
    } finally {
      setIsCompleting(false);
    }
  };

  const getActivityTypeDisplay = (type: string) => {
    switch (type) {
      case 'followup': return { label: 'Follow-up', icon: '📞', color: 'bg-blue-100 text-blue-800' };
      case 'recovery': return { label: 'Recuperação', icon: '🔄', color: 'bg-orange-100 text-orange-800' };
      case 'pos_venda': return { label: 'Pós-venda', icon: '✅', color: 'bg-green-100 text-green-800' };
      default: return { label: 'Atividade', icon: '📋', color: 'bg-gray-100 text-gray-800' };
    }
  };

  const activityDisplay = getActivityTypeDisplay(activityType);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            Concluir Atividade
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Activity Info */}
          <div className="p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Badge className={activityDisplay.color}>
                <span className="mr-1">{activityDisplay.icon}</span>
                {activityDisplay.label}
              </Badge>
            </div>
            <h3 className="font-medium text-sm">{activityTitle}</h3>
          </div>

          {/* Gamification Rewards */}
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-4 rounded-lg border">
            <div className="flex items-center gap-2 mb-3">
              <Trophy className="w-5 h-5 text-purple-600" />
              <span className="font-semibold text-purple-900">Recompensas Puzzle Pro</span>
            </div>

            <div className="space-y-3">
              {/* Points */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-yellow-500" />
                  <span className="text-sm">Pontos a ganhar</span>
                </div>
                <Badge variant="outline" className="text-yellow-600 border-yellow-300">
                  +{pointsToEarn} pontos
                </Badge>
              </div>

              {/* Level Up */}
              {isLevelUp && newLevel && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-orange-500" />
                    <span className="text-sm">Novo nível desbloqueado!</span>
                  </div>
                  <Badge variant="outline" className={`${newLevel.color} border-current`}>
                    {newLevel.level}
                  </Badge>
                </div>
              )}

              {/* Current Stats */}
              {userStats && (
                <div className="text-xs text-muted-foreground pt-2 border-t">
                  Total após conclusão: {userStats.total_points + pointsToEarn} pontos
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isCompleting}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={isCompleting}
              className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              {isCompleting ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Concluindo...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Concluir Atividade
                </div>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};