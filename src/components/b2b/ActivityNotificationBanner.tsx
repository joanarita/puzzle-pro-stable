import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useActivityNotifications } from '@/hooks/useActivityNotifications';
import { useAuth } from '@/hooks/useAuth';
import { useGamification } from '@/hooks/useGamification';
import { GamificationBadge } from '@/components/gamification/GamificationBadge';
import { ActivityCompletionModal } from '@/components/gamification/ActivityCompletionModal';
import { PuzzlePieceAnimation } from '@/components/gamification/PuzzlePieceAnimation';
import { 
  Bell, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  X,
  ChevronDown,
  ChevronUp,
  Activity,
  Pause
} from 'lucide-react';
import { format } from 'date-fns';
import { pt } from 'date-fns/locale';

interface ActivityNotificationBannerProps {
  className?: string;
  showDetails?: boolean;
}

export const ActivityNotificationBanner = ({ className, showDetails = false }: ActivityNotificationBannerProps) => {
  const { user } = useAuth();
  const {
    notifications,
    activityStats,
    unreadCount,
    highPriorityCount,
    criticalCount,
    markAsRead,
    markAsActed,
    dismissNotification,
    notificationsLoading
  } = useActivityNotifications();

  const { completeActivity, userStats, getPuzzleLevel } = useGamification();
  const [isExpanded, setIsExpanded] = useState(showDetails);
  const [completionModalOpen, setCompletionModalOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<any>(null);
  const [showPuzzleAnimation, setShowPuzzleAnimation] = useState(false);
  const [animationLevel, setAnimationLevel] = useState('');

  if (notificationsLoading) {
    return null;
  }

  const criticalNotifications = notifications.filter(n => 
    n.type === 'activity_overdue' && n.status === 'unread'
  );

  const dueSoonNotifications = notifications.filter(n => 
    n.type === 'activity_due_soon' && n.status === 'unread'
  );

  const recentNotifications = notifications.filter(n => 
    n.status === 'unread' && 
    new Date(n.created_at) > new Date(Date.now() - 24 * 60 * 60 * 1000)
  ).slice(0, 5);

  const handleMarkAsCompleted = async (notificationId: string, activityId?: string) => {
    try {
      if (activityId) {
        // Find the notification to get activity details
        const notification = notifications?.find(n => n.id === notificationId);
        if (notification) {
          setSelectedActivity({
            id: activityId,
            notificationId,
            title: notification.title,
            type: notification.metadata?.activity_type || 'default'
          });
          setCompletionModalOpen(true);
          return;
        }
      }
      
      await markAsActed.mutateAsync({ 
        notificationId,
        actionType: 'completed'
      });
    } catch (error) {
      console.error('Error marking notification as completed:', error);
    }
  };

  const handleConfirmCompletion = async () => {
    if (!selectedActivity) return;

    try {
      const oldLevel = userStats ? getPuzzleLevel(userStats.total_points) : null;
      
      // Complete the activity
      await completeActivity.mutateAsync({ 
        activityId: selectedActivity.id 
      });
      
      // Mark notification as acted
      await markAsActed.mutateAsync({
        notificationId: selectedActivity.notificationId,
        actionType: 'completed'
      });

      // Check for level up and show animation
      if (oldLevel && userStats) {
        // Show puzzle animation for any completion
        setAnimationLevel(oldLevel.level);
        setShowPuzzleAnimation(true);
      }
      
      setSelectedActivity(null);
    } catch (error) {
      console.error('Error completing activity:', error);
    }
  };

  if (unreadCount === 0 && (!activityStats || (
    activityStats.overdue_activities === 0 && 
    activityStats.due_soon_activities === 0
  ))) {
    return showDetails ? (
      <div className={className}>
        <GamificationBadge showDetails />
      </div>
    ) : null;
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'activity_overdue':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'activity_due_soon':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'activity_assigned':
      case 'activity_transferred':
        return <Activity className="h-4 w-4 text-blue-500" />;
      case 'activity_paused':
        return <Pause className="h-4 w-4 text-text-secondary" />;
      default:
        return <Bell className="h-4 w-4 text-primary" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'border-red-500 bg-red-50';
      case 'normal':
        return 'border-yellow-500 bg-yellow-50';
      default:
        return 'border-blue-500 bg-blue-50';
    }
  };

  return (
    <div className={className}>
      {/* Gamification Badge */}
      <div className="mb-4">
        <GamificationBadge showDetails={showDetails} />
      </div>

      {/* Critical Alert Banner */}
      {criticalCount > 0 && (
        <Alert className="mb-4 border-red-500 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>Atenção!</strong> Tem {criticalCount} atividade{criticalCount !== 1 ? 's' : ''} atrasada{criticalCount !== 1 ? 's' : ''} que necessita{criticalCount === 1 ? '' : 'm'} de ação imediata.
          </AlertDescription>
        </Alert>
      )}

      {/* Main Activity Summary */}
      <Card className="border border-border bg-card/50 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Bell className="h-6 w-6 text-primary" />
                {unreadCount > 0 && (
                  <Badge 
                    className="absolute -top-2 -right-2 bg-red-500 text-white text-xs min-w-[20px] h-5 flex items-center justify-center"
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Badge>
                )}
              </div>

              <div>
                <div className="flex items-center gap-3">
                  <h3 className="font-medium text-foreground">Atividades B2B</h3>
                  {highPriorityCount > 0 && (
                    <Badge variant="destructive" className="text-xs">
                      {highPriorityCount} prioritárias
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                  {activityStats && (
                    <>
                      {activityStats.overdue_activities > 0 && (
                        <span className="flex items-center gap-1 text-red-600">
                          <AlertTriangle className="h-3 w-3" />
                          {activityStats.overdue_activities} atrasadas
                        </span>
                      )}
                      
                      {activityStats.due_soon_activities > 0 && (
                        <span className="flex items-center gap-1 text-yellow-600">
                          <Clock className="h-3 w-3" />
                          {activityStats.due_soon_activities} vencem em 48h
                        </span>
                      )}

                      {activityStats.paused_activities > 0 && (
                        <span className="flex items-center gap-1 text-gray-600">
                          <Pause className="h-3 w-3" />
                          {activityStats.paused_activities} pausadas
                        </span>
                      )}
                    </>
                  )}

                  {unreadCount > 0 && (
                    <span className="flex items-center gap-1">
                      <Bell className="h-3 w-3" />
                      {unreadCount} novas notificações
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!showDetails && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
                className="gap-2"
              >
                {isExpanded ? 'Ocultar' : 'Ver detalhes'}
                {isExpanded ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </Button>
            )}
          </div>

          {/* Expanded View */}
          {(isExpanded || showDetails) && recentNotifications.length > 0 && (
            <div className="mt-4 space-y-3 border-t pt-4">
              <h4 className="text-sm font-medium text-foreground">Notificações Recentes</h4>
              
              {recentNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 rounded-lg border ${getPriorityColor(notification.priority)}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      {getNotificationIcon(notification.type)}
                      
                      <div className="flex-1 min-w-0">
                        <h5 className="text-sm font-medium text-foreground">
                          {notification.title}
                        </h5>
                        <p className="text-sm text-muted-foreground mt-1">
                          {notification.message}
                        </p>
                        
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          <span>
                            {format(new Date(notification.created_at), 'dd/MM/yyyy HH:mm', { locale: pt })}
                          </span>
                          
                          {notification.metadata?.due_date && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Prazo: {format(new Date(notification.metadata.due_date), 'dd/MM/yyyy', { locale: pt })}
                            </span>
                          )}

                          {notification.telegram_status === 'sent' && (
                            <span className="flex items-center gap-1 text-green-600">
                              <CheckCircle2 className="h-3 w-3" />
                              Enviado via Telegram
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 ml-4">
                      {notification.type === 'activity_overdue' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleMarkAsCompleted(notification.id, notification.related_id || undefined)}
                          className="text-xs bg-green-50 hover:bg-green-100 text-green-700 border-green-300"
                        >
                          Concluir
                        </Button>
                      )}
                      
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markAsRead.mutate(notification.id)}
                        className="text-xs"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                      </Button>
                      
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => dismissNotification.mutate(notification.id)}
                        className="text-xs"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Activity Completion Modal */}
      <ActivityCompletionModal
        isOpen={completionModalOpen}
        onClose={() => setCompletionModalOpen(false)}
        activityId={selectedActivity?.id || ''}
        activityTitle={selectedActivity?.title || ''}
        activityType={selectedActivity?.type}
        onConfirm={handleConfirmCompletion}
      />

      {/* Puzzle Piece Animation */}
      <PuzzlePieceAnimation
        isVisible={showPuzzleAnimation}
        puzzleLevel={animationLevel}
        onComplete={() => setShowPuzzleAnimation(false)}
      />
    </div>
  );
};