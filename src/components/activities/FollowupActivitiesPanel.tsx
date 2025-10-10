import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Calendar, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Bot, 
  User, 
  Eye,
  Edit,
  Target,
  RefreshCw,
  TrendingUp,
  Activity,
  Calculator
} from 'lucide-react';
import { useFollowupActivities } from '@/hooks/useFollowupActivities';
import { useAuth } from '@/hooks/useAuth';
import { SimulationFollowupsPanel } from '@/components/b2b/SimulationFollowupsPanel';

export function FollowupActivitiesPanel() {
  const { profile } = useAuth();
  const { 
    activities, 
    followupStats, 
    kamPerformance,
    isLoading,
    updateActivityStatus, 
    rescheduleActivity,
    getFilteredActivities 
  } = useFollowupActivities();

  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [selectedActivity, setSelectedActivity] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [completionNotes, setCompletionNotes] = useState('');
  const [newDueDate, setNewDueDate] = useState('');

  const filteredActivities = selectedFilter === 'all' 
    ? activities 
    : getFilteredActivities(selectedFilter as any);

  const handleCompleteActivity = async (activityId: string) => {
    await updateActivityStatus(activityId, 'concluida', completionNotes);
    setIsModalOpen(false);
    setCompletionNotes('');
  };

  const handleReschedule = async (activityId: string) => {
    if (newDueDate) {
      await rescheduleActivity(activityId, newDueDate);
      setIsModalOpen(false);
      setNewDueDate('');
    }
  };

  const getActivityBadgeColor = (activity: any) => {
    if (activity.auto_generated) {
      if (activity.activity_type === 'pos_venda') return 'bg-green-100 text-green-800 border-green-300';
      if (activity.activity_type === 'recuperacao') return 'bg-orange-100 text-orange-800 border-orange-300';
      return 'bg-blue-100 text-blue-800 border-blue-300';
    }
    return 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getStatusBadgeColor = (status: string, dueDate: string) => {
    if (status === 'concluida') return 'bg-green-500/20 text-green-400 border-green-500/30';
    if (status === 'pendente' && new Date(dueDate) < new Date()) {
      return 'bg-red-500/20 text-red-400 border-red-500/30';
    }
    return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
  };

  const getActivityTypeIcon = (activity: any) => {
    if (!activity.auto_generated) return <User className="w-4 h-4" />;
    if (activity.activity_type === 'pos_venda') return <TrendingUp className="w-4 h-4" />;
    if (activity.activity_type === 'recuperacao') return <RefreshCw className="w-4 h-4" />;
    return <Bot className="w-4 h-4" />;
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="followups" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-muted border border-border">
          <TabsTrigger value="followups" className="text-text-secondary data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <Activity className="w-4 h-4 mr-2" />
            Follow-ups CRM
          </TabsTrigger>
          <TabsTrigger value="simulations" className="text-text-secondary data-[state=active]:bg-orange-500/20 data-[state=active]:text-orange-400">
            <Calculator className="w-4 h-4 mr-2" />
            Simulações B2B
          </TabsTrigger>
        </TabsList>

        <TabsContent value="followups" className="space-y-6">
          {/* Stats Section - Only for Coordination */}
          {['coordenacao', 'direcao'].includes(profile?.role || '') && followupStats && (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <Card className="border-blue-500/30 bg-blue-500/5">
                <CardContent className="p-4 text-center">
                  <Activity className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-foreground">{followupStats.total_auto_activities}</p>
                  <p className="text-xs text-text-secondary font-medium">Total Atividades</p>
                </CardContent>
              </Card>

              <Card className="border-green-500/30 bg-green-500/5">
                <CardContent className="p-4 text-center">
                  <CheckCircle className="w-6 h-6 text-green-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-foreground">{followupStats.completed_followups}</p>
                  <p className="text-xs text-text-secondary font-medium">Concluídas</p>
                </CardContent>
              </Card>

              <Card className="border-yellow-500/30 bg-yellow-500/5">
                <CardContent className="p-4 text-center">
                  <Clock className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-foreground">{followupStats.pending_followups}</p>
                  <p className="text-xs text-text-secondary font-medium">Pendentes</p>
                </CardContent>
              </Card>

              <Card className="border-red-500/30 bg-red-500/5">
                <CardContent className="p-4 text-center">
                  <AlertTriangle className="w-6 h-6 text-red-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-foreground">{followupStats.overdue_followups}</p>
                  <p className="text-xs text-muted-foreground">Atrasadas</p>
                </CardContent>
              </Card>

              <Card className="border-purple-500/30 bg-purple-500/5">
                <CardContent className="p-4 text-center">
                  <TrendingUp className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-foreground">{followupStats.pos_venda_activities}</p>
                  <p className="text-xs text-muted-foreground">Pós-Venda</p>
                </CardContent>
              </Card>

              <Card className="border-orange-500/30 bg-orange-500/5">
                <CardContent className="p-4 text-center">
                  <RefreshCw className="w-6 h-6 text-orange-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-foreground">{followupStats.recuperacao_activities}</p>
                  <p className="text-xs text-muted-foreground">Recuperação</p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Atividades de Follow-up
                  {followupStats && (
                    <Badge variant="outline" className="ml-2">
                      {followupStats.completion_rate}% conclusão
                    </Badge>
                  )}
                </div>
                <Select value={selectedFilter} onValueChange={setSelectedFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as Atividades</SelectItem>
                    <SelectItem value="auto">Geradas pelo CRM</SelectItem>
                    <SelectItem value="manual">Criadas Manualmente</SelectItem>
                    <SelectItem value="pos_venda">Pós-Venda</SelectItem>
                    <SelectItem value="recuperacao">Recuperação</SelectItem>
                    <SelectItem value="overdue">Atrasadas</SelectItem>
                    <SelectItem value="pending">Pendentes</SelectItem>
                    <SelectItem value="completed">Concluídas</SelectItem>
                  </SelectContent>
                </Select>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Carregando atividades...</p>
                </div>
              ) : filteredActivities.length === 0 ? (
                <div className="text-center py-8">
                  <Activity className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Nenhuma atividade encontrada</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredActivities.map((activity) => (
                    <div
                      key={activity.id}
                      className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            {getActivityTypeIcon(activity)}
                            <h4 className="font-medium">{activity.title}</h4>
                            {activity.auto_generated && (
                              <Badge className={getActivityBadgeColor(activity)}>
                                Gerado pelo CRM
                              </Badge>
                            )}
                            {activity.is_paused && (
                              <Badge variant="outline" className="bg-red-500/20 text-red-400">
                                Em pausa (Substituição)
                              </Badge>
                            )}
                            {activity.temporary_assigned_to && (
                              <Badge variant="outline" className="bg-purple-500/20 text-purple-400">
                                Transferida temporariamente
                              </Badge>
                            )}
                            <Badge className={getStatusBadgeColor(activity.status, activity.due_date)}>
                              {activity.status === 'concluida' ? 'Concluída' : 
                               activity.status === 'pendente' && new Date(activity.due_date) < new Date() ? 'Atrasada' : 'Pendente'}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            {activity.description}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>Prazo: {new Date(activity.due_date).toLocaleDateString('pt-PT')}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>Criada: {new Date(activity.created_at).toLocaleDateString('pt-PT')}</span>
                            </div>
                            {activity.activity_type && (
                              <Badge variant="outline" className="text-xs">
                                {activity.activity_type === 'pos_venda' ? 'Pós-Venda' : 
                                 activity.activity_type === 'recuperacao' ? 'Recuperação' : 
                                 activity.activity_type === 'followup_simulacao' ? 'Follow-up Simulação' : activity.activity_type}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Dialog open={isModalOpen && selectedActivity?.id === activity.id} onOpenChange={setIsModalOpen}>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedActivity(activity)}
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                Detalhes
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                              <DialogHeader>
                                <DialogTitle>Gerir Atividade</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <h4 className="font-medium mb-2">{selectedActivity?.title}</h4>
                                  <p className="text-sm text-muted-foreground">
                                    {selectedActivity?.description}
                                  </p>
                                </div>

                                {selectedActivity?.status === 'pendente' && (
                                  <>
                                    <div className="space-y-2">
                                      <Label>Marcar como Concluída</Label>
                                      <Textarea
                                        placeholder="Notas sobre a conclusão (opcional)..."
                                        value={completionNotes}
                                        onChange={(e) => setCompletionNotes(e.target.value)}
                                        rows={3}
                                      />
                                      <Button
                                        onClick={() => handleCompleteActivity(selectedActivity.id)}
                                        className="w-full"
                                      >
                                        <CheckCircle className="w-4 h-4 mr-2" />
                                        Marcar como Concluída
                                      </Button>
                                    </div>

                                    <div className="space-y-2">
                                      <Label>Reagendar</Label>
                                      <Input
                                        type="date"
                                        value={newDueDate}
                                        onChange={(e) => setNewDueDate(e.target.value)}
                                        min={new Date().toISOString().split('T')[0]}
                                      />
                                      <Button
                                        variant="outline"
                                        onClick={() => handleReschedule(selectedActivity.id)}
                                        className="w-full"
                                        disabled={!newDueDate}
                                      >
                                        <Edit className="w-4 h-4 mr-2" />
                                        Reagendar
                                      </Button>
                                    </div>
                                  </>
                                )}
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* KAM Performance Section - Only for Coordination */}
          {['coordenacao', 'direcao'].includes(profile?.role || '') && kamPerformance.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Performance de KAMs - Follow-ups
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {kamPerformance.map((kam) => (
                    <div key={kam.kam_id} className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <h4 className="font-medium">{kam.kam_name}</h4>
                        <p className="text-sm text-muted-foreground">
                          {kam.completed_activities}/{kam.total_auto_activities} atividades concluídas
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge 
                          variant={kam.completion_rate >= 80 ? 'default' : kam.completion_rate >= 60 ? 'secondary' : 'destructive'}
                        >
                          {kam.completion_rate}%
                        </Badge>
                        {kam.overdue_activities > 0 && (
                          <p className="text-xs text-red-500 mt-1">
                            {kam.overdue_activities} atrasadas
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="simulations" className="space-y-4">
          <SimulationFollowupsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}