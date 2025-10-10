
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Lightbulb, 
  Target, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  X,
  Sparkles,
  Users,
  BarChart3
} from 'lucide-react';
import { useStrategicSuggestions, type StrategicSuggestion } from '@/hooks/useStrategicSuggestions';
import { useAuth } from '@/hooks/useAuth';

interface StrategicSuggestionsPanelProps {
  className?: string;
}

const typeIcons = {
  prospeccao: Target,
  pipeline: TrendingUp,
  pos_venda: Users,
  estrategia: BarChart3,
  argumentario: Lightbulb,
  diversificacao: Sparkles,
};

const typeLabels = {
  prospeccao: 'Prospecção',
  pipeline: 'Pipeline',
  pos_venda: 'Pós-Venda',
  estrategia: 'Estratégia',
  argumentario: 'Argumentário',
  diversificacao: 'Diversificação',
};

const priorityColors = {
  baixa: 'bg-gray-100 text-gray-700',
  normal: 'bg-blue-100 text-blue-700',
  alta: 'bg-orange-100 text-orange-700',
  critica: 'bg-red-100 text-red-700',
};

export default function StrategicSuggestionsPanel({ className }: StrategicSuggestionsPanelProps) {
  const { profile } = useAuth();
  const {
    suggestions,
    isLoading,
    generateSuggestions,
    isGenerating,
    acceptSuggestion,
    ignoreSuggestion,
    getHighPrioritySuggestions
  } = useStrategicSuggestions(profile?.user_id);

  const highPrioritySuggestions = getHighPrioritySuggestions();

  const renderSuggestionCard = (suggestion: StrategicSuggestion) => {
    const TypeIcon = typeIcons[suggestion.tipo];
    
    return (
      <Card key={suggestion.id} className="hover:shadow-md transition-all duration-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <TypeIcon className="h-4 w-4 text-primary" />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="text-xs">
                  {typeLabels[suggestion.tipo]}
                </Badge>
                <Badge 
                  className={`text-xs ${priorityColors[suggestion.prioridade]}`}
                  variant="secondary"
                >
                  {suggestion.prioridade}
                </Badge>
              </div>
              
              <p className="text-sm text-foreground leading-relaxed mb-3">
                {suggestion.sugestao_texto}
              </p>
              
              {suggestion.sugestao_dados && Object.keys(suggestion.sugestao_dados).length > 0 && (
                <div className="text-xs text-muted-foreground mb-3">
                  {suggestion.sugestao_dados.days_stalled && (
                    <span>⏰ {suggestion.sugestao_dados.days_stalled} dias parado</span>
                  )}
                  {suggestion.sugestao_dados.potential_kwh && (
                    <span> • ⚡ {suggestion.sugestao_dados.potential_kwh.toLocaleString()} kWh</span>
                  )}
                </div>
              )}
              
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => acceptSuggestion(suggestion.id)}
                  className="gap-1 hover-scale"
                >
                  <CheckCircle className="h-3 w-3" />
                  Aceitar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => ignoreSuggestion(suggestion.id)}
                  className="gap-1"
                >
                  <X className="h-3 w-3" />
                  Ignorar
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Sugestões Estratégicas IA
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Sugestões Estratégicas IA
            {highPrioritySuggestions.length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {highPrioritySuggestions.length} urgente{highPrioritySuggestions.length > 1 ? 's' : ''}
              </Badge>
            )}
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => generateSuggestions()}
            disabled={isGenerating}
            className="gap-2"
          >
            {isGenerating ? (
              <>
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current"></div>
                Gerando...
              </>
            ) : (
              <>
                <Sparkles className="h-3 w-3" />
                Atualizar
              </>
            )}
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {suggestions.length === 0 ? (
          <div className="text-center py-8">
            <Lightbulb className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhuma sugestão disponível</h3>
            <p className="text-muted-foreground mb-4">
              A IA irá analisar o seu pipeline e gerar sugestões personalizadas
            </p>
            <Button onClick={() => generateSuggestions()} disabled={isGenerating}>
              Gerar Sugestões
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {/* High Priority Suggestions */}
            {highPrioritySuggestions.length > 0 && (
              <>
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                  <span className="text-sm font-medium text-red-700">
                    Prioridade Alta ({highPrioritySuggestions.length})
                  </span>
                </div>
                {highPrioritySuggestions.map(renderSuggestionCard)}
                
                {suggestions.filter(s => s.prioridade === 'normal' || s.prioridade === 'baixa').length > 0 && (
                  <Separator className="my-4" />
                )}
              </>
            )}

            {/* Normal Priority Suggestions */}
            {suggestions
              .filter(s => s.prioridade === 'normal' || s.prioridade === 'baixa')
              .slice(0, 5)
              .map(renderSuggestionCard)
            }

            {suggestions.length > 8 && (
              <div className="text-center pt-4">
                <p className="text-xs text-muted-foreground">
                  Mostrando {Math.min(8, suggestions.length)} de {suggestions.length} sugestões
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}