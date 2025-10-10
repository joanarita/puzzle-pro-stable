import { useState } from 'react';
import { Bell, BellRing, Check, X, Clock, AlertTriangle, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useB2BNotifications } from '@/hooks/useB2BNotifications';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function NotificationBell() {
  const { notifications, stats, markAsRead, markAsActed, dismissNotification, markAllAsRead } = useB2BNotifications();
  const [isOpen, setIsOpen] = useState(false);

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'high':
        return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      default:
        return <Clock className="h-4 w-4 text-blue-500" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'border-l-red-500 bg-red-50';
      case 'high':
        return 'border-l-orange-500 bg-orange-50';
      default:
        return 'border-l-blue-500 bg-blue-50';
    }
  };

  const getActionButtons = (notification: any) => (
    <div className="flex gap-2 mt-3">
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          markAsRead(notification.id);
          if (notification.related_type === 'partner') {
            window.location.href = '/kam/crm-b2b';
          } else if (notification.related_type === 'contract') {
            window.location.href = '/kam/crm-b2b';
          }
        }}
      >
        <Eye className="h-3 w-3 mr-1" />
        Ver CRM
      </Button>
      <Button
        size="sm"
        onClick={() => markAsActed(notification.id, 'contacted')}
      >
        <Check className="h-3 w-3 mr-1" />
        Contactado
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => dismissNotification(notification.id)}
      >
        <X className="h-3 w-3" />
      </Button>
    </div>
  );

  const unreadNotifications = notifications.filter(n => n.status === 'unread');
  const readNotifications = notifications.filter(n => n.status === 'read');
  const actedNotifications = notifications.filter(n => n.status === 'acted');

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          {stats.unread > 0 ? (
            <BellRing className="h-5 w-5 text-orange-500" />
          ) : (
            <Bell className="h-5 w-5" />
          )}
          {stats.unread > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {stats.unread > 99 ? '99+' : stats.unread}
            </Badge>
          )}
        </Button>
      </SheetTrigger>

      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notificações CRM B2B
            </SheetTitle>
            {stats.unread > 0 && (
              <Button size="sm" variant="outline" onClick={markAllAsRead}>
                Marcar todas como lidas
              </Button>
            )}
          </div>
          
          <div className="grid grid-cols-3 gap-4 mt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
              <div className="text-xs text-muted-foreground">Total</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{stats.unread}</div>
              <div className="text-xs text-muted-foreground">Não Lidas</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.high_priority}</div>
              <div className="text-xs text-muted-foreground">Urgentes</div>
            </div>
          </div>
        </SheetHeader>

        <Tabs defaultValue="unread" className="mt-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="unread" className="relative">
              Não Lidas
              {stats.unread > 0 && (
                <Badge variant="destructive" className="ml-2 h-5 w-5 text-xs p-0">
                  {stats.unread}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="read">Lidas</TabsTrigger>
            <TabsTrigger value="acted">Ação Tomada</TabsTrigger>
          </TabsList>

          <TabsContent value="unread">
            <ScrollArea className="h-[calc(100vh-300px)]">
              <div className="space-y-3">
                {unreadNotifications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Nenhuma notificação não lida
                  </div>
                ) : (
                  unreadNotifications.map((notification) => (
                    <div 
                      key={notification.id}
                      className={`p-4 border-l-4 rounded-lg ${getPriorityColor(notification.priority)}`}
                    >
                      <div className="flex items-start gap-3">
                        {getPriorityIcon(notification.priority)}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-medium text-sm">{notification.title}</h4>
                            <Badge variant="outline" className="text-xs">
                              {notification.type.replace('_', ' ')}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {notification.message}
                          </p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {formatDistanceToNow(new Date(notification.created_at), { 
                              addSuffix: true, 
                              locale: ptBR 
                            })}
                          </p>
                          {getActionButtons(notification)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="read">
            <ScrollArea className="h-[calc(100vh-300px)]">
              <div className="space-y-3">
                {readNotifications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Nenhuma notificação lida
                  </div>
                ) : (
                  readNotifications.map((notification) => (
                    <div 
                      key={notification.id}
                      className="p-4 border border-gray-200 rounded-lg bg-gray-50"
                    >
                      <div className="flex items-start gap-3">
                        {getPriorityIcon(notification.priority)}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-medium text-sm text-muted-foreground">{notification.title}</h4>
                            <Badge variant="secondary" className="text-xs">
                              Lida
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {notification.message}
                          </p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {formatDistanceToNow(new Date(notification.created_at), { 
                              addSuffix: true, 
                              locale: ptBR 
                            })}
                          </p>
                          {getActionButtons(notification)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="acted">
            <ScrollArea className="h-[calc(100vh-300px)]">
              <div className="space-y-3">
                {actedNotifications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Nenhuma ação tomada ainda
                  </div>
                ) : (
                  actedNotifications.map((notification) => (
                    <div 
                      key={notification.id}
                      className="p-4 border border-green-200 rounded-lg bg-green-50"
                    >
                      <div className="flex items-start gap-3">
                        <Check className="h-4 w-4 text-green-500" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-medium text-sm text-green-700">{notification.title}</h4>
                            <Badge variant="default" className="text-xs bg-green-600">
                              {notification.action_type}
                            </Badge>
                          </div>
                          <p className="text-sm text-green-600 mt-1">
                            {notification.message}
                          </p>
                          <p className="text-xs text-green-500 mt-2">
                            Ação tomada {formatDistanceToNow(new Date(notification.action_taken_at!), { 
                              addSuffix: true, 
                              locale: ptBR 
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}