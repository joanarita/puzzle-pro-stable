import { Trophy, Crown, Star, Medal } from 'lucide-react';
import { DashboardCard } from '@/components/DashboardCard';

interface Conquista {
  id: string;
  tipo: string;
  titulo: string;
  descricao?: string;
  pontos: number;
  data_conquista: string;
}

interface ConquistasCardProps {
  conquistas: Conquista[];
  totalPontos: number;
  loading?: boolean;
}

export const ConquistasCard = ({ conquistas, totalPontos, loading }: ConquistasCardProps) => {
  const getConquistaIcon = (tipo: string) => {
    switch (tipo) {
      case 'contrato_fechado': return Crown;
      case 'meta_atingida': return Trophy;
      case 'cliente_novo': return Star;
      default: return Medal;
    }
  };

  const getNivelByPontos = (pontos: number) => {
    if (pontos >= 100) return { nivel: 'Lendário', cor: 'text-yellow-300', medalhas: 5 };
    if (pontos >= 75) return { nivel: 'Expert', cor: 'text-purple-300', medalhas: 4 };
    if (pontos >= 50) return { nivel: 'Avançado', cor: 'text-blue-300', medalhas: 3 };
    if (pontos >= 25) return { nivel: 'Intermediário', cor: 'text-green-300', medalhas: 2 };
    return { nivel: 'Iniciante', cor: 'text-gray-300', medalhas: 1 };
  };

  const nivel = getNivelByPontos(totalPontos);

  if (loading) {
    return (
      <DashboardCard 
        title="Vitórias da Semana 🏆" 
        icon={Trophy} 
        variant="magic"
        className="animate-pulse"
      >
        <div className="space-y-3">
          <div className="h-4 bg-white/20 rounded animate-pulse"></div>
          <div className="h-4 bg-white/20 rounded w-2/3 animate-pulse"></div>
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard 
      title="Vitórias da Semana 🏆" 
      icon={Trophy} 
      variant="magic"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-3xl font-bold text-white">{conquistas.length}</p>
            <p className="text-sm text-white/80">{totalPontos} pontos</p>
          </div>
          <div className="text-right">
            <div className={`text-xs mb-1 font-semibold ${nivel.cor}`}>
              {nivel.nivel}
            </div>
            <div className="flex gap-1">
              {[...Array(5)].map((_, i) => (
                <Crown 
                  key={i} 
                  className={`w-4 h-4 ${i < nivel.medalhas ? 'text-yellow-300' : 'text-white/20'} ${i < nivel.medalhas ? 'animate-pulse' : ''}`}
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
              ))}
            </div>
          </div>
        </div>

        {conquistas.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-white/90 font-medium">
              As tuas conquistas brilharão aqui! ✨
            </p>
            <div className="w-full bg-white/20 rounded-full h-2 mt-3">
              <div className="bg-gradient-to-r from-yellow-400 to-yellow-200 h-2 rounded-full w-0 transition-all duration-1000"></div>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {conquistas.slice(0, 3).map((conquista) => {
                const Icon = getConquistaIcon(conquista.tipo);
                return (
                  <div 
                    key={conquista.id}
                    className="flex items-center gap-3 bg-white/10 rounded-lg p-2 backdrop-blur-sm border border-white/20"
                  >
                    <Icon className="w-4 h-4 text-yellow-300 animate-pulse" />
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-white">
                        {conquista.titulo}
                      </p>
                      <p className="text-xs text-white/70">
                        +{conquista.pontos} pontos
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {conquistas.length > 3 && (
              <p className="text-xs text-center text-yellow-300">
                +{conquistas.length - 3} outras conquistas esta semana ⭐
              </p>
            )}

            {/* Barra de progresso dinâmica */}
            <div className="w-full bg-white/20 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-yellow-400 to-yellow-200 h-2 rounded-full transition-all duration-1000"
                style={{ width: `${Math.min((totalPontos / 100) * 100, 100)}%` }}
              ></div>
            </div>
          </>
        )}
      </div>
    </DashboardCard>
  );
};