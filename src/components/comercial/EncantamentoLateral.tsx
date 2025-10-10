import { useState, useEffect } from 'react';
import { Sparkles, Star, Rocket, Target, Crown, Gem, Zap } from 'lucide-react';

const frasesEncantamento = [
  "✨ Encanta-te com cada conquista!",
  "🚀 A próxima vitória está ao teu alcance!",
  "🌟 Cada cliente é uma estrela no teu puzzle!",
  "⚡ Energia positiva gera resultados mágicos!",
  "🎯 Cada objetivo é uma nova aventura!",
  "👑 Tu és o mestre das tuas conquistas!",
  "💎 Cada esforço é um diamante a brilhar!"
];

export const EncantamentoLateral = () => {
  const [fraseAtual, setFraseAtual] = useState(0);
  const [iconeAtual, setIconeAtual] = useState(0);

  const icones = [Sparkles, Star, Rocket, Target, Crown, Gem, Zap];

  useEffect(() => {
    const intervalFrase = setInterval(() => {
      setFraseAtual(prev => (prev + 1) % frasesEncantamento.length);
    }, 4000);

    const intervalIcone = setInterval(() => {
      setIconeAtual(prev => (prev + 1) % icones.length);
    }, 2000);

    return () => {
      clearInterval(intervalFrase);
      clearInterval(intervalIcone);
    };
  }, []);

  const IconeAtual = icones[iconeAtual];

  return (
    <div className="fixed bottom-6 left-6 z-40 pointer-events-none">
      <div className="bg-gradient-primary text-white px-4 py-3 rounded-2xl shadow-glow animate-float backdrop-blur-sm border border-white/20">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/20 rounded-full animate-scale-bounce">
            <IconeAtual className="w-4 h-4" />
          </div>
          <p className="text-sm font-medium max-w-48 leading-relaxed">
            {frasesEncantamento[fraseAtual]}
          </p>
        </div>
      </div>
    </div>
  );
};