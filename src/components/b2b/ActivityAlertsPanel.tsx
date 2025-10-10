
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { AlertTriangle, Calendar, CheckCircle, Clock, Lightbulb } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { useActivityAlerts } from "@/hooks/useActivityAlerts";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface ActivityAlertsPanelProps {
  onActivityClick?: (dealId: string, dealType: 'partner' | 'direct') => void;
}

export function ActivityAlertsPanel({ onActivityClick }: ActivityAlertsPanelProps) {
  const { 
    alerts, 
    isLoading, 
    resolveAlert, 
    getAlertBadgeProps, 
    getAISuggestion 
  } = useActivityAlerts();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            ⚡ Alertas de Atividades
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-text-secondary py-4 font-medium">
            Carregando alertas...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!alerts || alerts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-green-500" />
            ⚡ Alertas de Atividades
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-text-secondary py-4">
            <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
            <p className="font-medium">Todas as atividades estão em dia! 🎉</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-orange-500" />
          ⚡ Alertas de Atividades
          <Badge variant="secondary" className="ml-auto">
            {alerts.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px]">
          <div className="space-y-3">
            {alerts.map((alert, index) => {
              const badgeProps = getAlertBadgeProps(alert.alert_type);
              const aiSuggestion = getAISuggestion(alert.alert_type, alert.activity.title);
              
              return (
                <div key={alert.id}>
                  <div className="p-3 border rounded-lg space-y-2 hover:bg-muted/50 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant={badgeProps.variant}>
                            {badgeProps.label}
                          </Badge>
                          <span className="text-sm font-medium">{alert.activity.title}</span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span>
                            Vence: {format(new Date(alert.activity.due_date), 'dd/MM/yyyy', { locale: pt })}
                          </span>
                          <span>•</span>
                          <span>
                            {alert.activity.deal_type === 'partner' ? 'Parceiro' : 'Direto'}
                          </span>
                        </div>
                        
                        {alert.activity.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {alert.activity.description}
                          </p>
                        )}
                      </div>
                      
                      <div className="flex gap-1">
                        {/* AI Suggestion Tooltip */}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                              <Lightbulb className="h-3 w-3 text-yellow-500" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">{aiSuggestion}</p>
                          </TooltipContent>
                        </Tooltip>
                        
                        {/* Navigate to Deal */}
                        {onActivityClick && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onActivityClick(alert.activity.deal_id, alert.activity.deal_type)}
                            className="h-6 px-2 text-xs"
                          >
                            Ver
                          </Button>
                        )}
                        
                        {/* Resolve Alert */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => resolveAlert(alert.id)}
                          className="h-6 w-6 p-0"
                          title="Resolver alerta"
                        >
                          <CheckCircle className="h-3 w-3 text-green-600" />
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  {index < alerts.length - 1 && <Separator className="my-2" />}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}