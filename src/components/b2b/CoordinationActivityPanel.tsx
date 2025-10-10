import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  AlertTriangle, 
  Calendar, 
  CheckCircle, 
  Users, 
  TrendingUp,
  Bell,
  Target,
  Activity,
  Send
} from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { useActivityAlerts } from "@/hooks/useActivityAlerts";

export function CoordinationActivityPanel() {
  const { 
    allAlerts, 
    metrics, 
    isLoading, 
    sendReminder, 
    getAlertBadgeProps 
  } = useActivityAlerts();
  
  const [selectedTab, setSelectedTab] = useState("alerts");

  // Group alerts by KAM
  const alertsByKam = useMemo(() => {
    const grouped: Record<string, any[]> = {};
    
    allAlerts.forEach(alert => {
      const kamName = (alert as any).kam?.nome || 'KAM Desconhecido';
      if (!grouped[kamName]) {
        grouped[kamName] = [];
      }
      grouped[kamName].push(alert);
    });
    
    return grouped;
  }, [allAlerts]);

  // Sort alerts by priority
  const sortedAlerts = useMemo(() => {
    return [...allAlerts].sort((a, b) => {
      const priority = { 'atrasada': 3, 'expira_hoje': 2, 'a_vencer': 1 };
      return (priority[b.alert_type] || 0) - (priority[a.alert_type] || 0);
    });
  }, [allAlerts]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>🎯 Atividades Críticas - Coordenação</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-4">
            Carregando dados...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5 text-blue-600" />
          🎯 Atividades Críticas - Coordenação
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={selectedTab} onValueChange={setSelectedTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="alerts" className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Alertas ({allAlerts.length})
            </TabsTrigger>
            <TabsTrigger value="by-kam" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Por KAM
            </TabsTrigger>
            <TabsTrigger value="metrics" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Métricas
            </TabsTrigger>
          </TabsList>

          {/* All Alerts Tab */}
          <TabsContent value="alerts">
            <ScrollArea className="h-[400px]">
              <div className="space-y-3">
                {sortedAlerts.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
                    <p>Todas as atividades estão em dia! 🎉</p>
                  </div>
                ) : (
                  sortedAlerts.map((alert, index) => {
                    const badgeProps = getAlertBadgeProps(alert.alert_type);
                    const kamName = (alert as any).kam?.nome || 'KAM Desconhecido';
                    
                    return (
                      <div key={alert.id}>
                        <div className="p-3 border rounded-lg space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant={badgeProps.variant}>
                                  {badgeProps.label}
                                </Badge>
                                <span className="text-sm font-medium">{alert.activity.title}</span>
                              </div>
                              
                              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  <span>{kamName}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  <span>
                                    {format(new Date(alert.activity.due_date), 'dd/MM/yyyy', { locale: pt })}
                                  </span>
                                </div>
                                <span>{alert.activity.deal_type === 'partner' ? 'Parceiro' : 'Direto'}</span>
                              </div>
                              
                              {alert.activity.description && (
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                  {alert.activity.description}
                                </p>
                              )}
                            </div>
                            
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => sendReminder(alert.kam_id, alert.activity.title)}
                              className="gap-1"
                            >
                              <Send className="h-3 w-3" />
                              Lembrete
                            </Button>
                          </div>
                        </div>
                        
                        {index < sortedAlerts.length - 1 && <Separator className="my-2" />}
                      </div>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* By KAM Tab */}
          <TabsContent value="by-kam">
            <ScrollArea className="h-[400px]">
              <div className="space-y-4">
                {Object.keys(alertsByKam).length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <Users className="h-8 w-8 mx-auto mb-2 text-blue-500" />
                    <p>Nenhum alerta por KAM</p>
                  </div>
                ) : (
                  Object.entries(alertsByKam).map(([kamName, kamAlerts]) => (
                    <Card key={kamName} className="border-l-4 border-l-blue-500">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm">{kamName}</CardTitle>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">
                              {kamAlerts.length} alertas
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                kamAlerts.forEach(alert => 
                                  sendReminder(alert.kam_id, alert.activity.title)
                                );
                              }}
                              className="gap-1"
                            >
                              <Bell className="h-3 w-3" />
                              Notificar Todos
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="space-y-2">
                          {kamAlerts.map(alert => {
                            const badgeProps = getAlertBadgeProps(alert.alert_type);
                            return (
                              <div key={alert.id} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                                <div className="flex items-center gap-2">
                                  <Badge variant={badgeProps.variant} className="text-xs">
                                    {alert.alert_type.replace('_', ' ')}
                                  </Badge>
                                  <span className="text-sm">{alert.activity.title}</span>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  {format(new Date(alert.activity.due_date), 'dd/MM', { locale: pt })}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Metrics Tab */}
          <TabsContent value="metrics">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <Activity className="h-5 w-5 text-blue-600" />
                      <span className="text-sm font-medium">Total Atividades</span>
                    </div>
                    <p className="text-2xl font-bold mt-1">{metrics?.total_activities || 0}</p>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="text-sm font-medium">Taxa de Conclusão</span>
                    </div>
                    <p className="text-2xl font-bold mt-1 text-green-600">
                      {metrics?.completion_rate || 0}%
                    </p>
                  </CardContent>
                </Card>
              </div>
              
              <div className="space-y-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-red-600" />
                      <span className="text-sm font-medium">Atrasadas</span>
                    </div>
                    <p className="text-2xl font-bold mt-1 text-red-600">
                      {metrics?.overdue_count || 0}
                    </p>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-orange-600" />
                      <span className="text-sm font-medium">Expiram Hoje</span>
                    </div>
                    <p className="text-2xl font-bold mt-1 text-orange-600">
                      {metrics?.due_today_count || 0}
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
            
            <div className="mt-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-blue-600" />
                      <span className="text-sm font-medium">Resumo Geral</span>
                    </div>
                  </div>
                  <div className="mt-2 text-sm text-muted-foreground">
                    <p>
                      De {metrics?.total_activities || 0} atividades, {metrics?.completed_activities || 0} foram concluídas.
                      {metrics?.overdue_count ? ` ${metrics.overdue_count} estão atrasadas` : ' Todas estão em dia'}.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}