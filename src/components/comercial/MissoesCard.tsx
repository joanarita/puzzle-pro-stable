import { Target, CheckCircle, Clock, Zap } from 'lucide-react';
import { DashboardCard } from '@/components/DashboardCard';
import { Button } from '@/components/ui/button';

interface Missao {
  id: string;
  titulo: string;
  descricao?: string;
  tipo: string;
  estado: string;
  prioridade: string;
  data_limite?: string;
  pontos: number;
}

interface MissoesCardProps {
  missoes: Missao[];
  onCompletarMissao: (id: string) => void;
  loading?: boolean;
}

export const MissoesCard = ({ missoes, onCompletarMissao, loading }: MissoesCardProps) => {
  const getPriorityColor = (prioridade: string) => {
    switch (prioridade) {
      case 'urgente': return 'text-red-400';
      case 'alta': return 'text-orange-400';
      case 'normal': return 'text-blue-400';
      default: return 'text-muted-foreground';
    }
  };

  const getPriorityIcon = (prioridade: string) => {
    switch (prioridade) {
      case 'urgente': return Zap;
      case 'alta': return Clock;
      default: return Target;
    }
  };

  if (loading) {
    return (
      <DashboardCard 
        title="Missões de Hoje 🎯" 
        icon={Target} 
        variant="energy"
        className="animate-pulse"
      >
        <div className="space-y-3">
          <div className="h-4 bg-white/20 rounded animate-pulse"></div>
          <div className="h-4 bg-white/20 rounded w-3/4 animate-pulse"></div>
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard 
      title="Missões de Hoje 🎯" 
      icon={Target} 
      variant="energy"
    >
      <div className="space-y-4">
        {missoes.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-white/90 font-medium mb-2">
              Ainda não tens missões hoje... 
            </p>
            <p className="text-yellow-300 font-bold">
              🚀 Bora lançar a primeira?
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <p className="text-2xl font-bold text-white">
                {missoes.length}
              </p>
              <div className="flex gap-1">
                {[...Array(Math.min(5, missoes.length))].map((_, i) => (
                  <div 
                    key={i} 
                    className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"
                    style={{ animationDelay: `${i * 0.2}s` }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-3 max-h-40 overflow-y-auto">
              {missoes.map((missao) => {
                const PriorityIcon = getPriorityIcon(missao.prioridade);
                return (
                  <div 
                    key={missao.id} 
                    className="bg-white/10 rounded-lg p-3 backdrop-blur-sm border border-white/20"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <PriorityIcon className={`w-4 h-4 ${getPriorityColor(missao.prioridade)}`} />
                        <span className="text-sm font-semibold text-white">
                          {missao.titulo}
                        </span>
                      </div>
                      <span className="text-xs text-yellow-300 font-medium">
                        +{missao.pontos}pts
                      </span>
                    </div>
                    
                    {missao.descricao && (
                      <p className="text-xs text-white/80 mb-3">
                        {missao.descricao}
                      </p>
                    )}
                    
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onCompletarMissao(missao.id)}
                      className="w-full bg-white/20 hover:bg-white/30 text-white border-white/30 text-xs"
                    >
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Marcar como concluída
                    </Button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </DashboardCard>
  );
};