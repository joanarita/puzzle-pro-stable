import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Users, Trophy, Sparkles, Calendar } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Campaign } from "@/hooks/usePuzzleMagicoModule";

interface CampanhasTabProps {
  campanhas: Campaign[];
}

export function CampanhasTab({ campanhas }: CampanhasTabProps) {
  const progressPercent = (progresso: number, meta: number) =>
    Math.min((progresso / meta) * 100, 100);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <Users className="h-5 w-5 text-primary" />
        <h2 className="text-2xl font-bold">Campanhas Ativas</h2>
        <Badge variant="secondary" className="ml-2">
          Equipa
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {campanhas.map((campanha) => {
          const percent = progressPercent(
            campanha.progresso_atual,
            campanha.meta_total
          );
          const isSpecial = campanha.tipo === "especial";

          return (
            <Card
              key={campanha.id}
              className={`transition-all hover:shadow-lg ${
                isSpecial
                  ? "border-yellow-500 bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-950/20 dark:to-amber-950/20"
                  : ""
              }`}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      {isSpecial && (
                        <Sparkles className="h-5 w-5 text-yellow-500 animate-pulse" />
                      )}
                      {campanha.nome}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {campanha.descricao}
                    </CardDescription>
                  </div>
                  {isSpecial && (
                    <Badge className="ml-2 bg-yellow-500 text-white">
                      Peça Dourada
                    </Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Progresso da Equipa
                    </span>
                    <span className="font-medium">
                      {campanha.progresso_atual}/{campanha.meta_total}
                    </span>
                  </div>
                  <Progress
                    value={percent}
                    className={`h-2 ${
                      isSpecial ? "bg-yellow-100 dark:bg-yellow-900/30" : ""
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Até{" "}
                      {format(new Date(campanha.data_fim), "dd MMM", {
                        locale: ptBR,
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-yellow-500" />
                    <span className="font-medium">{campanha.recompensa}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {campanhas.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="h-12 w-12 text-text-tertiary mb-4" />
            <p className="text-text-secondary">
              Não há campanhas ativas no momento
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
