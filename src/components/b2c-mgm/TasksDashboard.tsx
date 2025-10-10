import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useB2CTasks } from '@/hooks/useB2CTasks';
import { CheckCircle2, Clock, AlertCircle, Phone, Users, Calendar, TrendingUp, Recycle } from 'lucide-react';
import { format } from 'date-fns';
import { pt } from 'date-fns/locale';

export const TasksDashboard = () => {
  const { overdueTasks, upcomingTasks, stats, completeTask, failTask, isCompletingTask } = useB2CTasks();

  const getTaskIcon = (tipo: string) => {
    switch (tipo) {
      case 'chamada': return <Phone className="h-4 w-4" />;
      case 'visita': return <Users className="h-4 w-4" />;
      case 'follow_up': return <TrendingUp className="h-4 w-4" />;
      case 'expansao_mgm': return <Users className="h-4 w-4" />;
      case 'reciclagem': return <Recycle className="h-4 w-4" />;
      default: return <Calendar className="h-4 w-4" />;
    }
  };

  const getTaskTypeLabel = (tipo: string) => {
    const labels: Record<string, string> = {
      chamada: 'Chamada',
      visita: 'Visita',
      follow_up: 'Follow-up',
      pos_venda: 'Pós-venda',
      expansao_mgm: 'Expansão MGM',
      reciclagem: 'Reciclagem',
    };
    return labels[tipo] || tipo;
  };

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-gradient-to-br from-red-500/10 to-red-600/10 border-red-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-500" />
              Vencidas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats?.tarefas_vencidas || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/10 border-yellow-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-500" />
              Pendentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats?.tarefas_pendentes || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500/10 to-green-600/10 border-green-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              Concluídas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats?.tarefas_concluidas || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 border-blue-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-500" />
              Taxa Conclusão
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats?.taxa_conclusao || 0}%</div>
          </CardContent>
        </Card>
      </div>

      {/* Overdue Tasks */}
      {overdueTasks && overdueTasks.length > 0 && (
        <Card className="border-red-500/50">
          <CardHeader>
            <CardTitle className="text-red-600 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Tarefas Vencidas ({overdueTasks.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {overdueTasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between p-4 bg-red-500/5 rounded-lg border border-red-500/20">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {getTaskIcon(task.tipo)}
                    <span className="font-medium">{task.descricao}</span>
                    <Badge variant="destructive" className="text-xs">{getTaskTypeLabel(task.tipo)}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {task.rede_mgm?.nome} • Venceu em {format(new Date(task.prazo), "dd/MM/yyyy 'às' HH:mm", { locale: pt })}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => completeTask({ taskId: task.id })}
                    disabled={isCompletingTask}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    Concluir
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => failTask({ taskId: task.id })}
                    disabled={isCompletingTask}
                  >
                    Falhou
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Upcoming Tasks */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Próximas Tarefas ({upcomingTasks?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {upcomingTasks && upcomingTasks.length > 0 ? (
            upcomingTasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between p-4 bg-card rounded-lg border">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {getTaskIcon(task.tipo)}
                    <span className="font-medium">{task.descricao}</span>
                    <Badge variant="outline" className="text-xs">{getTaskTypeLabel(task.tipo)}</Badge>
                    {task.auto_generated && (
                      <Badge variant="secondary" className="text-xs">Auto</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {task.rede_mgm?.nome} • {format(new Date(task.prazo), "dd/MM/yyyy 'às' HH:mm", { locale: pt })}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => completeTask({ taskId: task.id })}
                    disabled={isCompletingTask}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    Concluir
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-muted-foreground py-8">
              🎉 Não tens tarefas pendentes! Bom trabalho!
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
