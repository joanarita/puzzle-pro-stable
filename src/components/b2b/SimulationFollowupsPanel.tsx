import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSimulationFollowups, SimulationWithFollowup } from '@/hooks/useSimulationFollowups';
import { 
  Calculator, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Calendar,
  TrendingUp,
  AlertTriangle,
  ExternalLink,
  Target,
  Activity
} from 'lucide-react';
import { format } from 'date-fns';
import { pt } from 'date-fns/locale';

export const SimulationFollowupsPanel = () => {
  const { 
    simulations, 
    stats, 
    loading, 
    updateSimulationStatus,
    rescheduleFollowup,
    completeFollowup
  } = useSimulationFollowups();
  
  const [selectedSimulation, setSelectedSimulation] = useState<SimulationWithFollowup | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'guardada':
        return <Badge variant="secondary" className="bg-blue-500/20 text-blue-400">Guardada</Badge>;
      case 'convertida':
        return <Badge variant="secondary" className="bg-green-500/20 text-green-400">Convertida</Badge>;
      case 'descartada':
        return <Badge variant="secondary" className="bg-gray-500/20 text-text-secondary">Descartada</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getFollowupStatusBadge = (activity: any) => {
    if (!activity) return null;
    
    const isOverdue = new Date(activity.due_date) < new Date() && activity.status === 'pendente';
    
    if (activity.status === 'concluida') {
      return <Badge variant="secondary" className="bg-green-500/20 text-green-400">Concluído</Badge>;
    } else if (isOverdue) {
      return <Badge variant="destructive">Vencido</Badge>;
    } else {
      return <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-400">Pendente</Badge>;
    }
  };

  const filteredSimulations = simulations.filter(sim => {
    switch (activeTab) {
      case 'with-followup':
        return sim.followup_activity_id;
      case 'pending':
        return sim.followup_activity?.status === 'pendente';
      case 'converted':
        return sim.status === 'convertida';
      case 'guardadas':
        return sim.status === 'guardada';
      default:
        return true;
    }
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Carregando simulações...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border border-border bg-card">
            <CardContent className="p-4 text-center">
              <Calculator className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{stats.total_simulations}</p>
              <p className="text-sm text-muted-foreground">Total Simulações</p>
            </CardContent>
          </Card>

          <Card className="border border-border bg-card">
            <CardContent className="p-4 text-center">
              <Activity className="w-8 h-8 text-orange-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{stats.pending_followups}</p>
              <p className="text-sm text-muted-foreground">Follow-ups Pendentes</p>
            </CardContent>
          </Card>

          <Card className="border border-border bg-card">
            <CardContent className="p-4 text-center">
              <Target className="w-8 h-8 text-green-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{stats.convertidas}</p>
              <p className="text-sm text-muted-foreground">Convertidas</p>
            </CardContent>
          </Card>

          <Card className="border border-border bg-card">
            <CardContent className="p-4 text-center">
              <TrendingUp className="w-8 h-8 text-purple-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{stats.conversion_rate}%</p>
              <p className="text-sm text-muted-foreground">Taxa Conversão</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs for filtering */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5 bg-muted border border-border">
          <TabsTrigger value="all">Todas</TabsTrigger>
          <TabsTrigger value="with-followup">Com Follow-up</TabsTrigger>
          <TabsTrigger value="pending">Pendentes</TabsTrigger>
          <TabsTrigger value="converted">Convertidas</TabsTrigger>
          <TabsTrigger value="guardadas">Guardadas</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4">
          {filteredSimulations.length === 0 ? (
            <Card className="border border-border bg-card">
              <CardContent className="p-8 text-center">
                <Calculator className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground text-lg">Nenhuma simulação encontrada</p>
                <p className="text-muted-foreground">Crie simulações no Simulador B2B para gerar follow-ups automáticos.</p>
              </CardContent>
            </Card>
          ) : (
            filteredSimulations.map((simulation) => (
              <Card key={simulation.id} className="border border-border bg-card">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-foreground font-semibold flex items-center gap-2">
                        <Calculator className="w-4 h-4" />
                        Simulação - {simulation.cma_kwh.toLocaleString()} kWh
                        {simulation.followup_activity && (
                          <Badge variant="secondary" className="bg-orange-500/20 text-orange-400 text-xs">
                            Gerado pelo Simulador
                          </Badge>
                        )}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <p className="text-muted-foreground text-sm">
                          Criada em {format(new Date(simulation.created_at), 'dd/MM/yyyy HH:mm', { locale: pt })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(simulation.status)}
                      {simulation.followup_activity && getFollowupStatusBadge(simulation.followup_activity)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div className="text-center p-3 bg-blue-500/10 rounded border border-blue-500/20">
                      <p className="text-xl font-bold text-foreground">{simulation.consumo_mensal_kwh}</p>
                      <p className="text-xs text-muted-foreground">kWh/mês</p>
                    </div>
                    <div className="text-center p-3 bg-purple-500/10 rounded border border-purple-500/20">
                      <p className="text-xl font-bold text-foreground">{simulation.duracao_meses}</p>
                      <p className="text-xs text-muted-foreground">meses</p>
                    </div>
                    <div className="text-center p-3 bg-green-500/10 rounded border border-green-500/20">
                      <p className="text-xl font-bold text-foreground">{simulation.cma_kwh.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">CMA kWh</p>
                    </div>
                    <div className="text-center p-3 bg-orange-500/10 rounded border border-orange-500/20">
                      <p className="text-xl font-bold text-foreground">{simulation.status}</p>
                      <p className="text-xs text-muted-foreground">Status</p>
                    </div>
                  </div>

                  {/* Follow-up Activity Details */}
                  {simulation.followup_activity && (
                    <div className="mt-4 p-4 bg-muted/50 rounded-lg border border-border">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h4 className="font-medium text-foreground">{simulation.followup_activity.title}</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            {simulation.followup_activity.description}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">Prazo:</p>
                          <p className="text-sm font-medium text-foreground">
                            {format(new Date(simulation.followup_activity.due_date), 'dd/MM/yyyy', { locale: pt })}
                          </p>
                        </div>
                      </div>

                      {simulation.followup_activity.status === 'pendente' && (
                        <div className="flex gap-2 mt-3">
                          <Button 
                            size="sm" 
                            onClick={() => completeFollowup(simulation.followup_activity!.id, true)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            Converteu em Contrato
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => completeFollowup(simulation.followup_activity!.id, false)}
                          >
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            Marcar Concluído
                          </Button>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button size="sm" variant="outline">
                                <Clock className="w-4 h-4 mr-2" />
                                Reagendar
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Reagendar Follow-up</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <Label htmlFor="new-date">Nova Data</Label>
                                  <Input
                                    id="new-date"
                                    type="date"
                                    value={rescheduleDate}
                                    onChange={(e) => setRescheduleDate(e.target.value)}
                                  />
                                </div>
                                <Button 
                                  onClick={() => {
                                    if (rescheduleDate && simulation.followup_activity) {
                                      rescheduleFollowup(simulation.followup_activity.id, rescheduleDate);
                                      setRescheduleDate('');
                                    }
                                  }}
                                  className="w-full"
                                >
                                  Reagendar
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Action buttons for simulation status */}
                  {simulation.status === 'guardada' && !simulation.followup_activity && (
                    <div className="flex gap-2 mt-4">
                      <Button 
                        size="sm" 
                        onClick={() => updateSimulationStatus(simulation.id, 'convertida')}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Marcar como Convertida
                      </Button>
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => updateSimulationStatus(simulation.id, 'descartada')}
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Descartar
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};