import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Star } from "lucide-react";
import confetti from "canvas-confetti";

interface PuzzleUnlockAnimationProps {
  show: boolean;
  pieceNumber: number;
  onComplete?: () => void;
}

export function PuzzleUnlockAnimation({ 
  show, 
  pieceNumber,
  onComplete 
}: PuzzleUnlockAnimationProps) {
  const [visible, setVisible] = useState(show);

  useEffect(() => {
    if (show) {
      setVisible(true);
      
      // Confetti animation
      const duration = 2000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 3,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#FFD700', '#FFA500', '#FF69B4']
        });
        confetti({
          particleCount: 3,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#FFD700', '#FFA500', '#FF69B4']
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      
      frame();

      // Auto hide after animation
      const timer = setTimeout(() => {
        setVisible(false);
        onComplete?.();
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 180 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            className="relative"
          >
            {/* Glow effect */}
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-yellow-400 via-pink-500 to-purple-600 blur-xl opacity-75 animate-pulse" />
            
            {/* Main card */}
            <div className="relative bg-gradient-to-br from-yellow-400 via-pink-500 to-purple-600 p-1 rounded-2xl">
              <div className="bg-background rounded-xl p-12 text-center space-y-6">
                <motion.div
                  animate={{ 
                    rotate: [0, 10, -10, 10, 0],
                    scale: [1, 1.1, 1.1, 1.1, 1]
                  }}
                  transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 1 }}
                >
                  <Sparkles className="h-24 w-24 mx-auto text-yellow-500" />
                </motion.div>
                
                <div>
                  <h2 className="text-4xl font-bold mb-2 bg-gradient-to-r from-yellow-400 via-pink-500 to-purple-600 bg-clip-text text-transparent">
                    Peça Desbloqueada!
                  </h2>
                  <p className="text-2xl text-muted-foreground">
                    Peça #{pieceNumber}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2">
                  {[...Array(5)].map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <Star className="h-6 w-6 fill-yellow-500 text-yellow-500" />
                    </motion.div>
                  ))}
                </div>

                <p className="text-lg text-muted-foreground">
                  Continua assim! 🚀
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
