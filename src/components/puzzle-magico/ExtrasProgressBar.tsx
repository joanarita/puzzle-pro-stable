import { motion } from "framer-motion";
import { Sparkles, Crown } from "lucide-react";
import { usePremiumUserExtras } from "@/hooks/usePremiumUserExtras";

interface ExtrasProgressBarProps {
  isPremiumMember: boolean;
}

export function ExtrasProgressBar({ isPremiumMember }: ExtrasProgressBarProps) {
  const { achievedExtras, currentPercentage, isAtMaximum } = usePremiumUserExtras();

  if (!isPremiumMember) return null;

  const extrasCount = achievedExtras.length;
  const progressPercent = currentPercentage * 100 / 0.35 * 100;

  return (
    <div className="space-y-3">
      {/* Progress Bar */}
      <div className="relative">
        <div className="h-6 bg-muted rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="h-full bg-gradient-to-r from-yellow-500 via-amber-500 to-yellow-600 relative"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse" />
          </motion.div>
        </div>
        
        {/* Motivational Message */}
        <div className="text-center text-sm font-medium text-primary mt-2">
          {isAtMaximum 
            ? "🎉 Alcançaste o topo! Continua a brilhar!" 
            : extrasCount > 0
            ? "🔥 Já superaste o patamar anterior, continua a crescer!"
            : "💪 Mantém o ritmo! Desbloqueia extras para aumentar a tua partilha."
          }
        </div>
      </div>

      {/* Status Message */}
      {isAtMaximum ? (
        <div className="p-3 rounded-lg bg-gradient-to-r from-yellow-500 to-amber-600 text-white text-center">
          <Crown className="h-5 w-5 mx-auto mb-1" />
          <p className="text-sm font-bold">
            🎉 Alcançaste o topo! Continua a brilhar!
          </p>
        </div>
      ) : (
        <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 text-center">
          <p className="text-sm">
            <strong className="text-primary">Continua!</strong> Desbloqueia mais extras para aumentar a tua partilha.
          </p>
        </div>
      )}
    </div>
  );
}
