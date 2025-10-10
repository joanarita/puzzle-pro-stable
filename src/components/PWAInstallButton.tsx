import { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PWAInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallButton, setShowInstallButton] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowInstallButton(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    // Verificar se já está instalado
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setShowInstallButton(false);
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      toast.success('Puzzle Pro instalado com sucesso! 🎉');
      setShowInstallButton(false);
    }

    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowInstallButton(false);
    toast.info('Podes instalar o Puzzle Pro a qualquer momento.');
  };

  if (!showInstallButton) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 duration-500">
      <div 
        className="flex items-center gap-3 px-4 py-3 rounded-xl backdrop-blur-md border shadow-xl"
        style={{
          background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--primary) / 0.8) 100%)',
          borderColor: 'hsl(var(--primary) / 0.3)',
          boxShadow: '0 8px 32px hsl(var(--primary) / 0.4)'
        }}
      >
        <div className="flex-1">
          <p className="text-sm font-semibold text-white">Instalar Puzzle Pro</p>
          <p className="text-xs text-white/80">Acesso rápido e offline</p>
        </div>
        <Button
          size="sm"
          onClick={handleInstallClick}
          className="gap-2 bg-white text-primary hover:bg-white/90"
        >
          <Download className="w-4 h-4" />
          Instalar
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={handleDismiss}
          className="text-white hover:bg-white/10 h-8 w-8 p-0"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
