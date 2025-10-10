import { useState, useEffect } from "react";
import { CheckCircle, Sparkles, Trophy, Star } from "lucide-react";

interface MotivationalFeedbackProps {
  message: string;
  type?: 'success' | 'achievement' | 'progress' | 'magic' | 'encouragement';
  onComplete?: () => void;
}

const feedbackStyles = {
  success: "bg-gradient-success",
  achievement: "bg-gradient-energy", 
  progress: "bg-gradient-primary",
  magic: "bg-gradient-magic",
  encouragement: "bg-gradient-accent",
};

const feedbackIcons = {
  success: CheckCircle,
  achievement: Trophy,
  progress: Sparkles,
  magic: Star,
  encouragement: Sparkles,
};

export function MotivationalFeedback({ 
  message, 
  type = 'success',
  onComplete
}: MotivationalFeedbackProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [confetti, setConfetti] = useState<number[]>([]);

  useEffect(() => {
    // Create confetti effect
    if (type === 'achievement' || type === 'magic') {
      const confettiArray = Array.from({ length: 12 }, (_, i) => i);
      setConfetti(confettiArray);
    }

    // Auto-dismiss after 3 seconds
    const timer = setTimeout(() => {
      setIsVisible(false);
      onComplete?.();
    }, 3000);

    return () => clearTimeout(timer);
  }, [type, onComplete]);

  if (!isVisible) return null;

  const Icon = feedbackIcons[type];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
      {/* Confetti particles */}
      {confetti.map((i) => (
        <div
          key={i}
          className={`absolute w-3 h-3 ${feedbackStyles[type]} rounded animate-confetti`}
          style={{
            left: `${50 + (Math.random() - 0.5) * 40}%`,
            top: `${50 + (Math.random() - 0.5) * 40}%`,
            animationDelay: `${Math.random() * 0.5}s`,
          }}
        />
      ))}
      
      {/* Main feedback card */}
      <div className={`${feedbackStyles[type]} text-white rounded-2xl p-6 shadow-glow animate-scale-bounce max-w-md mx-4`}>
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-white/20 rounded-full animate-pulse-glow">
              <Icon className="w-8 h-8" />
            </div>
          </div>
          
          <h3 className="text-xl font-bold mb-2">Fantástico!</h3>
          <p className="text-white/90 leading-relaxed">
            {message}
          </p>
          
          <div className="mt-4 flex justify-center">
            <div className="flex gap-1">
              {[...Array(3)].map((_, i) => (
                <Star 
                  key={i} 
                  className="w-4 h-4 fill-current animate-pulse" 
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}