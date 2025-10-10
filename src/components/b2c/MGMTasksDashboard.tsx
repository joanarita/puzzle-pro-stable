import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Clock, AlertCircle, Phone, Users, Target, RotateCcw } from 'lucide-react';
import { MGMTask } from '@/hooks/useRedeMGM';
import { format, isPast, isToday, isTomorrow } from 'date-fns';
import { pt } from 'date-fns/locale';

interface MGMTasksDashboardProps {
  tasks: MGMTask[];
  onCompleteTask: (taskId: string) => void;
  onRefresh: () => void;
}

export default function MGMTasksDashboard({ tasks, onCompleteTask, onRefresh }: MGMTasksDashboardProps) {
  const pendingTasks = tasks.filter(t => t.estado === 'pendente');
  const completedTasks = tasks.filter(t => t.estado === 'concluida');
  const expiredTasks = tasks.filter(t => t.estado === 'expirada');

  const overdueTasks = pendingTasks.filter(t => isPast(new Date(t.prazo)));
  const todayTasks = pendingTasks.filter(t => isToday(new Date(t.prazo)));
  const tomorrowTasks = pendingTasks.filter(t => isTomorrow(new Date(t.prazo)));

  const getTaskIcon = (tipo: string) => {
    switch (tipo) {
      case 'contactar_mgm': return <Phone className="w-4 h-4" />;
      case 'expansao_rede': return <Users className="w-4 h-4" />;
      case 'follow_up_perda': return <Target className="w-4 h-4" />;
      case 'reativacao': return <RotateCcw className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getTaskTypeLabel = (tipo: string) => {
    switch (tipo) {
      case 'contactar_mgm': return 'Contactar Lead';
      case 'expansao_rede': return 'Expandir Rede';
      case 'follow_up_perda': return 'Follow-up Perda';
      case 'reativacao': return 'Reativação';
      default: return tipo;
    }
  };

  const getPriorityBadge = (prazo: string) => {
    const deadline = new Date(prazo);
    if (isPast(deadline)) {
      return <Badge variant="destructive" className="gap-1"><AlertCircle className="w-3 h-3" />Atrasada</Badge>;
    }
    if (isToday(deadline)) {
      return <Badge className="gap-1" style={{ backgroundColor: 'hsl(var(--warning))' }}><Clock className="w-3 h-3" />Hoje</Badge>;
    }
    if (isTomorrow(deadline)) {
      return <Badge variant="secondary" className="gap-1"><Clock className="w-3 h-3" />Amanhã</Badge>;
    }
    return <Badge variant="outline">{format(deadline, 'dd MMM', { locale: pt })}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>Pendentes</p>
              <p className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>{pendingTasks.length}</p>
            </div>
            <Clock className="w-8 h-8" style={{ color: 'hsl(var(--primary))' }} />
          </div>
        </Card>

        <Card className="p-4" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>Atrasadas</p>
              <p className="text-2xl font-bold text-destructive">{overdueTasks.length}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-destructive" />
          </div>
        </Card>

        <Card className="p-4" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>Concluídas</p>
              <p className="text-2xl font-bold" style={{ color: 'hsl(var(--success))' }}>{completedTasks.length}</p>
            </div>
            <CheckCircle2 className="w-8 h-8" style={{ color: 'hsl(var(--success))' }} />
          </div>
        </Card>

        <Card className="p-4" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>Expiradas</p>
              <p className="text-2xl font-bold" style={{ color: 'hsl(var(--muted-foreground))' }}>{expiredTasks.length}</p>
            </div>
            <Clock className="w-8 h-8" style={{ color: 'hsl(var(--muted-foreground))' }} />
          </div>
        </Card>
      </div>

      {/* Priority Tasks */}
      {overdueTasks.length > 0 && (
        <Card className="p-6" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--destructive))' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold" style={{ color: 'hsl(var(--foreground))' }}>
              🚨 Tarefas Atrasadas
            </h3>
            <Button variant="outline" size="sm" onClick={onRefresh}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Atualizar
            </Button>
          </div>
          <div className="space-y-3">
            {overdueTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between p-4 rounded-lg"
                style={{ backgroundColor: 'hsl(var(--muted))' }}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {getTaskIcon(task.tipo)}
                    <span className="font-medium" style={{ color: 'hsl(var(--foreground))' }}>{task.titulo}</span>
                    {getPriorityBadge(task.prazo)}
                  </div>
                  <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>{task.descricao}</p>
                  <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    Prazo: {format(new Date(task.prazo), "dd/MM/yyyy 'às' HH:mm", { locale: pt })}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => onCompleteTask(task.id)}
                  style={{ background: 'var(--gradient-primary)' }}
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Concluir
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Today's Tasks */}
      {todayTasks.length > 0 && (
        <Card className="p-6" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <h3 className="text-lg font-semibold mb-4" style={{ color: 'hsl(var(--foreground))' }}>
            📅 Tarefas de Hoje
          </h3>
          <div className="space-y-3">
            {todayTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between p-4 rounded-lg"
                style={{ backgroundColor: 'hsl(var(--muted))' }}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {getTaskIcon(task.tipo)}
                    <span className="font-medium" style={{ color: 'hsl(var(--foreground))' }}>{task.titulo}</span>
                    <Badge variant="outline">{getTaskTypeLabel(task.tipo)}</Badge>
                  </div>
                  <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>{task.descricao}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onCompleteTask(task.id)}
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Concluir
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Upcoming Tasks */}
      {(pendingTasks.length > overdueTasks.length + todayTasks.length) && (
        <Card className="p-6" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <h3 className="text-lg font-semibold mb-4" style={{ color: 'hsl(var(--foreground))' }}>
            📋 Próximas Tarefas
          </h3>
          <div className="space-y-3">
            {pendingTasks
              .filter(t => !isPast(new Date(t.prazo)) && !isToday(new Date(t.prazo)))
              .slice(0, 5)
              .map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between p-4 rounded-lg"
                  style={{ backgroundColor: 'hsl(var(--muted))' }}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {getTaskIcon(task.tipo)}
                      <span className="font-medium" style={{ color: 'hsl(var(--foreground))' }}>{task.titulo}</span>
                      {getPriorityBadge(task.prazo)}
                    </div>
                    <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>{task.descricao}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onCompleteTask(task.id)}
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Concluir
                  </Button>
                </div>
              ))}
          </div>
        </Card>
      )}

      {pendingTasks.length === 0 && (
        <Card className="p-12 text-center" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'hsl(var(--success))' }} />
          <h3 className="text-lg font-semibold mb-2" style={{ color: 'hsl(var(--foreground))' }}>
            Todas as tarefas concluídas! 🎉
          </h3>
          <p style={{ color: 'hsl(var(--muted-foreground))' }}>
            Não tens tarefas pendentes no momento.
          </p>
        </Card>
      )}
    </div>
  );
}
