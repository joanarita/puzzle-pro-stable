import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Trophy, CheckCircle2, Clock, Puzzle } from "lucide-react";

interface CampaignCardProps {
  campaign: any;
}

export const CampaignCard = ({ campaign }: CampaignCardProps) => {
  const progressPercent = campaign.meta_valor > 0 
    ? Math.min((campaign.progresso / campaign.meta_valor) * 100, 100) 
    : 0;

  return (
    <Card className={campaign.concluida ? "border-purple-500 bg-purple-50/50" : ""}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Trophy className={`w-5 h-5 ${campaign.concluida ? 'text-purple-500' : 'text-primary'}`} />
            <CardTitle className="text-lg">{campaign.titulo}</CardTitle>
          </div>
          <Badge variant={campaign.concluida ? "default" : "secondary"}>
            {campaign.concluida ? (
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
        <CardDescription>{campaign.descricao}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progresso</span>
            <span className="font-medium">
              {campaign.progresso}/{campaign.meta_valor}
            </span>
          </div>
          <Progress value={progressPercent} className="h-2" />
          <p className="text-xs text-muted-foreground text-right">
            {Math.round(progressPercent)}% concluído
          </p>
        </div>

        {campaign.criterio_vitoria && (
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground mb-1">Critério de Vitória</p>
            <p className="text-sm font-medium">{campaign.criterio_vitoria}</p>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t">
          <div>
            <p className="text-xs text-muted-foreground">Recompensa</p>
            <p className="font-semibold text-primary flex items-center gap-1">
              <Puzzle className="w-4 h-4" />
              {campaign.puzzle_pieces_reward || 0} peças
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Tipo</p>
            <Badge variant="outline" className="capitalize">
              {campaign.tipo}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
