import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, PartyPopper, Key, Star, Award } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Conquista } from "@/hooks/usePuzzleMagicoModule";

interface HistoricoTabProps {
  historico: Conquista[];
}

const tipoIcons: Record<string, any> = {
  missao_concluida: Trophy,
  campanha_vitoria: PartyPopper,
  peca_desbloqueada: Key,
  nivel_alcancado: Star,
  conquista_especial: Award,
  clube_premium_acesso: Award,
  extra_desbloqueado: Star,
};

const tipoColors: Record<string, string> = {
  missao_concluida: "text-blue-500",
  campanha_vitoria: "text-purple-500",
  peca_desbloqueada: "text-yellow-500",
  nivel_alcancado: "text-green-500",
  conquista_especial: "text-pink-500",
  clube_premium_acesso: "text-amber-500",
  extra_desbloqueado: "text-yellow-400",
};

const tipoEmojis: Record<string, string> = {
  missao_concluida: "🎉",
  campanha_vitoria: "🏆",
  peca_desbloqueada: "🔑",
  nivel_alcancado: "🌟",
  conquista_especial: "⭐",
  clube_premium_acesso: "🔑",
  extra_desbloqueado: "🌟",
};

export function HistoricoTab({ historico }: HistoricoTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <Trophy className="h-5 w-5 text-primary" />
        <h2 className="text-2xl font-bold">Histórico de Conquistas</h2>
      </div>

      <div className="space-y-3">
        {historico.map((conquista, index) => {
          const Icon = tipoIcons[conquista.tipo] || Trophy;
          const iconColor = tipoColors[conquista.tipo] || "text-primary";

          const emoji = tipoEmojis[conquista.tipo] || "✨";
          
          return (
            <Card
              key={conquista.id}
              className="animate-fade-in hover:shadow-md hover:scale-[1.02] transition-all duration-300"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <CardContent className="py-4">
                <div className="flex items-start gap-4">
                  <div
                    className={`flex-shrink-0 ${iconColor} bg-gradient-to-br from-background to-muted rounded-full p-3 shadow-lg relative`}
                  >
                    <Icon className="h-6 w-6" />
                    <span className="absolute -top-1 -right-1 text-lg">{emoji}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-lg">{conquista.descricao}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {format(new Date(conquista.data), "dd MMM yyyy, HH:mm", {
                        locale: ptBR,
                      })}
                    </p>
                    {conquista.recompensa && (
                      <p className="text-sm text-primary mt-1">
                        🎁 {conquista.recompensa}
                      </p>
                    )}
                  </div>

                  <Badge variant="secondary" className="flex-shrink-0">
                    +{conquista.pontos} pts
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {historico.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Trophy className="h-12 w-12 text-text-tertiary mb-4" />
            <p className="text-text-secondary">
              Ainda não tens conquistas
            </p>
            <p className="text-sm text-text-secondary mt-2">
              Completa missões e campanhas para começar!
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
