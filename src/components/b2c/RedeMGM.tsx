import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useRedeMGM, MGMContact } from '@/hooks/useRedeMGM';
import { Network, List, Users, CheckCircle2, Clock, AlertCircle, ListTodo, Sparkles, Kanban } from 'lucide-react';
import RedeMGMHierarchy from './RedeMGMHierarchy';
import MGMContactsList from './MGMContactsList';
import AddMGMContactDialog from './AddMGMContactDialog';
import EditMGMContactModal from './EditMGMContactModal';
import MGMTasksDashboard from './MGMTasksDashboard';
import ComercialMGMAIInsightsPanel from './ComercialMGMAIInsightsPanel';
import { MGMPipelineKanban } from './MGMPipelineKanban';
import { DailyGoalsAlert } from './DailyGoalsAlert';
import { Skeleton } from '@/components/ui/skeleton';

export const RedeMGM = () => {
  const { contacts, tasks, stats, loading, buildTree, completeTask, refresh } = useRedeMGM();
  const [selectedContact, setSelectedContact] = useState<MGMContact | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const tree = buildTree(contacts);

  const handleEditContact = (contact: MGMContact) => {
    setSelectedContact(contact);
    setEditModalOpen(true);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold" style={{
            background: 'var(--gradient-primary)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Rede MGM - Motor de Produção
          </h2>
          <p className="mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
            Sistema completo de gestão de rede MGM com metas diárias obrigatórias
          </p>
        </div>
        <AddMGMContactDialog contacts={contacts} />
      </div>

      {/* Daily Goals Alert */}
      <DailyGoalsAlert />

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
                Total Contactos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
                {stats.total_contactos}
              </div>
              <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                {stats.raizes} raízes principais
              </p>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                Convertidos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
                {stats.convertidos}
              </div>
              <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                {stats.total_contactos > 0 ? Math.round((stats.convertidos / stats.total_contactos) * 100) : 0}% taxa de conversão
              </p>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-blue-500" />
                Em Contacto
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
                {stats.em_contacto}
              </div>
              <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Em progresso
              </p>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="w-4 h-4 text-yellow-500" />
                Não Contactados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
                {stats.nao_contactados}
              </div>
              <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Aguardam contacto
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Origin Distribution */}
      {stats && (stats.origem_mgm > 0 || stats.origem_social > 0 || stats.origem_contrato > 0) && (
        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <CardHeader>
            <CardTitle className="text-sm font-medium" style={{ color: 'hsl(var(--foreground))' }}>
              Distribuição por Origem
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
                  {stats.origem_mgm}
                </div>
                <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>MGM</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
                  {stats.origem_social}
                </div>
                <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>Social</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
                  {stats.origem_contrato}
                </div>
                <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>Contrato</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs for Pipeline, List, Hierarchy, and Tasks View */}
      <Tabs defaultValue="pipeline" className="space-y-4">
        <TabsList className="grid w-full grid-cols-6 max-w-5xl">
          <TabsTrigger value="pipeline" className="flex items-center gap-2">
            <Kanban className="w-4 h-4" />
            Pipeline
          </TabsTrigger>
          <TabsTrigger value="visao-geral" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Visão Geral
          </TabsTrigger>
          <TabsTrigger value="insights-ia" className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Insights IA
          </TabsTrigger>
          <TabsTrigger value="tarefas" className="flex items-center gap-2">
            <ListTodo className="w-4 h-4" />
            Tarefas ({tasks.filter(t => t.estado === 'pendente').length})
          </TabsTrigger>
          <TabsTrigger value="lista" className="flex items-center gap-2">
            <List className="w-4 h-4" />
            Lista
          </TabsTrigger>
          <TabsTrigger value="arvore" className="flex items-center gap-2">
            <Network className="w-4 h-4" />
            Árvore
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pipeline" className="space-y-4">
          <MGMPipelineKanban
            contacts={contacts}
            onContactClick={handleEditContact}
          />
        </TabsContent>

        <TabsContent value="visao-geral" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
              <CardHeader>
                <CardTitle style={{ color: 'hsl(var(--foreground))' }}>Resumo da Rede</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span style={{ color: 'hsl(var(--muted-foreground))' }}>Total Contactos:</span>
                  <span className="font-bold" style={{ color: 'hsl(var(--foreground))' }}>{stats?.total_contactos || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'hsl(var(--muted-foreground))' }}>Convertidos:</span>
                  <span className="font-bold text-green-500">{stats?.convertidos || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'hsl(var(--muted-foreground))' }}>Taxa de Conversão:</span>
                  <span className="font-bold" style={{ color: 'hsl(var(--primary))' }}>
                    {stats?.taxa_conversao || 0}%
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
              <CardHeader>
                <CardTitle style={{ color: 'hsl(var(--foreground))' }}>Tarefas MGM</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span style={{ color: 'hsl(var(--muted-foreground))' }}>Pendentes:</span>
                  <span className="font-bold" style={{ color: 'hsl(var(--warning))' }}>{stats?.tarefas_pendentes || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'hsl(var(--muted-foreground))' }}>Concluídas:</span>
                  <span className="font-bold text-green-500">{stats?.tarefas_concluidas || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'hsl(var(--muted-foreground))' }}>Expiradas:</span>
                  <span className="font-bold" style={{ color: 'hsl(var(--muted-foreground))' }}>{stats?.tarefas_expiradas || 0}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="insights-ia" className="space-y-4">
          <ComercialMGMAIInsightsPanel />
        </TabsContent>

        <TabsContent value="tarefas" className="space-y-4">
          <MGMTasksDashboard
            tasks={tasks}
            onCompleteTask={completeTask}
            onRefresh={refresh}
          />
        </TabsContent>

        <TabsContent value="lista" className="space-y-4">
          <MGMContactsList
            contacts={contacts}
            onContactClick={handleEditContact}
          />
        </TabsContent>

        <TabsContent value="arvore" className="space-y-4">
          <RedeMGMHierarchy
            tree={tree}
            onContactClick={handleEditContact}
          />
        </TabsContent>
      </Tabs>

      <EditMGMContactModal
        contact={selectedContact}
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        onSuccess={refresh}
      />
    </div>
  );
};

export default RedeMGM;
