import { useEffect, useState } from 'react';
import { Puzzle, Star, Trophy } from 'lucide-react';

interface PuzzlePieceAnimationProps {
  isVisible: boolean;
  puzzleLevel: string;
  onComplete?: () => void;
}

export const PuzzlePieceAnimation = ({ 
  isVisible, 
  puzzleLevel, 
  onComplete 
}: PuzzlePieceAnimationProps) => {
  const [animationPhase, setAnimationPhase] = useState<'entry' | 'glow' | 'exit'>('entry');

  useEffect(() => {
    if (!isVisible) return;

    const timer1 = setTimeout(() => setAnimationPhase('glow'), 300);
    const timer2 = setTimeout(() => setAnimationPhase('exit'), 2000);
    const timer3 = setTimeout(() => {
      onComplete?.();
    }, 2500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [isVisible, onComplete]);

  if (!isVisible) return null;

  const getPuzzleColor = (level: string) => {
    switch (level) {
      case 'Platinum': return 'text-purple-400';
      case 'Gold': return 'text-yellow-400';
      case 'Silver': return 'text-text-tertiary';
      case 'Bronze': return 'text-orange-400';
      default: return 'text-blue-400';
    }
  };

  const puzzleColor = getPuzzleColor(puzzleLevel);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
      {/* Backdrop */}
      <div 
        className={`absolute inset-0 bg-black/20 transition-opacity duration-500 ${
          animationPhase === 'exit' ? 'opacity-0' : 'opacity-100'
        }`} 
      />
      
      {/* Puzzle Piece Animation */}
      <div className="relative">
        {/* Glow Effect */}
        <div 
          className={`absolute inset-0 rounded-full transition-all duration-1000 ${
            animationPhase === 'glow' ? 'scale-150 opacity-40' : 'scale-100 opacity-0'
          } ${puzzleColor.replace('text-', 'bg-')} blur-xl`}
        />
        
        {/* Main Puzzle Piece */}
        <div 
          className={`relative transition-all duration-500 ${
            animationPhase === 'entry' ? 'scale-0 rotate-180 opacity-0' :
            animationPhase === 'glow' ? 'scale-100 rotate-0 opacity-100' :
            'scale-75 rotate-12 opacity-0 translate-y-8'
          }`}
        >
          {/* Background Circle */}
          <div className={`w-24 h-24 rounded-full bg-white/90 flex items-center justify-center shadow-2xl border-4 ${puzzleColor.replace('text-', 'border-')}`}>
            <Puzzle className={`w-12 h-12 ${puzzleColor}`} />
          </div>
          
          {/* Floating Stars */}
          {[...Array(6)].map((_, i) => (
            <Star
              key={i}
              className={`absolute w-3 h-3 ${puzzleColor} transition-all duration-1000 ${
                animationPhase === 'glow' ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                top: `${20 + Math.cos(i * 60 * Math.PI / 180) * 40}px`,
                left: `${20 + Math.sin(i * 60 * Math.PI / 180) * 40}px`,
                animationDelay: `${i * 0.1}s`,
                transform: animationPhase === 'glow' ? 
                  `translate(${Math.cos(i * 60 * Math.PI / 180) * 20}px, ${Math.sin(i * 60 * Math.PI / 180) * 20}px) rotate(${i * 60}deg)` : 
                  'translate(0, 0) rotate(0deg)'
              }}
            />
          ))}
        </div>
        
        {/* Level Badge */}
        <div 
          className={`absolute -bottom-8 left-1/2 transform -translate-x-1/2 transition-all duration-700 delay-300 ${
            animationPhase === 'glow' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <div className="bg-white/95 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg border">
            <div className="flex items-center gap-2">
              <Trophy className={`w-4 h-4 ${puzzleColor}`} />
              <span className="text-sm font-semibold text-gray-800">{puzzleLevel}</span>
            </div>
          </div>
        </div>
        
        {/* Success Text */}
        <div 
          className={`absolute -top-12 left-1/2 transform -translate-x-1/2 text-center transition-all duration-700 delay-500 ${
            animationPhase === 'glow' ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
          }`}
        >
          <div className="bg-white/95 backdrop-blur-sm rounded-lg px-4 py-2 shadow-lg">
            <span className="text-sm font-semibold text-gray-800">Peça Desbloqueada!</span>
          </div>
        </div>
      </div>
    </div>
  );
};