import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Target, CheckCircle2, Clock } from "lucide-react";

interface MissionCardProps {
  mission: any;
}

export const MissionCard = ({ mission }: MissionCardProps) => {
  const progressPercent = mission.meta_valor > 0 
    ? Math.min((mission.progresso / mission.meta_valor) * 100, 100) 
    : 0;

  const rewardLabel = mission.recompensa_tipo === 'dinheiro' 
    ? `€${mission.recompensa_valor}` 
    : mission.recompensa_valor;

  return (
    <Card className={mission.concluida ? "border-green-500 bg-green-50/50" : ""}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Target className={`w-5 h-5 ${mission.concluida ? 'text-green-500' : 'text-primary'}`} />
            <CardTitle className="text-lg">{mission.titulo}</CardTitle>
          </div>
          <Badge variant={mission.concluida ? "default" : "secondary"}>
            {mission.concluida ? (
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Concluída
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                A decorrer
              </span>
            )}
          </Badge>
        </div>
        <CardDescription>{mission.descricao}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progresso</span>
            <span className="font-medium">
              {mission.progresso}/{mission.meta_valor}
            </span>
          </div>
          <Progress value={progressPercent} className="h-2" />
          <p className="text-xs text-muted-foreground text-right">
            {Math.round(progressPercent)}% concluído
          </p>
        </div>

        <div className="flex items-center justify-between pt-3 border-t">
          <div>
            <p className="text-xs text-muted-foreground">Recompensa</p>
            <p className="font-semibold text-primary">{rewardLabel}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Tipo</p>
            <p className="font-medium capitalize">{mission.tipo}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
