import { Sparkles, TrendingUp, Target, Crown } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface WelcomeMessageProps {
  userRole: 'comercial' | 'kam' | 'coordenacao' | 'direcao';
  userName?: string;
  isPremiumMember?: boolean;
}

const roleMessages = {
  comercial: {
    title: "Bem-vindo, Campeão Comercial!",
    subtitle: "Cada acesso é o início de uma conquista! Hoje é o dia perfeito para superar metas.",
    motivation: "Um contato bem trabalhado pode abrir portas extraordinárias. Transforme possibilidades em vendas incríveis!",
    gradient: "bg-gradient-comercial",
    icon: "🎯",
  },
  kam: {
    title: "Explorador de Negócios, o terreno é seu!", 
    subtitle: "Seus clientes estratégicos aguardam soluções que só você pode entregar!",
    motivation: "Relacionamentos sólidos geram resultados duradouros. Cada conversa é uma semente de sucesso!",
    gradient: "bg-gradient-kam",
    icon: "🏆",
  },
  coordenacao: {
    title: "Centro de Comando, visão total da rede!",
    subtitle: "Sua liderança inspira e sua equipe brilha cada vez mais forte!",
    motivation: "Grandes líderes criam grandes resultados. Coordene o sucesso e celebre cada vitória da equipe!",
    gradient: "bg-gradient-coordenacao", 
    icon: "🚀",
  },
  direcao: {
    title: "Decida com clareza, lidere com impacto!",
    subtitle: "O futuro da empresa está sendo construído com suas decisões de hoje!",
    motivation: "Liderança visionária transforma desafios em oportunidades. Inspire, inove e alcance o extraordinário!",
    gradient: "bg-gradient-direcao",
    icon: "💎",
  },
};

export function WelcomeMessage({ userRole, userName = "Usuário", isPremiumMember = false }: WelcomeMessageProps) {
  const message = roleMessages[userRole];
  
  return (
    <div className={`relative overflow-hidden rounded-2xl ${message.gradient} p-8 text-white shadow-glow animate-float`}>
      {/* Background decorative elements */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16 animate-pulse-glow"></div>
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
      <div className="absolute top-1/2 right-1/4 w-16 h-16 bg-white/5 rounded-full animate-float"></div>
      
      {/* Premium Badge - Top Right */}
      {isPremiumMember && (
        <div className="absolute top-4 right-4 z-20">
          <Badge className="bg-gradient-to-r from-yellow-500 to-amber-600 text-white border-none px-4 py-2 text-sm font-semibold shadow-lg animate-pulse">
            <Crown className="w-4 h-4 mr-1.5" />
            Membro do Clube Premium
          </Badge>
        </div>
      )}
      
      <div className="relative z-10">
        <div className="flex items-center gap-4 mb-6">
          <div className="p-3 bg-white/20 rounded-xl animate-scale-bounce">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h1 className="text-3xl font-bold">{message.title} {message.icon}</h1>
              {isPremiumMember && <span className="text-2xl animate-pulse">⭐</span>}
            </div>
            <p className="text-white/90 text-lg">{message.subtitle}</p>
          </div>
        </div>
        
        <div className="bg-white/10 rounded-xl p-4 mb-6 backdrop-blur-sm">
          <p className="text-lg leading-relaxed text-white/95 font-medium">
            ✨ {message.motivation}
          </p>
        </div>
        
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-2">
            <div className="p-2 bg-white/20 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium">Crescimento Contínuo</span>
          </div>
          <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-2">
            <div className="p-2 bg-white/20 rounded-lg">
              <Target className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium">Foco no Resultado</span>
          </div>
          <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-2">
            <div className="p-2 bg-white/20 rounded-lg">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium">Energia Positiva</span>
          </div>
        </div>
      </div>
    </div>
  );
}