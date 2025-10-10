import { useMotivational } from "@/components/MotivationalMessagesProvider";
import { useToast } from "@/hooks/use-toast";

export function useEnchantedActions() {
  const { showSuccess, showAchievement, showProgress, showMagic, showEncouragement } = useMotivational();
  const { toast } = useToast();

  const enchantedToast = {
    success: (title: string, description?: string) => {
      showSuccess();
      toast({
        title: `✨ ${title}`,
        description: description || "Fantástico! Você está brilhando!",
        variant: "default",
      });
    },
    
    error: (title: string, description?: string) => {
      showEncouragement();
      toast({
        title: `🚀 ${title}`,
        description: description || "Hmm... parece que falta um detalhe. Ajuste e siga em frente!",
        variant: "destructive",
      });
    },
    
    achievement: (title: string, description?: string) => {
      showAchievement();
      toast({
        title: `🏆 ${title}`,
        description: description || "Parabéns! Você desbloqueou uma conquista!",
      });
    },
    
    progress: (title: string, description?: string) => {
      showProgress();
      toast({
        title: `📈 ${title}`,
        description: description || "Progresso confirmado! Cada passo conta!",
      });
    },
    
    magic: (title: string, description?: string) => {
      showMagic();
      toast({
        title: `🔮 ${title}`,
        description: description || "Energia positiva ativada! Você está no fluxo ideal!",
      });
    }
  };

  const enchantedActions = {
    // Common success actions
    created: (item: string) => enchantedToast.success(
      "Criação Realizada!",
      `${item} foi criado com sucesso. Sua organização está evoluindo!`
    ),
    
    updated: (item: string) => enchantedToast.success(
      "Atualização Concluída!",
      `${item} foi atualizado. Cada melhoria conta na jornada!`
    ),
    
    deleted: (item: string) => enchantedToast.achievement(
      "Limpeza Estratégica!",
      `${item} foi removido. Espaço criado para novas conquistas!`
    ),
    
    saved: (item?: string) => enchantedToast.progress(
      "Progresso Salvo!",
      `${item ? item + ' ' : ''}Suas alterações estão seguras. Continue construindo!`
    ),
    
    // Special actions
    login: () => enchantedToast.magic(
      "Bem-vindo de Volta!",
      "Que bom ter você aqui! Hora de fazer acontecer!"
    ),
    
    logout: () => enchantedToast.success(
      "Até Logo!",
      "Descanso merecido. Volte sempre que quiser conquistar mais!"
    ),
    
    // Error handling with positive spin
    networkError: () => enchantedToast.error(
      "Conexão Instável",
      "Verificando conexão... Sua persistência será recompensada!"
    ),
    
    validationError: (field?: string) => enchantedToast.error(
      "Pequeno Ajuste Necessário",
      `${field ? field + ' precisa de atenção.' : ''} Quase lá, só mais um detalhe!`
    ),
    
    // Motivational boosters
    milestone: (achievement: string) => enchantedToast.achievement(
      "Marco Alcançado!",
      `🎯 ${achievement} - Você está construindo algo incrível!`
    ),
    
    puzzle: (piece: string) => enchantedToast.magic(
      "Peça do Puzzle Conectada!",
      `${piece} se encaixou perfeitamente. O padrão está se revelando!`
    ),
  };

  return {
    enchantedToast,
    enchantedActions,
    showSuccess,
    showAchievement,
    showProgress,
    showMagic,
    showEncouragement,
  };
}