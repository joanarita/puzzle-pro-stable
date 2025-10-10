import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TaskCompletionModal } from './TaskCompletionModal';
import { useB2CModule } from '@/hooks/useB2CModule';
import { 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  Phone, 
  Target,
  Calendar
} from 'lucide-react';

export const TarefasComerciais = () => {
  const { tarefas, completarTarefaComResultado, loading } = useB2CModule();
  const [selectedTask, setSelectedTask] = useState<{id: string, title: string} | null>(null);

  const handleCompletarTarefa = (tarefaId: string, tarefaTitle: string) => {
    setSelectedTask({ id: tarefaId, title: tarefaTitle });
  };

  const handleTaskCompletion = async (success: boolean) => {
    if (!selectedTask) return;
    await completarTarefaComResultado(selectedTask.id, success);
    setSelectedTask(null);
  };

  const isVencida = (prazo: string) => new Date(prazo) < new Date();

  const getTarefaIcon = (tipo: string) => {
    switch (tipo) {
      case 'contactar_mgm':
        return <Phone className="w-4 h-4 text-yellow-400" />;
      case 'seguimento_contrato':
        return <Target className="w-4 h-4 text-blue-400" />;
      default:
        return <Clock className="w-4 h-4 text-text-secondary" />;
    }
  };

  const tarefasPendentes = tarefas.filter(t => t.estado === 'pendente');
  const tarefasVencidas = tarefasPendentes.filter(t => isVencida(t.prazo));
  const tarefasAtivas = tarefasPendentes.filter(t => !isVencida(t.prazo));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-text-primary mb-2">Tarefas Comerciais</h2>
        <p className="text-text-secondary">Acompanha as tuas ações pendentes</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border border-red-500/30 bg-red-500/10 backdrop-blur-sm">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <AlertCircle className="w-5 h-5 text-red-400" />
            </div>
            <p className="text-2xl font-bold text-white">{tarefasVencidas.length}</p>
            <p className="text-sm text-red-300">Vencidas</p>
          </CardContent>
        </Card>

        <Card className="border border-yellow-500/30 bg-yellow-500/10 backdrop-blur-sm">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <Clock className="w-5 h-5 text-yellow-400" />
            </div>
            <p className="text-2xl font-bold text-white">{tarefasAtivas.length}</p>
            <p className="text-sm text-yellow-300">Ativas</p>
          </CardContent>
        </Card>

        <Card className="border border-cyan-500/30 bg-cyan-500/10 backdrop-blur-sm">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <Target className="w-5 h-5 text-cyan-400" />
            </div>
            <p className="text-2xl font-bold text-white">{tarefas.length}</p>
            <p className="text-sm text-cyan-300">Total</p>
          </CardContent>
        </Card>
      </div>

      {/* Tarefas List */}
      <div className="space-y-4">
        {tarefas.length === 0 ? (
          <Card className="border border-border-muted bg-surface-1/40 backdrop-blur-sm">
            <CardContent className="p-8 text-center">
              <CheckCircle className="w-16 h-16 text-text-tertiary mx-auto mb-4" />
              <p className="text-text-primary text-lg">Não tens tarefas pendentes!</p>
              <p className="text-text-secondary">Excelente trabalho.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Vencidas primeiro */}
            {tarefasVencidas.map((tarefa) => (
              <Card 
                key={tarefa.id}
                className="border border-red-500/30 bg-red-500/10 backdrop-blur-sm"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-white">
                      {getTarefaIcon(tarefa.tipo)}
                      {tarefa.titulo}
                    </CardTitle>
                    <Badge variant="destructive" className="flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      Vencida
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {tarefa.descricao && (
                    <p className="text-gray-300 mb-3">{tarefa.descricao}</p>
                  )}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-red-300 text-sm">
                      <Calendar className="w-4 h-4" />
                      Venceu: {new Date(tarefa.prazo).toLocaleString('pt-PT')}
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleCompletarTarefa(tarefa.id, tarefa.titulo)}
                      className="bg-red-500 hover:bg-red-600 text-white"
                    >
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Concluir
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Ativas */}
            {tarefasAtivas.map((tarefa) => (
              <Card 
                key={tarefa.id}
                className="border border-yellow-500/30 bg-yellow-500/10 backdrop-blur-sm"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-white">
                      {getTarefaIcon(tarefa.tipo)}
                      {tarefa.titulo}
                    </CardTitle>
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Pendente
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {tarefa.descricao && (
                    <p className="text-gray-300 mb-3">{tarefa.descricao}</p>
                  )}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-yellow-300 text-sm">
                      <Calendar className="w-4 h-4" />
                      Prazo: {new Date(tarefa.prazo).toLocaleString('pt-PT')}
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleCompletarTarefa(tarefa.id, tarefa.titulo)}
                      className="bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/30"
                    >
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Concluir
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>

      {/* Task Completion Modal */}
      <TaskCompletionModal
        isOpen={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        onComplete={handleTaskCompletion}
        taskTitle={selectedTask?.title || ''}
        loading={loading}
      />
    </div>
  );
};