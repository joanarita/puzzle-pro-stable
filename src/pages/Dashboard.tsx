import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import ComercialDashboard from "@/components/ComercialDashboard";
import KAMDashboard from "@/components/KAMDashboard";
import { IntegratedDashboardCards } from "@/components/dashboard/IntegratedDashboardCards";
import { WelcomeMessage } from "@/components/WelcomeMessage";
import { DashboardCard } from "@/components/DashboardCard";
import { useEnchantedActions } from "@/hooks/useEnchantedActions";
import { useDashboardComercial } from "@/hooks/useDashboardComercial";
import { HeroBannerComercial } from "@/components/HeroBannerComercial";
import { HeroBannerKAM } from "@/components/HeroBannerKAM";
import { 
  Network, 
  Building2, 
  Bell, 
  Sparkles, 
  Brain, 
  BarChart3,
  Users,
  TrendingUp,
  Calendar,
  Clock,
  Target,
  Trophy,
  Rocket,
  Zap,
  Gem,
  Crown,
  Wand2
} from "lucide-react";


interface DashboardProps {
  userRole: 'comercial' | 'kam' | 'coordenacao' | 'direcao';
}

const getEnchantedModulesForComercial = () => [
  {
    title: "Rede MGM",
    subtitle: "Construa sua rede estratégica",
    description: "Gerencie relacionamentos que impulsionam resultados consistentes.",
    icon: Network,
    status: "Em breve",
    variant: 'primary' as const,
  },
  {
    title: "B2B Solutions", 
    subtitle: "Soluções empresariais avançadas",
    description: "Ferramentas que transformam negociações em parcerias duradouras.",
    icon: Building2,
    status: "Em desenvolvimento",
    variant: 'success' as const,
  },
  {
    title: "Alertas Inteligentes",
    subtitle: "Nunca perca uma oportunidade",
    description: "Sistema de notificações que antecipa oportunidades de mercado.",
    icon: Bell,
    status: "Em breve",
    variant: 'accent' as const,
  },
  {
    title: "Analytics Comercial",
    subtitle: "Insights de performance",
    description: "Métricas que revelam padrões e otimizam estratégias comerciais.",
    icon: Wand2,
    status: "Em breve",
    variant: 'warning' as const,
  },
  {
    title: "IA Assistant",
    subtitle: "Inteligência comercial avançada",
    description: "Assistente que potencializa decisões e acelera resultados.",
    icon: Brain,
    status: "Em desenvolvimento",
    variant: 'secondary' as const,
  },
];

const getModulesForRole = (role: 'comercial' | 'kam' | 'coordenacao' | 'direcao') => {
  if (role === 'comercial') {
    return getEnchantedModulesForComercial();
  }

  const baseModules = [
    {
      title: "Rede MGM",
      description: "Gerencie sua rede de clientes e prospects com inteligência.",
      icon: Network,
      status: "Em breve",
      variant: 'primary' as const,
    },
    {
      title: "B2B Solutions", 
      description: "Soluções empresariais que transformam negócios.",
      icon: Building2,
      status: "Em desenvolvimento",
      variant: 'success' as const,
    },
    {
      title: "Alertas & Notificações",
      description: "Nunca perca uma oportunidade importante.",
      icon: Bell,
      status: "Em breve",
      variant: 'warning' as const,
    },
  ];

  const roleSpecificModules = {
    comercial: [], // Already handled above
    kam: [
      {
        title: "Analytics Avançado",
        description: "Insights profundos sobre seus key accounts.",
        icon: BarChart3,
        status: "Em breve", 
        variant: 'accent' as const,
      },
      {
        title: "IA Assistant",
        description: "Inteligência artificial para relacionamentos estratégicos.",
        icon: Brain,
        status: "Em desenvolvimento",
        variant: 'default' as const,
      },
    ],
    coordenacao: [
      {
        title: "Gestão de Equipe",
        description: "Coordene sua equipe para o sucesso coletivo.",
        icon: Users,
        status: "Em breve",
        variant: 'accent' as const,
      },
      {
        title: "Analytics de Performance",
        description: "Métricas que importam para líderes visionários.",
        icon: BarChart3,
        status: "Em desenvolvimento", 
        variant: 'default' as const,
      },
    ],
    direcao: [
      {
        title: "Visão Estratégica",
        description: "Dashboard executivo para decisões de alto impacto.",
        icon: TrendingUp,
        status: "Em breve",
        variant: 'accent' as const,
      },
      {
        title: "IA Estratégica",
        description: "Inteligência artificial para liderança visionária.",
        icon: Brain,
        status: "Em desenvolvimento",
        variant: 'default' as const,
      },
    ],
  };

  return [...baseModules, ...(roleSpecificModules[role] || [])];
};

const CorporateComercialDashboard = () => {
  const { enchantedActions, showAchievement, showProgress, showMagic } = useEnchantedActions();
  const { 
    missoesHoje, 
    conquistasSemana, 
    proximosDesafios, 
    totalPontos, 
    loading,
    completarMissao 
  } = useDashboardComercial();

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'hsl(var(--background))' }}>
      {/* Neon Hero Section with Enhanced Energy Effects */}
      <div className="relative overflow-hidden" style={{ 
        background: 'var(--gradient-hero)',
        backgroundColor: 'hsl(var(--bg-hero))'
      }}>
        {/* Energy Particles */}
        <div className="absolute inset-0 opacity-60">
          <div className="energy-particle" style={{ top: '20%', left: '10%' }}></div>
          <div className="energy-particle" style={{ top: '40%', left: '30%' }}></div>
          <div className="energy-particle" style={{ top: '60%', left: '50%' }}></div>
          <div className="energy-particle" style={{ top: '30%', left: '70%' }}></div>
          <div className="energy-particle" style={{ top: '80%', left: '90%' }}></div>
        </div>
        
        {/* Geometric Background */}
        <div className="absolute inset-0 geometric-bg"></div>
        
        {/* Circuit Lines */}
        <div className="circuit-line" style={{ top: '20%', left: '25%', height: '200px' }}></div>
        <div className="circuit-line" style={{ top: '30%', right: '30%', height: '150px' }}></div>
        
        {/* Energy Lines */}
        <div className="absolute top-1/4 left-0 w-full energy-line"></div>
        <div className="absolute bottom-1/4 left-0 w-full energy-line"></div>
        
        <div className="relative z-10 text-center py-20 px-8">
          <div className="flex justify-center mb-8">
            <div className="flex items-center gap-6">
              <div className="hex-decoration"></div>
              <div className="p-4 rounded-xl border-2 border-accent/30 bg-transparent energy-icon">
                <TrendingUp className="w-8 h-8 stroke-2" style={{ color: 'hsl(var(--accent))' }} />
              </div>
              <div className="p-3 rounded-lg border-2 border-accent/20 bg-transparent energy-icon">
                <Target className="w-6 h-6 stroke-2" style={{ color: 'hsl(var(--accent))' }} />
              </div>
              <div className="p-3 rounded-lg border-2 border-accent/20 bg-transparent energy-icon">
                <Zap className="w-6 h-6 stroke-2" style={{ color: 'hsl(var(--accent))' }} />
              </div>
              <div className="hex-decoration" style={{ animationDelay: '-5s' }}></div>
            </div>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold mb-6" style={{ color: 'hsl(var(--text-hero))' }}>
            Bem-vindo, Campeão Comercial
          </h1>
          <p className="text-xl md:text-2xl font-medium leading-relaxed max-w-4xl mx-auto mb-2" 
             style={{ color: 'rgba(255,255,255,0.85)' }}>
            Cada cliente é uma conquista. Cada conquista é energia em movimento.
          </p>
          <p className="text-lg font-medium" style={{ color: 'hsl(var(--accent))' }}>
            Puzzle Pro – Onde cada ação se transforma em vitória real.
          </p>
        </div>
      </div>

      {/* Corporate Metrics Cards with Energy Connections */}
      <div className="px-8 -mt-8 relative z-20">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12 relative">
          {/* Missões do Dia */}
          <div className="glow-card rounded-2xl p-6 border transition-all hover:shadow-card-hover connection-line" 
               style={{ 
                 backgroundColor: 'hsl(var(--card))', 
                 borderColor: 'hsl(var(--border))',
                 boxShadow: 'var(--shadow-card)' 
               }}>
            <div className="flex items-center justify-between mb-4">
              <div className="energy-icon p-3 rounded-lg" style={{ backgroundColor: 'hsl(var(--accent-muted))' }}>
                <Target className="w-6 h-6" style={{ color: 'hsl(var(--accent))' }} />
              </div>
              <span className="text-3xl font-bold" style={{ color: 'hsl(var(--card-foreground))' }}>
                {loading ? "..." : missoesHoje.length}
              </span>
            </div>
            <h3 className="font-semibold mb-1" style={{ color: 'hsl(var(--card-foreground))' }}>Missões do Dia</h3>
            <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
              {missoesHoje.length === 0 ? "Pronto para atacar novas oportunidades" : "Atividades em progresso"}
            </p>
          </div>

          {/* Vitórias da Semana */}
          <div className="glow-card rounded-2xl p-6 border transition-all hover:shadow-card-hover connection-line" 
               style={{ 
                 backgroundColor: 'hsl(var(--card))', 
                 borderColor: 'hsl(var(--border))',
                 boxShadow: 'var(--shadow-card)' 
               }}>
            <div className="flex items-center justify-between mb-4">
              <div className="energy-icon p-3 rounded-lg" style={{ backgroundColor: 'hsl(var(--success-muted))' }}>
                <Trophy className="w-6 h-6" style={{ color: 'hsl(var(--success))' }} />
              </div>
              <span className="text-3xl font-bold" style={{ color: 'hsl(var(--card-foreground))' }}>
                {loading ? "..." : conquistasSemana.length}
              </span>
            </div>
            <h3 className="font-semibold mb-1" style={{ color: 'hsl(var(--card-foreground))' }}>Vitórias da Semana</h3>
            <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
              {totalPontos > 0 ? `${totalPontos} pontos conquistados` : "Primeiro marco em preparação"}
            </p>
          </div>

          {/* Próximos Desafios */}
          <div className="glow-card rounded-2xl p-6 border transition-all hover:shadow-card-hover connection-line" 
               style={{ 
                 backgroundColor: 'hsl(var(--card))', 
                 borderColor: 'hsl(var(--border))',
                 boxShadow: 'var(--shadow-card)' 
               }}>
            <div className="flex items-center justify-between mb-4">
              <div className="energy-icon p-3 rounded-lg" style={{ backgroundColor: 'hsl(var(--accent-muted))' }}>
                <Rocket className="w-6 h-6" style={{ color: 'hsl(var(--accent))' }} />
              </div>
              <span className="text-3xl font-bold" style={{ color: 'hsl(var(--card-foreground))' }}>
                {loading ? "..." : proximosDesafios.length}
              </span>
            </div>
            <h3 className="font-semibold mb-1" style={{ color: 'hsl(var(--card-foreground))' }}>Próximos Desafios</h3>
            <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
              {proximosDesafios.length === 0 ? "Agenda limpa, foco total" : "Oportunidades mapeadas"}
            </p>
          </div>

          {/* Performance Global */}
          <div className="glow-card rounded-2xl p-6 border transition-all hover:shadow-card-hover" 
               style={{ 
                 backgroundColor: 'hsl(var(--card))', 
                 borderColor: 'hsl(var(--border))',
                 boxShadow: 'var(--shadow-card)' 
               }}>
            <div className="flex items-center justify-between mb-4">
              <div className="energy-icon p-3 rounded-lg" style={{ backgroundColor: 'hsl(var(--warning-muted))' }}>
                <BarChart3 className="w-6 h-6" style={{ color: 'hsl(var(--warning))' }} />
              </div>
              <span className="text-3xl font-bold" style={{ color: 'hsl(var(--card-foreground))' }}>
                {loading ? "..." : Math.round((conquistasSemana.length / Math.max(missoesHoje.length + conquistasSemana.length, 1)) * 100)}%
              </span>
            </div>
            <h3 className="font-semibold mb-1" style={{ color: 'hsl(var(--card-foreground))' }}>Performance Global</h3>
            <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>Taxa de conversão esta semana</p>
          </div>
        </div>

        {/* Corporate Highlights Section with Enhanced Energy Effects */}
        <div className="mb-12 py-16 px-8 rounded-2xl relative" style={{ backgroundColor: 'hsl(var(--surface-alt))' }}>
          {/* Decorative hex elements */}
          <div className="absolute top-8 left-8">
            <div className="hex-decoration opacity-20"></div>
          </div>
          <div className="absolute bottom-8 right-8">
            <div className="hex-decoration opacity-20" style={{ animationDelay: '-3s' }}></div>
          </div>
          
          <h2 className="text-2xl font-bold mb-8 text-center" style={{ color: 'hsl(var(--text-primary))' }}>Pilares do Sucesso</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center group">
              <div className="energy-icon w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border-2 group-hover:scale-110 transition-transform" 
                   style={{ borderColor: 'hsl(var(--accent))' }}>
                <Gem className="w-8 h-8" style={{ color: 'hsl(var(--accent))' }} />
              </div>
              <h3 className="font-semibold mb-2" style={{ color: 'hsl(var(--text-primary))' }}>Sustentabilidade</h3>
              <p className="text-sm" style={{ color: 'hsl(var(--text-secondary))' }}>Resultados consistentes e duradouros</p>
            </div>
            <div className="text-center group">
              <div className="energy-icon w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border-2 group-hover:scale-110 transition-transform" 
                   style={{ borderColor: 'hsl(var(--accent))' }}>
                <Crown className="w-8 h-8" style={{ color: 'hsl(var(--accent))' }} />
              </div>
              <h3 className="font-semibold mb-2" style={{ color: 'hsl(var(--text-primary))' }}>Resultados</h3>
              <p className="text-sm" style={{ color: 'hsl(var(--text-secondary))' }}>Performance que transforma mercados</p>
            </div>
            <div className="text-center group">
              <div className="energy-icon w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border-2 group-hover:scale-110 transition-transform" 
                   style={{ borderColor: 'hsl(var(--accent))' }}>
                <Sparkles className="w-8 h-8" style={{ color: 'hsl(var(--accent))' }} />
              </div>
              <h3 className="font-semibold mb-2" style={{ color: 'hsl(var(--text-primary))' }}>Inovação</h3>
              <p className="text-sm" style={{ color: 'hsl(var(--text-secondary))' }}>Tecnologia que impulsiona o futuro</p>
            </div>
          </div>
        </div>

        {/* Corporate Modules with Enhanced Glow Effects */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-8 text-center" style={{ color: 'hsl(var(--text-primary))' }}>Arsenal Corporativo</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {getEnchantedModulesForComercial().map((module, index) => (
              <div
                key={index}
                className="glow-card rounded-2xl p-6 border transition-all cursor-pointer group hover:shadow-card-hover"
                style={{ 
                  backgroundColor: 'hsl(var(--surface))', 
                  borderColor: 'hsl(var(--border))',
                  boxShadow: 'var(--shadow)' 
                }}
                onClick={() => enchantedActions.puzzle(`${module.title} - Funcionalidade em desenvolvimento`)}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="energy-icon p-3 rounded-lg group-hover:opacity-80 transition-opacity group-hover:scale-110" 
                       style={{ backgroundColor: 'hsl(var(--accent-muted))' }}>
                    <module.icon className="w-6 h-6" style={{ color: 'hsl(var(--accent))' }} />
                  </div>
                  <span className={`
                    text-xs px-3 py-1 rounded-full font-medium border
                    ${module.status === 'Em breve' 
                      ? 'border-yellow-300 text-yellow-700 bg-yellow-50' 
                      : 'border-green-300 text-green-700 bg-green-50'
                    }
                  `}>
                    {module.status}
                  </span>
                </div>
                <h3 className="font-semibold mb-2 group-hover:text-accent transition-colors" style={{ color: 'hsl(var(--text-primary))' }}>{module.title}</h3>
                <p className="text-sm mb-3" style={{ color: 'hsl(var(--text-secondary))' }}>{module.subtitle}</p>
                <p className="text-xs" style={{ color: 'hsl(var(--text-secondary))' }}>{module.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Corporate Footer - Keep Dark */}
      <div className="py-8 px-8 text-center" style={{
        background: 'linear-gradient(90deg, hsl(var(--accent)), hsl(var(--secondary)))',
      }}>
        <p className="font-medium" style={{ color: 'hsl(var(--text-hero))' }}>
          Puzzle Pro – Onde cada ação se transforma em vitória real.
        </p>
      </div>
    </div>
  );
};

export default function Dashboard({ userRole }: DashboardProps) {
  const { profile } = useAuth();

  // For comercial users, show the simplified dashboard
  if (userRole === 'comercial') {
    return <ComercialDashboard />;
  }

  // For KAM users, show KAM dashboard
  if (userRole === 'kam') {
    return <KAMDashboard />;
  }

  // For other roles, show the standard dashboard
  const modules = getModulesForRole(userRole);
  
  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <WelcomeMessage userRole={userRole} />
      
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <DashboardCard title="Hoje" icon={Calendar} variant="accent">
          <div className="space-y-2">
            <p className="text-2xl font-bold text-primary">0</p>
            <p className="text-sm text-muted-foreground">Atividades agendadas</p>
            <p className="text-xs text-success">Conecte ao Supabase para dados reais</p>
          </div>
        </DashboardCard>
        
        <DashboardCard title="Esta Semana" icon={TrendingUp} variant="default">
          <div className="space-y-2">
            <p className="text-2xl font-bold text-success">0</p>
            <p className="text-sm text-muted-foreground">Metas alcançadas</p>
            <p className="text-xs text-success">Conecte ao Supabase para dados reais</p>
          </div>
        </DashboardCard>
        
        <DashboardCard title="Próximas Ações" icon={Clock} variant="default">
          <div className="space-y-2">
            <p className="text-2xl font-bold text-warning">0</p>
            <p className="text-sm text-muted-foreground">Tarefas pendentes</p>
            <p className="text-xs text-success">Conecte ao Supabase para dados reais</p>
          </div>
        </DashboardCard>
      </div>

      {/* Modules Section */}
      <div>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-foreground mb-2">
            Módulos Disponíveis - Fase 1
          </h2>
          <p className="text-muted-foreground">
            Explore os recursos poderosos que vão transformar seus resultados comerciais.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((module, index) => (
            <DashboardCard
              key={index}
              title={module.title}
              icon={module.icon}
              variant={module.variant}
            >
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">
                  {module.description}
                </p>
                <div className="flex items-center justify-between">
                  <span className={`
                    text-xs px-2 py-1 rounded-full font-medium
                    ${module.status === 'Em breve' 
                      ? 'bg-warning-muted text-warning' 
                      : 'bg-success-muted text-success'
                    }
                  `}>
                    {module.status}
                  </span>
                  <div className="w-8 h-1 bg-primary/20 rounded-full overflow-hidden">
                    <div className={`
                      h-full rounded-full transition-all duration-1000
                      ${module.status === 'Em desenvolvimento' 
                        ? 'w-3/4 bg-success' 
                        : 'w-1/4 bg-warning'
                      }
                    `}></div>
                  </div>
                </div>
              </div>
            </DashboardCard>
          ))}
        </div>
      </div>
      
      {/* Call to Action */}
      <div className="bg-gradient-card rounded-2xl p-8 border border-border shadow-card">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-gradient-primary rounded-2xl flex items-center justify-center mx-auto shadow-glow">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-xl font-bold text-foreground">
            Pronto para conectar ao backend?
          </h3>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Para ativar todos os recursos, dados reais e funcionalidades completas, 
            conecte seu projeto ao Supabase. É rápido, seguro e transformará sua experiência!
          </p>
          <div className="pt-4">
            <div className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium shadow-md hover:shadow-lg transition-all cursor-pointer">
              <Brain className="w-4 h-4" />
              Conectar ao Supabase
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}