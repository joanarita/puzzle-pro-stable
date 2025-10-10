import { useState } from "react";
import { useCoordinationAlerts, AlertDetail } from "@/hooks/useCoordinationAlerts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertTriangle, CheckCircle2, Bell, Eye, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const priorityColors = {
  baixa: 'bg-blue-500/10 text-blue-500',
  media: 'bg-yellow-500/10 text-yellow-500',
  alta: 'bg-orange-500/10 text-orange-500',
  critica: 'bg-red-500/10 text-red-500',
};

export default function AlertasCoordenacao() {
  const [selectedStore, setSelectedStore] = useState<string | undefined>();
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [selectedTitle, setSelectedTitle] = useState<string>("");
  const [alertDetails, setAlertDetails] = useState<AlertDetail[]>([]);
  const [notifyTitle, setNotifyTitle] = useState("");
  const [notifyMessage, setNotifyMessage] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");

  const {
    summary,
    aggregates,
    isLoading,
    fetchDetailsByTitle,
    resolveByTitle,
    notifyCollaborator,
    isResolving,
    isNotifying,
  } = useCoordinationAlerts(selectedStore);

  const handleViewDetails = async (titulo: string) => {
    setSelectedTitle(titulo);
    const details = await fetchDetailsByTitle(titulo);
    setAlertDetails(details);
    setDetailsOpen(true);
  };

  const handleResolveByTitle = () => {
    resolveByTitle(selectedTitle);
    setDetailsOpen(false);
  };

  const handleNotify = (userId: string) => {
    setSelectedUserId(userId);
    setNotifyTitle("");
    setNotifyMessage("");
    setNotifyOpen(true);
  };

  const handleSendNotification = () => {
    if (selectedUserId && notifyTitle && notifyMessage) {
      notifyCollaborator({
        userId: selectedUserId,
        titulo: notifyTitle,
        mensagem: notifyMessage
      });
      setNotifyOpen(false);
    }
  };

  const filteredAggregates = (aggregates ?? []).filter(agg => {
    if (priorityFilter === "all") return true;
    return agg.prioridade === priorityFilter;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-text-primary">Alertas da Equipa</h1>
            <p className="text-text-secondary font-medium mt-1">
              Gerencie alertas e notificações da equipa
            </p>
          </div>
          
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Prioridade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="baixa">Baixa</SelectItem>
              <SelectItem value="media">Média</SelectItem>
              <SelectItem value="alta">Alta</SelectItem>
              <SelectItem value="critica">Crítica</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {isLoading ? (
            <>
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
            </>
          ) : (
            <>
              <Card className="border-amber-500/30 bg-amber-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-text-primary">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                    Alertas da Equipa
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-text-primary">{summary?.alertas_equipa || 0}</div>
                  <p className="text-sm text-text-secondary font-medium mt-1">Alertas ativos</p>
                </CardContent>
              </Card>

              <Card className="border-red-500/30 bg-red-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-text-primary">
                    <CheckCircle2 className="h-5 w-5 text-red-500" />
                    Tarefas Vencidas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-text-primary">{summary?.tarefas_vencidas || 0}</div>
                  <p className="text-sm text-text-secondary font-medium mt-1">Requerem atenção</p>
                </CardContent>
              </Card>

              <Card className="border-blue-500/30 bg-blue-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-text-primary">
                    <Users className="h-5 w-5 text-blue-500" />
                    Colaboradores em Alerta
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-text-primary">{summary?.colaboradores_alerta || 0}</div>
                  <p className="text-sm text-text-secondary font-medium mt-1">Com alertas críticos</p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Aggregated Alerts */}
        <Card>
          <CardHeader>
            <CardTitle>Alertas Agregados por Tipo</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-24" />
                ))}
              </div>
            ) : filteredAggregates.length === 0 ? (
              <div className="text-center py-12 text-text-secondary">
                <AlertTriangle className="mx-auto h-12 w-12 mb-4 opacity-50" />
                <p className="font-medium">Nenhum alerta encontrado</p>
              </div>
            ) : (
              <div className="space-y-4">
                {(filteredAggregates ?? []).map((agg, index) => (
                  <div
                    key={`${agg.titulo}-${index}`}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-surface-2 transition-colors"
                  >
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-3">
                        <h3 className="font-bold text-text-primary">{agg.titulo}</h3>
                        <Badge className={priorityColors[agg.prioridade]}>
                          {agg.prioridade.toUpperCase()}
                        </Badge>
                        <Badge variant="outline" className="font-medium">
                          {agg.total} {agg.total === 1 ? 'alerta' : 'alertas'}
                        </Badge>
                      </div>
                      <p className="text-sm text-text-secondary font-medium">
                        Exemplo: {agg.exemplo}
                      </p>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetails(agg.titulo)}
                        className="gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        Ver Detalhes
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => resolveByTitle(agg.titulo)}
                        disabled={isResolving}
                        className="gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Marcar como Visto
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Details Dialog */}
        <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedTitle}</DialogTitle>
              <DialogDescription>
                {alertDetails.length} {alertDetails.length === 1 ? 'alerta' : 'alertas'} encontrados
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 mt-4">
              {(alertDetails ?? []).map((alert) => (
                <div key={alert.id} className="p-4 border rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge className={priorityColors[alert.prioridade]}>
                        {alert.prioridade}
                      </Badge>
                      <Badge variant="outline">
                        {alert.tipo}
                      </Badge>
                    </div>
                    <span className="text-sm text-text-tertiary font-medium">
                      {format(new Date(alert.criado_em), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </span>
                  </div>
                  
                  {alert.mensagem && (
                    <p className="text-sm text-text-secondary font-medium">{alert.mensagem}</p>
                  )}
                  
                  <div className="flex gap-2 pt-2">
                    {alert.utilizador_destino && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleNotify(alert.utilizador_destino!)}
                        className="gap-2"
                      >
                        <Bell className="w-4 h-4" />
                        Notificar Colaborador
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="flex gap-2 justify-end pt-4 border-t">
              <Button variant="outline" onClick={() => setDetailsOpen(false)}>
                Fechar
              </Button>
              <Button onClick={handleResolveByTitle} disabled={isResolving} className="gap-2">
                <Eye className="w-4 h-4" />
                Marcar Todos como Vistos
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Notify Dialog */}
        <Dialog open={notifyOpen} onOpenChange={setNotifyOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Notificar Colaborador</DialogTitle>
              <DialogDescription>
                Envie uma notificação personalizada para o colaborador
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 mt-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Título</label>
                <Input
                  value={notifyTitle}
                  onChange={(e) => setNotifyTitle(e.target.value)}
                  placeholder="Título da notificação"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Mensagem</label>
                <Textarea
                  value={notifyMessage}
                  onChange={(e) => setNotifyMessage(e.target.value)}
                  placeholder="Escreva a mensagem..."
                  rows={4}
                />
              </div>
            </div>
            
            <div className="flex gap-2 justify-end pt-4">
              <Button variant="outline" onClick={() => setNotifyOpen(false)}>
                Cancelar
              </Button>
              <Button
                onClick={handleSendNotification}
                disabled={!notifyTitle || !notifyMessage || isNotifying}
                className="gap-2"
              >
                <Bell className="w-4 h-4" />
                Enviar Notificação
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
