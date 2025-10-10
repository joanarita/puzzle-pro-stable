import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Trophy, Target } from "lucide-react";
import type { Mission } from "@/hooks/usePuzzleMagicoModule";

interface MissoesTabProps {
  missoes: Mission[];
  onCompleteMission: (id: string) => void;
  isKAM: boolean;
}

export function MissoesTab({ missoes, onCompleteMission, isKAM }: MissoesTabProps) {
  const progressPercent = (progresso: number, objetivo: number) =>
    Math.min((progresso / objetivo) * 100, 100);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <Target className="h-5 w-5 text-primary" />
        <h2 className="text-2xl font-bold">Missões Ativas</h2>
        {isKAM && (
          <Badge variant="secondary" className="ml-2">
            + Missões B2B
          </Badge>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {missoes.map((missao) => {
          const percent = progressPercent(missao.progresso, missao.objetivo);
          const isCompleted = missao.progresso >= missao.objetivo;

          return (
            <Card
              key={missao.id}
              className={`transition-all hover:shadow-lg ${
                isCompleted ? "border-primary bg-primary/5" : ""
              }`}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      {isCompleted && (
                        <CheckCircle2 className="h-5 w-5 text-primary animate-scale-in" />
                      )}
                      {missao.titulo}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {missao.descricao}
                    </CardDescription>
                  </div>
                  <div className="flex flex-col gap-1 ml-2">
                    {missao.role_especifico === "kam" && (
                      <Badge variant="outline">
                        B2B
                      </Badge>
                    )}
                    {missao.atribuida_direcao && (
                      <Badge variant="secondary" className="text-xs">
                        Atribuída pela Direção
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Progresso</span>
                    <span className="font-medium">
                      {missao.progresso}/{missao.objetivo}
                    </span>
                  </div>
                  <Progress value={percent} className="h-2" />
                </div>

                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="flex items-center gap-2 text-sm">
                    <Trophy className="h-4 w-4 text-yellow-500" />
                    <span className="font-medium">{missao.recompensa}</span>
                    <Badge variant="secondary" className="ml-1">
                      +{missao.pontos} pts
                    </Badge>
                  </div>

                  {isCompleted && (
                    <Button
                      size="sm"
                      onClick={() => onCompleteMission(missao.id)}
                      className="animate-fade-in"
                    >
                      Resgatar
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {missoes.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Target className="h-12 w-12 text-text-tertiary mb-4" />
            <p className="text-text-secondary">
              Não há missões ativas no momento
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
