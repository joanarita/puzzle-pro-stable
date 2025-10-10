import { useState } from "react";
import { X, Megaphone, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

interface GlobalNotificationBannerProps {
  message?: string;
  type?: 'motivational' | 'announcement' | 'achievement';
  onDismiss?: () => void;
}

const notificationStyles = {
  motivational: "bg-gradient-motivational",
  announcement: "bg-gradient-energy",
  achievement: "bg-gradient-success",
};

const notificationIcons = {
  motivational: Zap,
  announcement: Megaphone,
  achievement: Zap,
};

const defaultMessages = {
  motivational: "🚀 Cada conquista de hoje constrói o sucesso de amanhã! Continue brilhando!",
  announcement: "📢 Novidades incríveis chegando! Fique atento às próximas atualizações.",
  achievement: "🏆 Parabéns! Você está fazendo a diferença. Continue assim!",
};

export function GlobalNotificationBanner({ 
  message, 
  type = 'motivational',
  onDismiss
}: GlobalNotificationBannerProps) {
  const [isVisible, setIsVisible] = useState(true);
  
  const handleDismiss = () => {
    setIsVisible(false);
    onDismiss?.();
  };

  if (!isVisible) return null;

  const Icon = notificationIcons[type];
  const displayMessage = message || defaultMessages[type];

  return (
    <div className={`${notificationStyles[type]} text-white px-6 py-3 animate-scale-bounce`}>
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1">
          <div className="p-2 bg-white/20 rounded-lg">
            <Icon className="w-4 h-4" />
          </div>
          <p className="text-sm font-medium flex-1">
            {displayMessage}
          </p>
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDismiss}
          className="text-white hover:bg-white/20 h-auto p-1 ml-4"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}