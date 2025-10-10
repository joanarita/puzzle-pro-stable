
import { NavLink } from 'react-router-dom';
import { Home, FileText, Network, Puzzle, Bell, Building2, BarChart3 } from 'lucide-react';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

interface HeaderNavigationProps {
  userRole: 'comercial' | 'kam';
}

const navigationItems = {
  comercial: [
    { title: 'Dashboard', url: '/comercial/dashboard', icon: Home },
    { title: 'Registos', url: '/comercial/registos', icon: FileText },
    { title: 'Rede MGM', url: '/comercial/rede-mgm', icon: Network },
    { title: 'Puzzle', url: '/comercial/puzzle-magico', icon: Puzzle },
    { title: 'Alertas', url: '/comercial/alertas', icon: Bell },
  ],
  kam: [
    { title: 'Dashboard', url: '/kam/dashboard', icon: Home },
    { title: 'Registos', url: '/kam/registos', icon: FileText },
    { title: 'Rede MGM', url: '/kam/rede-mgm', icon: Network },
    { title: 'Puzzle', url: '/kam/puzzle-magico', icon: Puzzle },
    { title: 'CRM B2B', url: '/kam/crm-b2b', icon: Building2 },
    { title: 'Simulador B2B', url: '/kam/simulator', icon: BarChart3 },
    { title: 'Alertas', url: '/kam/alertas', icon: Bell },
  ],
};

export function HeaderNavigation({ userRole }: HeaderNavigationProps) {
  const items = navigationItems[userRole];

  // Gradient colors based on role
  const gradientStyle = userRole === 'comercial' 
    ? 'linear-gradient(135deg, hsl(220, 90%, 20%) 0%, hsl(280, 70%, 25%) 100%)'  // Blue to Violet
    : 'linear-gradient(135deg, hsl(160, 85%, 25%) 0%, hsl(200, 90%, 30%) 100%)'; // Emerald to Blue

  return (
    <nav 
      className="border-b backdrop-blur-md sticky top-16 z-30" 
      style={{ 
        background: gradientStyle,
        borderColor: 'hsl(var(--border))',
        boxShadow: '0 4px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
      }}
    >
      <ScrollArea className="w-full">
        <div className="flex items-center px-6 h-14">
          {items.map((item) => (
            <NavLink
              key={item.url}
              to={item.url}
              className={({ isActive }) =>
                `group flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-all relative ${
                  isActive
                    ? 'text-white'
                    : 'text-white/70 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="relative">
                    <item.icon 
                      className={`w-4 h-4 flex-shrink-0 transition-all ${
                        isActive ? 'drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'group-hover:scale-110 group-hover:drop-shadow-[0_0_6px_rgba(255,255,255,0.5)]'
                      }`}
                      style={{
                        animation: isActive ? 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' : undefined
                      }}
                    />
                  </div>
                  <span className={isActive ? 'font-bold' : ''}>{item.title}</span>
                  {isActive && (
                    <div
                      className="absolute bottom-0 left-0 right-0 h-1 rounded-t-full animate-pulse"
                      style={{
                        background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.9), transparent)',
                        boxShadow: '0 0 12px rgba(255,255,255,0.8), 0 0 24px rgba(255,255,255,0.4)',
                      }}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </nav>
  );
}
