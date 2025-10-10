import { Card, CardContent } from "@/components/ui/card";
import { Sparkles } from "lucide-react";
import { useEnchantedEffects } from "@/hooks/useEnchantedEffects";
import { useEffect, useState } from "react";

export function MotivationalBanner() {
  const { getMotivationalMessage } = useEnchantedEffects();
  const [message, setMessage] = useState("");
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // Gerar mensagem ao montar
    setMessage(getMotivationalMessage());
    
    // Atualizar mensagem a cada 30 segundos
    const interval = setInterval(() => {
      setIsVisible(false);
      setTimeout(() => {
        setMessage(getMotivationalMessage());
        setIsVisible(true);
      }, 500);
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  return (
    <Card className={`bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20 transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Sparkles className="h-6 w-6 text-primary animate-pulse" />
          <p className="text-lg font-medium">{message}</p>
        </div>
      </CardContent>
    </Card>
  );
}
