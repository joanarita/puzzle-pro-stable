import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowRight,
  Bell,
  Clock,
  AlertTriangle,
  Calendar,
  X,
  CheckCircle
} from 'lucide-react';

interface TransferredActivity {
  id: string;
  title: string;
  deal_type: string;
  deal_id: string;
  status: string;
  due_date: string;
  reassigned_from: string;
  reassignment_date: string;
  reassignment_notes: string;
  from_kam_profile?: { nome: string };
}

export function ActivityTransferNotifications() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [transferredActivities, setTransferredActivities] = useState<TransferredActivity[]>([]);
  const [dismissedTransfers, setDismissedTransfers] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);

  // Load transferred activities for the current KAM
  const loadTransferredActivities = async () => {
    if (!profile?.user_id || profile.role !== 'kam') return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('b2b_activities')
        .select(`
          id,
          title,
          deal_type,
          deal_id,
          status,
          due_date,
          reassigned_from,
          reassignment_date,
          reassignment_notes
        `)
        .eq('assigned_to', profile.user_id)
        .not('reassigned_from', 'is', null)
        .gte('reassignment_date', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()) // Last 7 days
        .order('reassignment_date', { ascending: false });

      if (error) throw error;

      // Fetch profile names for the previous owners
      if (data && data.length > 0) {
        const fromKamIds = [...new Set(data.map(a => a.reassigned_from).filter(Boolean))];
        
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, nome')
          .in('user_id', fromKamIds);

        const profilesMap = (profiles || []).reduce((acc, p) => {
          acc[p.user_id] = p;
          return acc;
        }, {} as Record<string, { nome: string }>);

        const enrichedActivities = data.map(activity => ({
          ...activity,
          from_kam_profile: profilesMap[activity.reassigned_from]
        }));

        setTransferredActivities(enrichedActivities as TransferredActivity[]);
      } else {
        setTransferredActivities([]);
      }
    } catch (error) {
      console.error('Error loading transferred activities:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Dismiss transfer notification
  const dismissTransfer = (activityId: string) => {
    setDismissedTransfers(prev => new Set([...prev, activityId]));
  };

  // Mark activity as acknowledged (optional enhancement)
  const acknowledgeTransfer = async (activityId: string) => {
    try {
      const { error } = await supabase
        .from('b2b_activities')
        .update({ 
          reassignment_notes: null, // Clear notes after acknowledgment
          updated_at: new Date().toISOString()
        })
        .eq('id', activityId);

      if (error) throw error;

      toast({
        title: "Transferência Reconhecida",
        description: "A atividade foi marcada como reconhecida",
      });

      dismissTransfer(activityId);
      loadTransferredActivities();
    } catch (error) {
      console.error('Error acknowledging transfer:', error);
      toast({
        title: "Erro",
        description: "Erro ao reconhecer a transferência",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    loadTransferredActivities();

    // Set up real-time subscription for new transfers
    const subscription = supabase
      .channel('activity_transfers')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'b2b_activities',
          filter: `assigned_to=eq.${profile?.user_id}`
        },
        (payload) => {
          // Reload when activities are transferred to this KAM
          if (payload.new.reassigned_from) {
            loadTransferredActivities();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [profile?.user_id]);

  // Filter out dismissed transfers
  const visibleTransfers = transferredActivities.filter(
    activity => !dismissedTransfers.has(activity.id)
  );

  // Count critical transfers (overdue or expiring today)
  const criticalTransfers = visibleTransfers.filter(activity => {
    const dueDate = new Date(activity.due_date);
    const today = new Date();
    return dueDate <= today && ['pendente', 'em_andamento'].includes(activity.status);
  });

  if (isLoading || visibleTransfers.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Summary Alert */}
      {visibleTransfers.length > 0 && (
        <Alert className="border-blue-500/50 bg-blue-50/50 dark:bg-blue-950/20">
          <Bell className="h-4 w-4 text-blue-500" />
          <AlertDescription className="flex items-center justify-between">
            <span>
              <strong>Foram-lhe atribuídas {visibleTransfers.length} novas atividades</strong>
              {criticalTransfers.length > 0 && (
                <span className="text-destructive ml-2">
                  ({criticalTransfers.length} críticas)
                </span>
              )}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDismissedTransfers(new Set(visibleTransfers.map(a => a.id)))}
            >
              Dispensar Todas
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Individual Transfer Cards */}
      <div className="grid gap-3">
        {visibleTransfers.map((activity) => {
          const isOverdue = new Date(activity.due_date) < new Date();
          const isExpiringSoon = new Date(activity.due_date) <= new Date(Date.now() + 24 * 60 * 60 * 1000);
          const isCritical = isOverdue || (isExpiringSoon && ['pendente', 'em_andamento'].includes(activity.status));

          return (
            <Card 
              key={activity.id} 
              className={`border-l-4 ${
                isCritical 
                  ? 'border-l-destructive bg-destructive/5' 
                  : 'border-l-blue-500 bg-blue-50/50 dark:bg-blue-950/10'
              }`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <ArrowRight className="w-4 h-4 text-blue-500" />
                      <span className="text-sm font-medium">
                        Transferida de {activity.from_kam_profile?.nome || 'KAM anterior'}
                      </span>
                      {isCritical && (
                        <AlertTriangle className="w-4 h-4 text-destructive" />
                      )}
                    </div>
                    
                    <h4 className="font-medium text-foreground mb-1">
                      {activity.title}
                    </h4>
                    
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(activity.due_date).toLocaleDateString('pt-PT')}
                      </div>
                      <Badge variant={isCritical ? 'destructive' : 'outline'}>
                        {activity.status}
                      </Badge>
                      <Badge variant="secondary">
                        {activity.deal_type === 'partner' ? 'Parceiro' : 'Direto'}
                      </Badge>
                    </div>

                    {activity.reassignment_notes && (
                      <div className="mt-2 p-2 bg-muted/50 rounded text-xs">
                        <strong>Motivo:</strong> {activity.reassignment_notes}
                      </div>
                    )}

                    <p className="text-xs text-muted-foreground mt-2">
                      Transferida em {new Date(activity.reassignment_date).toLocaleDateString('pt-PT')} às{' '}
                      {new Date(activity.reassignment_date).toLocaleTimeString('pt-PT', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </p>
                  </div>
                  
                  <div className="flex gap-1 ml-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => acknowledgeTransfer(activity.id)}
                    >
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Reconhecer
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => dismissTransfer(activity.id)}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}