import { useRegistosDiarios } from "@/hooks/useRegistosDiarios";
import { useB2CTasks } from "@/hooks/useB2CTasks";
import { Badge } from "@/components/ui/badge";

export function RegistosNotificationBadge() {
  const { contratosPendentes, registoHoje } = useRegistosDiarios();
  const { pendingTasks } = useB2CTasks();

  // Check if today's registro is incomplete (missing key data)
  const hasIncompleteRegisto = !registoHoje || (
    registoHoje.contratos_energia === 0 && 
    registoHoje.contratos_gas === 0 && 
    registoHoje.contratos_solares === 0
  );

  const totalNotifications = contratosPendentes + (hasIncompleteRegisto ? 1 : 0) + pendingTasks.length;

  if (totalNotifications === 0) return null;

  return (
    <Badge 
      variant="destructive" 
      className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs animate-pulse"
    >
      {totalNotifications}
    </Badge>
  );
}
