import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Target, 
  Trophy, 
  Clock, 
  CheckCircle,
  ArrowRight
} from "lucide-react";

interface CorporateMissoesCardProps {
  missoes: Array<{
    id: string;
    titulo: string;
    tipo: string;
    estado: string;
    prioridade: string;
    pontos: number;
  }>;
  onCompletarMissao: (id: string) => void;
  loading: boolean;
}

export const CorporateMissoesCard = ({ missoes, onCompletarMissao, loading }: CorporateMissoesCardProps) => {
  if (loading) {
    return (
      <Card className="p-6 border transition-all" style={{ 
        backgroundColor: 'hsl(var(--card))', 
        borderColor: 'hsl(var(--border))',
        boxShadow: 'var(--shadow-card)'
      }}>
        <div className="animate-pulse">
          <div className="h-4 rounded w-3/4 mb-4" style={{ backgroundColor: 'hsl(var(--muted))' }}></div>
          <div className="space-y-2">
            <div className="h-3 rounded" style={{ backgroundColor: 'hsl(var(--muted))' }}></div>
            <div className="h-3 rounded w-5/6" style={{ backgroundColor: 'hsl(var(--muted))' }}></div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 border transition-all hover:shadow-card-hover" style={{ 
      backgroundColor: 'hsl(var(--card))', 
      borderColor: 'hsl(var(--border))',
      boxShadow: 'var(--shadow-card)'
    }}>
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg" style={{ backgroundColor: 'hsl(var(--primary-muted))' }}>
          <Target className="w-5 h-5" style={{ color: 'hsl(var(--primary))' }} />
        </div>
        <h3 className="font-semibold" style={{ color: 'hsl(var(--card-foreground))' }}>Missões do Dia</h3>
        <span className="text-sm ml-auto" style={{ color: 'hsl(var(--muted-foreground))' }}>{missoes.length}</span>
      </div>
      
      {missoes.length === 0 ? (
        <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
          Agenda limpa. Pronto para novas oportunidades.
        </p>
      ) : (
        <div className="space-y-3">
          {missoes.slice(0, 3).map((missao) => (
            <div key={missao.id} className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: 'hsl(var(--muted) / 0.2)' }}>
              <div className="flex-1">
                <p className="text-sm font-medium" style={{ color: 'hsl(var(--card-foreground))' }}>{missao.titulo}</p>
                <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>{missao.tipo} • {missao.pontos} pts</p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onCompletarMissao(missao.id)}
                className="h-8 w-8 p-0"
              >
                <CheckCircle className="w-4 h-4" />
              </Button>
            </div>
          ))}
          {missoes.length > 3 && (
            <p className="text-xs text-center" style={{ color: 'hsl(var(--muted-foreground))' }}>
              +{missoes.length - 3} missões adicionais
            </p>
          )}
        </div>
      )}
    </Card>
  );
};

interface CorporateConquistasCardProps {
  conquistas: Array<{
    id: string;
    titulo: string;
    pontos: number;
    tipo: string;
  }>;
  totalPontos: number;
  loading: boolean;
}

export const CorporateConquistasCard = ({ conquistas, totalPontos, loading }: CorporateConquistasCardProps) => {
  if (loading) {
    return (
      <Card className="p-6 bg-card border-border">
        <div className="animate-pulse">
          <div className="h-4 bg-muted rounded w-3/4 mb-4"></div>
          <div className="space-y-2">
            <div className="h-3 bg-muted rounded"></div>
            <div className="h-3 bg-muted rounded w-5/6"></div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 bg-card border-border hover:shadow-card-hover transition-all">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-success/10 rounded-lg">
          <Trophy className="w-5 h-5 text-success" />
        </div>
        <h3 className="font-semibold text-foreground">Vitórias da Semana</h3>
        <span className="text-sm corporate-highlight ml-auto">{totalPontos} pts</span>
      </div>
      
      {conquistas.length === 0 ? (
        <p className="corporate-subtitle text-sm">
          Primeiro marco em preparação.
        </p>
      ) : (
        <div className="space-y-3">
          {conquistas.slice(0, 2).map((conquista) => (
            <div key={conquista.id} className="flex items-center gap-3">
              <div className="w-2 h-2 bg-success rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{conquista.titulo}</p>
                <p className="text-xs corporate-subtitle">{conquista.tipo} • +{conquista.pontos} pts</p>
              </div>
            </div>
          ))}
          {conquistas.length > 2 && (
            <p className="text-xs corporate-subtitle text-center">
              +{conquistas.length - 2} vitórias adicionais
            </p>
          )}
        </div>
      )}
    </Card>
  );
};

interface CorporateDesafiosCardProps {
  proximosDesafios: Array<{
    id: string;
    titulo: string;
    data_limite?: string;
    prioridade: string;
  }>;
  loading: boolean;
}

export const CorporateDesafiosCard = ({ proximosDesafios, loading }: CorporateDesafiosCardProps) => {
  if (loading) {
    return (
      <Card className="p-6 bg-card border-border">
        <div className="animate-pulse">
          <div className="h-4 bg-muted rounded w-3/4 mb-4"></div>
          <div className="space-y-2">
            <div className="h-3 bg-muted rounded"></div>
            <div className="h-3 bg-muted rounded w-5/6"></div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 bg-card border-border hover:shadow-card-hover transition-all">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-accent/10 rounded-lg">
          <Clock className="w-5 h-5 text-accent" />
        </div>
        <h3 className="font-semibold text-foreground">Próximos Desafios</h3>
        <span className="text-sm corporate-subtitle ml-auto">{proximosDesafios.length}</span>
      </div>
      
      {proximosDesafios.length === 0 ? (
        <p className="corporate-subtitle text-sm">
          Tudo limpo. Foco total disponível.
        </p>
      ) : (
        <div className="space-y-3">
          {proximosDesafios.slice(0, 3).map((desafio) => (
            <div key={desafio.id} className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{desafio.titulo}</p>
                <p className="text-xs corporate-subtitle">
                  {desafio.prioridade} • {desafio.data_limite ? new Date(desafio.data_limite).toLocaleDateString('pt-PT') : 'Sem prazo'}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
            </div>
          ))}
          {proximosDesafios.length > 3 && (
            <p className="text-xs corporate-subtitle text-center">
              +{proximosDesafios.length - 3} desafios adicionais
            </p>
          )}
        </div>
      )}
    </Card>
  );
};