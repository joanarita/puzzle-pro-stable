import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DollarSign } from "lucide-react";

interface CoinAnimationProps {
  amount: number;
  show: boolean;
}

export function CoinAnimation({ amount, show }: CoinAnimationProps) {
  const [coins, setCoins] = useState<number[]>([]);

  useEffect(() => {
    if (show) {
      setCoins(Array.from({ length: 8 }, (_, i) => i));
    } else {
      setCoins([]);
    }
  }, [show]);

  return (
    <div className="relative">
      <AnimatePresence>
        {coins.map((i) => (
          <motion.div
            key={i}
            initial={{ 
              opacity: 0, 
              scale: 0, 
              x: 0, 
              y: 0,
              rotate: 0 
            }}
            animate={{ 
              opacity: [0, 1, 1, 0],
              scale: [0, 1.2, 1, 0.8],
              x: Math.cos((i * Math.PI * 2) / 8) * 60,
              y: Math.sin((i * Math.PI * 2) / 8) * 60,
              rotate: 360,
            }}
            exit={{ opacity: 0, scale: 0 }}
            transition={{ 
              duration: 1.5, 
              delay: i * 0.1,
              ease: "easeOut" 
            }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 shadow-lg">
              <DollarSign className="h-5 w-5 text-white" />
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        >
          <div className="px-4 py-2 rounded-full bg-gradient-to-r from-yellow-400 to-yellow-600 text-white font-bold text-lg shadow-xl">
            +{amount.toFixed(2)}€
          </div>
        </motion.div>
      )}
    </div>
  );
}
