import { Zap, Calendar, ArrowRight, Gem } from 'lucide-react';
import { DashboardCard } from '@/components/DashboardCard';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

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

interface DesafiosCardProps {
  proximosDesafios: Missao[];
  loading?: boolean;
}

export const DesafiosCard = ({ proximosDesafios, loading }: DesafiosCardProps) => {
  if (loading) {
    return (
      <DashboardCard 
        title="Próximos Desafios 🔮" 
        icon={Zap} 
        variant="primary"
        className="animate-pulse"
      >
        <div className="space-y-3">
          <div className="h-4 bg-white/20 rounded animate-pulse"></div>
          <div className="h-4 bg-white/20 rounded w-1/2 animate-pulse"></div>
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard 
      title="Próximos Desafios 🔮" 
      icon={Zap} 
      variant="primary"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-3xl font-bold text-white">{proximosDesafios.length}</p>
          <Gem className="w-8 h-8 text-white/60 animate-pulse" />
        </div>

        {proximosDesafios.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-white/90 font-medium mb-2">
              Tudo limpo, pronto para atacar
            </p>
            <p className="text-cyan-300 font-bold">
              novas oportunidades! ⚡
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-40 overflow-y-auto">
            {proximosDesafios.map((desafio, index) => (
              <div 
                key={desafio.id}
                className="bg-white/10 rounded-lg p-3 backdrop-blur-sm border border-white/20 hover:bg-white/15 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                    <span className="text-sm font-semibold text-white">
                      {desafio.titulo}
                    </span>
                  </div>
                  <span className="text-xs text-cyan-300 font-medium">
                    +{desafio.pontos}pts
                  </span>
                </div>

                {desafio.data_limite && (
                  <div className="flex items-center gap-1 mb-2">
                    <Calendar className="w-3 h-3 text-white/60" />
                    <span className="text-xs text-white/80">
                      {format(new Date(desafio.data_limite), 'dd MMM', { locale: ptBR })}
                    </span>
                  </div>
                )}

                {desafio.descricao && (
                  <p className="text-xs text-white/70 mb-2">
                    {desafio.descricao}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <div className="text-xs text-white/60">
                      #{index + 1} na fila
                    </div>
                  </div>
                  <ArrowRight className="w-3 h-3 text-cyan-400" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardCard>
  );
};