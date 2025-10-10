import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, AlertTriangle, CheckCircle, Clock, Zap, Target, X } from 'lucide-react';
import { useB2CModule } from '@/hooks/useB2CModule';
import { useAuth } from '@/hooks/useAuth';

interface Notification {
  id: string;
  type: 'warning' | 'info' | 'success' | 'urgent';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  actionRequired?: boolean;
}

export const AINotifications = () => {
  const { contratosDiarios, redeMGM, tarefas } = useB2CModule();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    generateAINotifications();
  }, [contratosDiarios, redeMGM, tarefas]);

  const generateAINotifications = () => {
    const newNotifications: Notification[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Verificar se não registou produção hoje
    const registoHoje = contratosDiarios.find(r => {
      const dataRegisto = new Date(r.data_registo);
      dataRegisto.setHours(0, 0, 0, 0);
      return dataRegisto.getTime() === today.getTime();
    });

    if (!registoHoje) {
      newNotifications.push({
        id: 'no-daily-register',
        type: 'urgent',
        title: 'Registo Diário Pendente',
        message: 'Ainda não registaste a tua produção de hoje. Faz já o registo!',
        timestamp: new Date(),
        read: false,
        actionRequired: true
      });
    }

    // Verificar contactos MGM sem seguimento
    const contactosSemSeguimento = redeMGM.filter(c => {
      if (c.estado !== 'ativo') return false;
      
      const dataContacto = c.data_contacto ? new Date(c.data_contacto) : new Date(c.created_at!);
      const diasSemContacto = Math.floor((today.getTime() - dataContacto.getTime()) / (1000 * 60 * 60 * 24));
      
      return diasSemContacto > 2;
    });

    if (contactosSemSeguimento.length > 0) {
      newNotifications.push({
        id: 'mgm-follow-up',
        type: 'warning',
        title: `${contactosSemSeguimento.length} Contactos MGM sem seguimento`,
        message: `Tens contactos MGM há mais de 2 dias sem follow-up. Reforça a tua rede!`,
        timestamp: new Date(),
        read: false,
        actionRequired: true
      });
    }

    // Verificar tarefas em atraso
    const tarefasAtrasadas = tarefas.filter(t => {
      if (t.estado === 'concluida') return false;
      return new Date(t.prazo) < new Date();
    });

    if (tarefasAtrasadas.length > 0) {
      newNotifications.push({
        id: 'overdue-tasks',
        type: 'urgent',
        title: `${tarefasAtrasadas.length} Tarefas em atraso`,
        message: 'Tens tarefas com prazo ultrapassado. Verifica a tua lista de tarefas.',
        timestamp: new Date(),
        read: false,
        actionRequired: true
      });
    }

    // Verificar progresso da semana
    const inicioSemana = new Date(today);
    inicioSemana.setDate(today.getDate() - today.getDay());
    
    const contratosSemana = contratosDiarios.filter(r => {
      const dataRegisto = new Date(r.data_registo);
      return dataRegisto >= inicioSemana && r.estado === 'aprovado';
    });

    const totalContratosSemana = contratosSemana.reduce((sum, r) => 
      sum + (r.energia || 0) + (r.gas || 0) + (r.at || 0), 0
    );

    if (totalContratosSemana >= 5) {
      newNotifications.push({
        id: 'good-progress',
        type: 'success',
        title: 'Excelente progresso!',
        message: `Já fizeste ${totalContratosSemana} contratos esta semana. Continue assim! 🎯`,
        timestamp: new Date(),
        read: false
      });
    }

    // Sugestões IA baseadas no padrão
    if (redeMGM.length > 0) {
      const taxaConversao = (redeMGM.filter(c => c.estado === 'convertido').length / redeMGM.length) * 100;
      
      if (taxaConversao < 20) {
        newNotifications.push({
          id: 'mgm-improvement',
          type: 'info',
          title: 'Dica IA: Melhora a tua abordagem MGM',
          message: 'A tua taxa de conversão MGM está baixa. Tenta uma abordagem mais personalizada nos contactos.',
          timestamp: new Date(),
          read: false
        });
      }
    }

    setNotifications(newNotifications);
  };

  const markAsRead = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    );
  };

  const dismissNotification = (notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'urgent':
        return <AlertTriangle className="w-5 h-5 text-red-400" />;
      case 'warning':
        return <Clock className="w-5 h-5 text-yellow-400" />;
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'info':
        return <Zap className="w-5 h-5 text-blue-400" />;
      default:
        return <Bell className="w-5 h-5 text-text-secondary" />;
    }
  };

  const getNotificationClass = (type: string) => {
    switch (type) {
      case 'urgent':
        return 'border-red-500/30 bg-red-500/10';
      case 'warning':
        return 'border-yellow-500/30 bg-yellow-500/10';
      case 'success':
        return 'border-green-500/30 bg-green-500/10';
      case 'info':
        return 'border-blue-500/30 bg-blue-500/10';
      default:
        return 'border-gray-500/30 bg-gray-500/10';
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  if (notifications.length === 0) {
    return null;
  }

  return (
    <Card className="border border-purple-500/30 bg-purple-500/10 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-purple-400 flex items-center gap-2">
          <Bell className="w-5 h-5" />
          Centro de Notificações IA
          {unreadCount > 0 && (
            <Badge variant="destructive" className="bg-red-500/20 text-red-400">
              {unreadCount}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {notifications.map((notification) => (
          <Card 
            key={notification.id} 
            className={`${getNotificationClass(notification.type)} ${
              !notification.read ? 'border-l-4 border-l-purple-400' : ''
            }`}
          >
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3 flex-1">
                  {getNotificationIcon(notification.type)}
                  <div className="flex-1">
                    <h4 className="text-white font-medium text-sm">
                      {notification.title}
                    </h4>
                    <p className="text-gray-300 text-xs mt-1">
                      {notification.message}
                    </p>
                    <p className="text-text-tertiary text-xs mt-2">
                      {notification.timestamp.toLocaleTimeString('pt-PT', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </p>
                  </div>
                </div>
                
                <div className="flex gap-1">
                  {!notification.read && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => markAsRead(notification.id)}
                      className="h-6 w-6 p-0 text-text-secondary hover:text-white"
                    >
                      <CheckCircle className="w-3 h-3" />
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => dismissNotification(notification.id)}
                    className="h-6 w-6 p-0 text-text-secondary hover:text-red-400"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              </div>
              
              {notification.actionRequired && (
                <div className="mt-3">
                  <Button 
                    size="sm"
                    className="w-full bg-purple-500/20 border border-purple-500/30 text-purple-400 hover:bg-purple-500/30"
                  >
                    <Target className="w-3 h-3 mr-1" />
                    Ação Necessária
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </CardContent>
    </Card>
  );
};