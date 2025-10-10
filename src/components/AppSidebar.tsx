import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Network,
  Building2,
  Bell,
  BarChart3,
  Users,
  Settings,
  Home,
  Shield,
  Store,
  ArrowRightLeft,
  Puzzle,
  FileText
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

interface AppSidebarProps {
  userRole: 'comercial' | 'kam' | 'coordenacao' | 'direcao';
}

const menuItems = {
  comercial: [
    { title: "Dashboard", url: "/comercial/dashboard", icon: Home },
    { title: "Registos", url: "/comercial/registos", icon: FileText },
    { title: "Rede MGM", url: "/comercial/rede-mgm", icon: Network },
    { title: "Puzzle Mágico", url: "/comercial/puzzle-magico", icon: Puzzle },
    { title: "Alertas", url: "/comercial/alertas", icon: Bell },
  ],
  kam: [
    { title: "Dashboard", url: "/kam/dashboard", icon: Home },
    { title: "Registos", url: "/kam/registos", icon: FileText },
    { title: "Rede MGM", url: "/kam/rede-mgm", icon: Network },
    { title: "Puzzle Mágico", url: "/kam/puzzle-magico", icon: Puzzle },
    { title: "CRM B2B", url: "/kam/crm-b2b", icon: Building2 },
    { title: "Simulador B2B", url: "/kam/simulator", icon: BarChart3 },
    { title: "Alertas", url: "/kam/alertas", icon: Bell },
  ],
  coordenacao: [
    { title: "Dashboard", url: "/coordenacao/dashboard", icon: Home },
    { title: "Registos Comerciais", url: "/coordenacao/registos", icon: FileText },
    { title: "Rede MGM Global", url: "/coordenacao/rede-mgm", icon: Network },
    { title: "Puzzle Mágico", url: "/coordenacao/puzzle-magico", icon: Puzzle },
    { title: "Gestão da Equipa", url: "/coordenacao/gestao-equipa", icon: Users },
    { title: "Transferências", url: "/coordenacao/transferencias", icon: ArrowRightLeft },
    { title: "Alertas & Notificações", url: "/coordenacao/alertas", icon: Bell },
    { title: "Relatórios", url: "/coordenacao/relatorios", icon: BarChart3 },
  ],
  direcao: [
    { title: "Dashboard", url: "/direcao/dashboard", icon: Home },
    { title: "Registos Comerciais", url: "/direcao/registos", icon: FileText },
    { title: "Parametrização Estratégica", url: "/direcao/parametrizacao", icon: Settings },
    { title: "Rede MGM Global", url: "/direcao/rede-mgm", icon: Network },
    { title: "Relatórios Globais", url: "/direcao/relatorios", icon: BarChart3 },
    { title: "Gestão de Acessos", url: "/direcao/acessos", icon: Shield },
    { title: "Gestão de Lojas", url: "/direcao/lojas", icon: Store },
    { title: "Estratégia B2B", url: "/direcao/estrategia-b2b", icon: BarChart3 },
    { title: "Alertas & Notificações", url: "/direcao/alertas", icon: Bell },
  ],
};

export function AppSidebar({ userRole }: AppSidebarProps) {
  const { state } = useSidebar();
  const location = useLocation();
  const currentPath = location.pathname;
  
  const collapsed = state === "collapsed";
  const items = menuItems[userRole] || menuItems.comercial;
  
  const isActive = (path: string) => {
    return currentPath === path || (path !== `/${userRole}` && currentPath.startsWith(path));
  };
  
  const getNavClassName = (path: string) => {
    const active = isActive(path);
    return `flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ${
      active 
        ? "text-white shadow-md" 
        : "hover:text-sidebar-foreground"
    }`;
  };

  const getNavStyle = (path: string) => {
    const active = isActive(path);
    return active 
      ? { 
          backgroundColor: 'hsl(var(--sidebar-primary))', 
          color: 'hsl(var(--sidebar-primary-foreground))',
          boxShadow: 'var(--shadow-glow)'
        }
      : { 
          color: 'hsl(var(--sidebar-accent-foreground))',
          ':hover': {
            backgroundColor: 'hsl(var(--sidebar-accent))'
          }
        };
  };

  return (
    <Sidebar className={`${collapsed ? "w-16" : "w-64"} border-r`} 
             style={{ 
               borderColor: 'hsl(var(--sidebar-border))',
               backgroundColor: 'hsl(var(--sidebar-background))'
             }}>
      <SidebarContent style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <div className="p-4">
          {!collapsed && (
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" 
                     style={{ 
                       background: 'var(--gradient-primary)',
                       boxShadow: 'var(--shadow-glow)'
                     }}>
                  <span className="text-white font-bold">P</span>
                </div>
                <div>
                  <h2 className="text-lg font-bold" style={{ color: 'hsl(var(--sidebar-foreground))' }}>Puzzle Pro</h2>
                  <p className="text-xs capitalize" style={{ color: 'hsl(var(--sidebar-accent-foreground))' }}>
                    {userRole === 'coordenacao' ? 'Coordenação' : userRole === 'direcao' ? 'Direção' : userRole}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1 px-3">
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink to={item.url} className={getNavClassName(item.url)} style={getNavStyle(item.url)}>
                      <item.icon className={`${collapsed ? "w-5 h-5" : "w-4 h-4"} flex-shrink-0`} />
                      {!collapsed && <span className="font-medium">{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {!collapsed && (
          <div className="mt-auto p-4">
            <div className="px-3 py-2 rounded-lg border" 
                 style={{ 
                   backgroundColor: 'hsl(var(--sidebar-accent) / 0.3)',
                   borderColor: 'hsl(var(--sidebar-border))',
                   boxShadow: '0 0 10px hsl(var(--accent) / 0.1)'
                 }}>
              <p className="text-xs text-center" style={{ color: 'hsl(var(--sidebar-accent-foreground))' }}>
                ✨ <strong style={{ color: 'hsl(var(--accent))' }}>Encante-se</strong> com cada conquista!
              </p>
            </div>
          </div>
        )}
      </SidebarContent>
    </Sidebar>
  );
}