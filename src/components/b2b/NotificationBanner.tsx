
import { ElementType } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Info, TrendingUp } from "lucide-react";
import { B2BPartner, B2BDirectDeal } from "@/hooks/useCRMB2B";

interface NotificationBannerProps {
  partners: B2BPartner[];
  directDeals: B2BDirectDeal[];
}

export function NotificationBanner({ partners, directDeals }: NotificationBannerProps) {
  const getNotifications = () => {
    const notifications: Array<{
      type: 'warning' | 'info' | 'success';
      message: string;
      icon: ElementType;
    }> = [];

    // Check for stagnant partners (created more than 30 days ago and still "novo")
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const stagnantPartners = partners.filter(partner => 
      partner.estado === 'prospeccao' && 
      new Date(partner.created_at) < thirtyDaysAgo
    );

    if (stagnantPartners.length > 0) {
      notifications.push({
        type: 'warning',
        message: `${stagnantPartners.length} parceiro(s) parado(s) há mais de 30 dias`,
        icon: AlertTriangle
      });
    }

    // Check for concentration risk (more than 70% in closed state)
    const closedPartners = partners.filter(p => p.estado === 'fechado_ganho');
    const totalPartners = partners.length;
    
    if (totalPartners > 0 && closedPartners.length / totalPartners > 0.7) {
      notifications.push({
        type: 'info',
        message: `Tens ${Math.round((closedPartners.length / totalPartners) * 100)}% dos parceiros concentrados em "Fechado"`,
        icon: Info
      });
    }

    // Check for recent successes
    const recentlyClosedDeals = directDeals.filter(deal => 
      deal.estado === 'fechado' && 
      new Date(deal.created_at) > thirtyDaysAgo
    );

    if (recentlyClosedDeals.length > 0) {
      notifications.push({
        type: 'success',
        message: `Parabéns! ${recentlyClosedDeals.length} negócio(s) direto(s) fechado(s) este mês! 🎉`,
        icon: TrendingUp
      });
    }

    // Check for negotiation opportunities
    const partnersInNegotiation = partners.filter(p => p.estado === 'proposta');
    if (partnersInNegotiation.length > 0) {
      notifications.push({
        type: 'info',
        message: `${partnersInNegotiation.length} parceiro(s) em negociação - acompanha de perto!`,
        icon: Info
      });
    }

    return notifications;
  };

  const notifications = getNotifications();

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      {notifications.map((notification, index) => {
        const Icon = notification.icon;
        return (
          <Alert key={index} className={`
            ${notification.type === 'warning' ? 'border-yellow-500 bg-yellow-50' : ''}
            ${notification.type === 'info' ? 'border-blue-500 bg-blue-50' : ''}
            ${notification.type === 'success' ? 'border-green-500 bg-green-50' : ''}
          `}>
            <Icon className="h-4 w-4" />
            <AlertDescription className="flex items-center gap-2">
              {notification.message}
              <Badge variant={
                notification.type === 'warning' ? 'destructive' : 
                notification.type === 'success' ? 'default' : 'secondary'
              }>
                {notification.type === 'warning' ? 'Atenção' : 
                 notification.type === 'success' ? 'Sucesso' : 'Info'}
              </Badge>
            </AlertDescription>
          </Alert>
        );
      })}
    </div>
  );
}