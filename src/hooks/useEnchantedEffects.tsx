import { useEffect } from "react";
import confetti from "canvas-confetti";
import { useAuth } from "./useAuth";

// Som de conquista (usando Web Audio API)
const playAchievementSound = () => {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  
  // Criar som de conquista agradável
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
  oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1); // E5
  oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2); // G5
  
  gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
  
  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + 0.5);
};

// Som de moeda
const playCoinSound = () => {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.1);
  
  gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
  
  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + 0.15);
};

export interface EnchantedEffects {
  // Efeitos de puzzle
  triggerPuzzleUnlock: () => void;
  
  // Efeitos de moedas
  triggerCoinAnimation: (count?: number) => void;
  
  // Mensagens motivacionais personalizadas
  getMotivationalMessage: () => string;
  
  // Sons
  playAchievement: () => void;
  playCoin: () => void;
}

export function useEnchantedEffects(): EnchantedEffects {
  const { profile } = useAuth();

  const triggerPuzzleUnlock = () => {
    // Confetti dourado para desbloqueio de puzzle
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#FFD700", "#FFA500", "#FF8C00", "#FFFF00"],
    });
    
    // Som de conquista
    playAchievementSound();
    
    // Efeito de brilho adicional após 200ms
    setTimeout(() => {
      confetti({
        particleCount: 30,
        spread: 40,
        origin: { y: 0.5 },
        colors: ["#FFFFFF", "#FFD700"],
      });
    }, 200);
  };

  const triggerCoinAnimation = (count: number = 1) => {
    // Som de moeda
    playCoinSound();
    
    // Animação de moedas caindo
    const duration = 15 * count; // duração baseada na quantidade
    const end = Date.now() + duration * 100;
    
    const frame = () => {
      confetti({
        particleCount: 2,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.4 },
        colors: ["#FFD700", "#FFA500"],
      });
      
      confetti({
        particleCount: 2,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.4 },
        colors: ["#FFD700", "#FFA500"],
      });
      
      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    
    frame();
  };

  const getMotivationalMessage = (): string => {
    const role = profile?.role;
    
    const messages: Record<string, string[]> = {
      comercial: [
        "🔥 A tua energia está a transformar resultados!",
        "⚡ Cada conversa é uma nova oportunidade de brilhar!",
        "🎯 Foco total! Estás no caminho certo para a próxima meta!",
        "💪 A persistência é a tua melhor aliada — continua!",
        "🌟 O teu entusiasmo contagia. Mais um esforço!",
        "🚀 Cada 'sim' começa com a tua confiança!",
        "✨ Lembra-te: grandes vendedores criam valor, não vendem!",
        "🎖️ Estás a construir algo maior que contratos — estás a criar relações!",
      ],
      kam: [
        "🎯 Estratégia e execução: a combinação perfeita!",
        "💼 Os teus parceiros confiam em ti. Mantém o foco!",
        "📊 Dados + Relacionamento = Sucesso sustentável.",
        "🤝 A tua visão estratégica faz a diferença!",
        "⚖️ Equilibrar volume e margem é a tua arte!",
        "🔍 Cada análise aproxima-te do próximo grande negócio!",
        "💡 A inovação começa com a tua capacidade de ouvir!",
        "🏆 Os teus resultados falam por si — continua a liderar!",
      ],
      coordenacao: [
        "👥 A tua liderança inspira toda a equipa!",
        "⚙️ Coordenar é transformar potencial em performance!",
        "📈 Os números mostram: a tua gestão funciona!",
        "🎓 Desenvolver pessoas é o teu superpoder!",
        "🔧 Ajustes estratégicos no momento certo = Excelência!",
        "🌐 A visão global com ação local é a tua força!",
        "💬 A tua comunicação une e motiva. Continue!",
        "🎯 Metas claras + Equipa motivada = Sucesso garantido!",
      ],
      direcao: [
        "👑 A visão estratégica define o futuro da empresa!",
        "📊 Decisões baseadas em dados criam vantagem competitiva!",
        "🎯 ROI positivo é reflexo da tua liderança!",
        "💎 Transformar desafios em oportunidades é a tua marca!",
        "🌟 A inovação começa no topo — e tu liderás-la!",
        "⚖️ Equilibrar crescimento com sustentabilidade é arte!",
        "🚀 A empresa cresce porque tu defines o rumo certo!",
        "🏆 Resultados consistentes provam a eficácia da estratégia!",
      ],
    };
    
    const roleMessages = messages[role || "comercial"] || messages.comercial;
    return roleMessages[Math.floor(Math.random() * roleMessages.length)];
  };

  return {
    triggerPuzzleUnlock,
    triggerCoinAnimation,
    getMotivationalMessage,
    playAchievement: playAchievementSound,
    playCoin: playCoinSound,
  };
}
