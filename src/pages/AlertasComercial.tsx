import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAlerts } from "@/hooks/useAlerts";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCircle, Clock, ExternalLink, AlertTriangle, CheckCheck } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Skeleton } from "@/components/ui/skeleton";
import { usePerformanceMonitor } from "@/hooks/usePerformanceMonitor";

export default function AlertasComercial() {
  usePerformanceMonitor('Alertas & Notificações');
  const navigate = useNavigate();
  const { 
    summary, 
    tasks, 
    notifications, 
    isLoading, 
    completeTask, 
    markAsRead,
    isCompleting,
    isMarkingRead 
  } = useAlerts();

  const getStateBadge = (estado: string) => {
    const variants = {
      ativo: { variant: 'outline' as const, label: 'Pendente', color: 'text-text-secondary' },
      resolvido: { variant: 'default' as const, label: 'Concluída', color: 'text-green-600' },
      escalado: { variant: 'destructive' as const, label: 'Escalado', color: 'text-red-600' },
      ignorado: { variant: 'secondary' as const, label: 'Ignorado', color: 'text-gray-600' },
    };
    
    return variants[estado as keyof typeof variants] || variants.ativo;
  };

  const formatDueDate = (dueAt: string | null) => {
    if (!dueAt) return null;
    const date = new Date(dueAt);
    const now = new Date();
    const diffHours = (date.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    if (diffHours < 0) {
      return <span className="text-red-600 font-medium">Vencida</span>;
    } else if (diffHours < 24) {
      return <span className="text-amber-600 font-medium">Vence hoje</span>;
    } else if (diffHours < 72) {
      return <span className="text-blue-600 font-medium">Vence em breve</span>;
    }
    
    return format(date, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <Skeleton className="h-12 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-text-primary">Alertas & Tarefas</h1>
            <p className="text-text-secondary font-medium mt-1">
              Gerencie suas tarefas e notificações
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-blue-500/30 bg-blue-500/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-text-primary">
                <Clock className="h-5 w-5 text-blue-500" />
                Pendentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-text-primary">{summary?.pendentes || 0}</div>
              <p className="text-sm text-text-secondary font-medium mt-1">
                Tarefas a fazer
              </p>
            </CardContent>
          </Card>

          <Card className="border-red-500/30 bg-red-500/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-text-primary">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                Vencidas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-text-primary">{summary?.vencidas || 0}</div>
              <p className="text-sm text-text-secondary font-medium mt-1">
                Requerem atenção urgente
              </p>
            </CardContent>
          </Card>

          <Card className="border-amber-500/30 bg-amber-500/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-text-primary">
                <Clock className="h-5 w-5 text-amber-500" />
                A Vencer
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-text-primary">{summary?.a_vencer || 0}</div>
              <p className="text-sm text-text-secondary font-medium mt-1">
                Próximas 72 horas
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="tasks" className="w-full">
          <TabsList className="grid w-full grid-cols-1 max-w-md">
            <TabsTrigger value="tasks" className="gap-2">
              <CheckCircle className="h-4 w-4" />
              As Minhas Tarefas
            </TabsTrigger>
          </TabsList>

          {/* Tasks Tab */}
          <TabsContent value="tasks" className="space-y-4 mt-6">
            {tasks.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CheckCircle className="h-16 w-16 mx-auto text-green-500 mb-4" />
                  <h3 className="text-xl font-bold text-text-primary mb-2">
                    Sem tarefas pendentes! 🎉
                  </h3>
                  <p className="text-text-secondary font-medium">
                    Parabéns, está tudo em dia!
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {(tasks ?? []).map((task) => {
                  const stateBadge = getStateBadge(task.estado);
                  
                  return (
                    <Card key={task.id} className="transition-all duration-200 hover:shadow-lg">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-lg font-bold text-text-primary">
                                {task.titulo}
                              </h3>
                              <Badge variant={stateBadge.variant} className="font-medium">
                                {stateBadge.label}
                              </Badge>
                            </div>
                            
                            {task.mensagem && (
                              <p className="text-text-secondary font-medium mb-3">
                                {task.mensagem}
                              </p>
                            )}

                            <div className="flex items-center gap-4 text-sm text-text-tertiary font-medium">
                              <div className="text-xs">
                                Criado em {format(new Date(task.criado_em), "dd/MM/yyyy", { locale: ptBR })}
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            {task.estado !== 'resolvido' && (
                              <Button
                                size="sm"
                                onClick={() => completeTask(task.id)}
                                disabled={isCompleting}
                                className="gap-2"
                              >
                                <CheckCheck className="h-4 w-4" />
                                Concluir
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Notifications Tab - keeping for backward compatibility */}
          <TabsContent value="notifications" className="space-y-4 mt-6">
            {notifications.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Bell className="h-16 w-16 mx-auto text-blue-500 mb-4" />
                  <h3 className="text-xl font-bold text-text-primary mb-2">
                    Sem notificações
                  </h3>
                  <p className="text-text-secondary font-medium">
                    Você está em dia com todas as notificações!
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-6">
                  <div className="space-y-4">
                    {(notifications ?? []).map((notification) => (
                      <div 
                        key={notification.id}
                        className={`flex items-start gap-4 p-4 rounded-lg border transition-all ${
                          notification.estado === 'resolvido'
                            ? 'bg-surface-1/50 border-border-muted opacity-60' 
                            : 'bg-surface-2 border-border-muted'
                        }`}
                      >
                        <div className="flex-shrink-0">
                          <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                            notification.estado === 'resolvido' ? 'bg-surface-1' : 'bg-primary/10'
                          }`}>
                            <Bell className={`h-5 w-5 ${
                              notification.estado === 'resolvido' ? 'text-text-tertiary' : 'text-primary'
                            }`} />
                          </div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-bold text-text-primary">
                              {notification.titulo}
                            </p>
                            {notification.estado === 'ativo' && (
                              <span className="h-2 w-2 rounded-full bg-primary" />
                            )}
                          </div>
                          
                          {notification.mensagem && (
                            <p className="text-text-secondary font-medium text-sm mb-2">
                              {notification.mensagem}
                            </p>
                          )}

                          <p className="text-xs text-text-tertiary font-medium">
                            {format(new Date(notification.criado_em), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                          </p>
                        </div>

                        {notification.estado === 'ativo' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => markAsRead(notification.id)}
                            disabled={isMarkingRead}
                            className="gap-2"
                          >
                            <CheckCheck className="h-4 w-4" />
                            Marcar como lida
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
