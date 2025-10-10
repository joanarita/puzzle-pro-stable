import { useState, useCallback } from "react";

export interface MotivationalMessage {
  id: string;
  message: string;
  type: 'success' | 'achievement' | 'progress' | 'magic' | 'encouragement';
  timestamp: number;
}

const motivationalPhrases = {
  success: [
    "Excelente trabalho! Cada passo conta na jornada do sucesso! 🌟",
    "Perfeito! Você está no caminho certo para grandes conquistas!",
    "Fantástico! Sua dedicação está fazendo toda a diferença!",
    "Muito bem! Continue assim e os resultados serão extraordinários!",
  ],
  achievement: [
    "🏆 Parabéns! Você desbloqueou uma nova conquista!",
    "Incrível! Mais uma meta alcançada com sucesso!", 
    "🎯 Bulls-eye! Você acertou em cheio mais uma vez!",
    "Excepcional! Seu desempenho está simplesmente brilhante!",
  ],
  progress: [
    "Progresso confirmado! Cada ação aproxima você do objetivo! 📈",
    "Ótimo avanço! Sua jornada está ganhando momentum!",
    "Movimento positivo detectado! Continue nessa direção!",
    "Evolução constante! Você está construindo algo especial!",
  ],
  magic: [
    "✨ Peças conectadas! Um padrão oculto foi revelado.",
    "🔮 Energia positiva ativada! Você está no fluxo ideal!",
    "Sincronicidade perfeita! Tudo está se alinhando para você!",
    "Momento mágico capturado! Sua dedicação criou algo único!",
  ],
  encouragement: [
    "Hmm... parece que falta um detalhe. Ajuste e siga em frente! 🚀",
    "Quase lá! Cada tentativa é um aprendizado valioso!",
    "Não desista agora! Grandes conquistas exigem persistência!",
    "Respire fundo e tente novamente. Você tem tudo para vencer!",
  ],
};

export function useMotivationalMessages() {
  const [activeMessages, setActiveMessages] = useState<MotivationalMessage[]>([]);

  const showMessage = useCallback((type: MotivationalMessage['type'], customMessage?: string) => {
    const phrases = motivationalPhrases[type];
    const message = customMessage || phrases[Math.floor(Math.random() * phrases.length)];
    
    const newMessage: MotivationalMessage = {
      id: Math.random().toString(36).substr(2, 9),
      message,
      type,
      timestamp: Date.now(),
    };

    setActiveMessages(prev => [...prev, newMessage]);

    // Auto-remove after 4 seconds
    setTimeout(() => {
      setActiveMessages(prev => prev.filter(msg => msg.id !== newMessage.id));
    }, 4000);

    return newMessage.id;
  }, []);

  const removeMessage = useCallback((id: string) => {
    setActiveMessages(prev => prev.filter(msg => msg.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setActiveMessages([]);
  }, []);

  // Quick helpers for common scenarios
  const showSuccess = useCallback((message?: string) => 
    showMessage('success', message), [showMessage]);
  
  const showAchievement = useCallback((message?: string) => 
    showMessage('achievement', message), [showMessage]);
  
  const showProgress = useCallback((message?: string) => 
    showMessage('progress', message), [showMessage]);
  
  const showMagic = useCallback((message?: string) => 
    showMessage('magic', message), [showMessage]);
  
  const showEncouragement = useCallback((message?: string) => 
    showMessage('encouragement', message), [showMessage]);

  return {
    activeMessages,
    showMessage,
    removeMessage,
    clearAll,
    showSuccess,
    showAchievement,
    showProgress,
    showMagic,
    showEncouragement,
  };
}