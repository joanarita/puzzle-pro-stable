import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { pt } from "date-fns/locale";

export const AlertsBell = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const userId = profile?.user_id;

  // Fetch count
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['alertas-gerados-bell-count', userId],
    queryFn: async () => {
      if (!userId) return 0;
      const { data, error } = await supabase
        .rpc('alertas_gerados_count_ativos', { p_user: userId });
      if (error) throw error;
      return data || 0;
    },
    enabled: !!userId,
  });

  // Fetch last 10 notifications
  const { data: notifications = [] } = useQuery({
    queryKey: ['alertas-gerados-bell', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('alertas_gerados')
        .select('*')
        .eq('utilizador_destino', userId)
        .eq('estado', 'ativo')
        .in('tipo', ['tarefa', 'notificacao'])
        .order('criado_em', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
  });

  const markAsRead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('alertas_gerados')
        .update({ estado: 'resolvido', resolvido_em: new Date().toISOString(), resolvido_por: userId })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertas-gerados-bell'] });
      queryClient.invalidateQueries({ queryKey: ['alertas-gerados-bell-count'] });
    },
  });

  const markAllAsRead = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('alertas_gerados')
        .update({ estado: 'resolvido', resolvido_em: new Date().toISOString(), resolvido_por: userId })
        .eq('utilizador_destino', userId)
        .eq('estado', 'ativo');
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertas-gerados-bell'] });
      queryClient.invalidateQueries({ queryKey: ['alertas-gerados-bell-count'] });
    },
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critica':
      case 'alta':
        return 'bg-destructive';
      case 'media':
        return 'bg-warning';
      case 'baixa':
        return 'bg-muted';
      default:
        return 'bg-muted';
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          <span className={cn(
            "absolute -top-1 -right-1 h-5 w-5 rounded-full text-xs flex items-center justify-center font-bold",
            unreadCount > 0 
              ? "bg-destructive text-destructive-foreground animate-pulse" 
              : "bg-muted text-muted-foreground"
          )}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex justify-between items-center">
          <span>Alertas & Notificações</span>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => markAllAsRead.mutate()}
              className="text-xs"
            >
              Marcar todas como lidas
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ScrollArea className="h-[400px]">
          {notifications && notifications.length > 0 ? (
            (notifications ?? []).map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className="flex flex-col items-start p-4 cursor-pointer"
                onClick={() => markAsRead.mutate(notification.id)}
              >
                <div className="flex items-start gap-3 w-full">
                  <div className={`w-2 h-2 rounded-full mt-2 ${
                    getPriorityColor(notification.prioridade)
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm">{notification.titulo}</p>
                      <Badge variant="secondary" className="text-xs">Nova</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {notification.mensagem}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline" className="text-xs">
                        {notification.tipo}
                      </Badge>
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(notification.criado_em), {
                          addSuffix: true,
                          locale: pt,
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              </DropdownMenuItem>
            ))
          ) : (
            <div className="text-center py-8">
              <Bell className="mx-auto h-12 w-12 mb-4 text-text-tertiary" />
              <p className="text-text-secondary font-medium">Sem alertas no momento</p>
              <p className="text-text-tertiary text-sm mt-1">Estás a par de tudo! ✨</p>
            </div>
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
