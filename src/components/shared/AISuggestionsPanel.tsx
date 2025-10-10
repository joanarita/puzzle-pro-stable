import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAISuggestions } from "@/hooks/useAISuggestions";
import { Sparkles, Target, AlertTriangle, Trophy, TrendingUp, RefreshCw } from "lucide-react";

const iconMap = {
  objetivo: Target,
  alerta: AlertTriangle,
  missao: Trophy,
  previsao: TrendingUp,
};

const priorityColors = {
  baixa: "bg-blue-500/10 text-blue-700 border-blue-500/30",
  media: "bg-yellow-500/10 text-yellow-700 border-yellow-500/30",
  alta: "bg-red-500/10 text-red-700 border-red-500/30",
};

export function AISuggestionsPanel() {
  const { suggestions, isLoading, refetch } = useAISuggestions();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border-purple-500/30">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600 animate-pulse" />
            <CardTitle>Sugestões IA Personalizadas</CardTitle>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            className="gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Atualizar
          </Button>
        </div>
        <CardDescription>
          Insights inteligentes baseados no teu perfil e performance
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {suggestions.length === 0 ? (
            <div className="text-center py-8 text-text-secondary">
              <Sparkles className="h-12 w-12 mx-auto mb-2 text-text-tertiary" />
              <p>Nenhuma sugestão disponível no momento.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                className="mt-4"
              >
                Gerar Sugestões
              </Button>
            </div>
          ) : (
            suggestions.map((suggestion) => {
              const Icon = iconMap[suggestion.tipo];
              return (
                <Card key={suggestion.id} className="border-l-4 border-l-purple-500">
                  <CardContent className="pt-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                        <Icon className="h-5 w-5 text-purple-600" />
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-semibold">{suggestion.titulo}</h4>
                          <Badge variant="outline" className={priorityColors[suggestion.prioridade]}>
                            {suggestion.prioridade}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{suggestion.descricao}</p>
                        {suggestion.acao_sugerida && (
                          <div className="pt-2 border-t">
                            <p className="text-sm font-medium text-primary">
                              💡 {suggestion.acao_sugerida}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
