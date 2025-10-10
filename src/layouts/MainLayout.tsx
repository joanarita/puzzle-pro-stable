import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { UserMenu } from "@/components/UserMenu";
import { GlobalNotificationBanner } from "@/components/GlobalNotificationBanner";
import { HeaderNavigation } from "@/components/HeaderNavigation";
import { PuzzleAssistantFloatingButton } from "@/components/PuzzleAssistantFloatingButton";
import { AlertsBell } from "@/components/AlertsBell";
import { DebugPanel } from "@/components/debug/DebugPanel";
import { PWAInstallButton } from "@/components/PWAInstallButton";

interface MainLayoutProps {
  userRole?: 'comercial' | 'kam' | 'coordenacao' | 'direcao';
}

export default function MainLayout({ userRole = 'comercial' }: MainLayoutProps) {
  useEffect(() => {
    // Register service worker for PWA
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then((registration) => {
          console.log('[PWA] Service Worker registrado com sucesso:', registration);
          
          // Verificar atualizações a cada 60 segundos
          setInterval(() => {
            registration.update();
          }, 60000);
        })
        .catch((registrationError) => {
          console.error('[PWA] Falha no registro do Service Worker:', registrationError);
        });

      // Listener para atualizações do SW
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });
    }
  }, []);

  const isComercialOrKam = userRole === 'comercial' || userRole === 'kam';

  return (
    <>
      {isComercialOrKam ? (
        // Layout para Comercial e KAM (sem sidebar)
        <div className="min-h-screen flex flex-col w-full" style={{ backgroundColor: 'hsl(var(--background))' }}>
          <GlobalNotificationBanner 
            message="🚀 Bem-vindo ao Puzzle Pro! Cada ação aqui é um passo rumo ao extraordinário!"
            type="motivational"
          />
          
          {/* Header */}
          <header 
            className="h-16 flex items-center justify-between px-6 border-b backdrop-blur-md sticky top-0 z-40" 
            style={{ 
              backgroundColor: 'hsl(var(--card))', 
              borderColor: 'hsl(var(--border))',
              boxShadow: 'var(--shadow-card)'
            }}
          >
            <div className="flex items-center gap-3">
              <div 
                className="w-8 h-8 rounded-lg flex items-center justify-center" 
                style={{ 
                  background: 'var(--gradient-primary)',
                  boxShadow: 'var(--shadow-glow)'
                }}
              >
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <div>
                <h1 
                  className="text-xl font-bold" 
                  style={{ 
                    background: 'var(--gradient-primary)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                  }}
                >
                  Puzzle Pro
                </h1>
                <p className="text-xs capitalize" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  {userRole}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div 
                className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium" 
                style={{ 
                  backgroundColor: 'hsl(var(--success-muted))',
                  color: 'hsl(var(--success))',
                  boxShadow: '0 0 10px hsl(var(--success) / 0.3)'
                }}
              >
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: 'hsl(var(--success))' }}></div>
                Conectado
              </div>
              <AlertsBell />
              <UserMenu />
            </div>
          </header>

          {/* Navigation Tabs */}
          <HeaderNavigation userRole={userRole} />

          {/* Main Content */}
          <main className="flex-1 p-6">
            <Outlet />
          </main>

          {/* Puzzle Assistant Floating Button */}
          <PuzzleAssistantFloatingButton />

          {/* PWA Install Button */}
          <PWAInstallButton />

          {/* Debug Panel (only in dev) */}
          <DebugPanel />
        </div>
      ) : (
        // Layout para Coordenação e Direção (com sidebar)
        <SidebarProvider>
          <div className="min-h-screen flex flex-col w-full" style={{ backgroundColor: 'hsl(var(--background))' }}>
            <GlobalNotificationBanner 
              message="🚀 Bem-vindo ao Puzzle Pro! Cada ação aqui é um passo rumo ao extraordinário!"
              type="motivational"
            />
            
            <div className="flex flex-1 w-full">
              <AppSidebar userRole={userRole} />
              
              <div className="flex-1 flex flex-col">
                {/* Header */}
                <header 
                  className="h-16 flex items-center justify-between px-6 border-b backdrop-blur-md" 
                  style={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    borderColor: 'hsl(var(--border))',
                    boxShadow: 'var(--shadow-card)'
                  }}
                >
                  <div className="flex items-center gap-4">
                    <SidebarTrigger className="lg:hidden" style={{ color: 'hsl(var(--foreground))' }} />
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-8 h-8 rounded-lg flex items-center justify-center" 
                        style={{ 
                          background: 'var(--gradient-primary)',
                          boxShadow: 'var(--shadow-glow)'
                        }}
                      >
                        <span className="text-white font-bold text-sm">P</span>
                      </div>
                      <div>
                        <h1 
                          className="text-xl font-bold" 
                          style={{ 
                            background: 'var(--gradient-primary)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent'
                          }}
                        >
                          Puzzle Pro
                        </h1>
                        <p className="text-xs capitalize" style={{ color: 'hsl(var(--muted-foreground))' }}>
                          {userRole === 'coordenacao' ? 'Coordenação' : 'Direção'}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div 
                      className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium" 
                      style={{ 
                        backgroundColor: 'hsl(var(--success-muted))',
                        color: 'hsl(var(--success))',
                        boxShadow: '0 0 10px hsl(var(--success) / 0.3)'
                      }}
                    >
                      <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: 'hsl(var(--success))' }}></div>
                      Conectado
                    </div>
                    <AlertsBell />
                    <UserMenu />
                  </div>
                </header>

                {/* Main Content */}
                <main className="flex-1 p-6">
                  <Outlet />
                </main>
              </div>
            </div>

            {/* Puzzle Assistant Floating Button */}
            <PuzzleAssistantFloatingButton />

            {/* PWA Install Button */}
            <PWAInstallButton />

            {/* Debug Panel (only in dev) */}
            <DebugPanel />
          </div>
        </SidebarProvider>
      )}
    </>
  );
}
