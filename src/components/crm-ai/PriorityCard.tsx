
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle, 
  Clock, 
  Zap, 
  Target, 
  CheckCircle,
  Eye
} from 'lucide-react';

export interface PriorityItem {
  id: string;
  rank: number;
  title: string;
  action: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  related_id?: string;
  related_type?: 'partner' | 'contract';
  estimated_value?: number;
  days_stalled?: number;
}

interface PriorityCardProps {
  priority: PriorityItem;
  onAction?: (priority: PriorityItem) => void;
  onView?: (priority: PriorityItem) => void;
  className?: string;
}

const urgencyConfig = {
  critical: {
    icon: AlertTriangle,
    color: 'text-red-500',
    bg: 'bg-red-50 border-red-200',
    badge: 'destructive' as const,
  },
  high: {
    icon: Zap,
    color: 'text-orange-500',
    bg: 'bg-orange-50 border-orange-200',
    badge: 'destructive' as const,
  },
  medium: {
    icon: Clock,
    color: 'text-yellow-500',
    bg: 'bg-yellow-50 border-yellow-200',
    badge: 'secondary' as const,
  },
  low: {
    icon: Target,
    color: 'text-blue-500',
    bg: 'bg-blue-50 border-blue-200',
    badge: 'outline' as const,
  },
};

export default function PriorityCard({ 
  priority, 
  onAction, 
  onView, 
  className 
}: PriorityCardProps) {
  const config = urgencyConfig[priority.urgency];
  const Icon = config.icon;

  return (
    <Card className={`hover:shadow-md transition-all duration-200 ${config.bg} ${className}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Rank & Icon */}
          <div className="flex flex-col items-center gap-1">
            <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
              {priority.rank}
            </div>
            <Icon className={`h-4 w-4 ${config.color}`} />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <h4 className="font-medium text-sm leading-tight">
                {priority.title}
              </h4>
              <Badge variant={config.badge} className="text-xs shrink-0">
                {priority.urgency}
              </Badge>
            </div>

            <p className="text-sm text-muted-foreground mb-3 leading-relaxed">
              {priority.action}
            </p>

            {/* Metadata */}
            <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
              {priority.days_stalled && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {priority.days_stalled} dias parado
                </span>
              )}
              {priority.estimated_value && (
                <span className="flex items-center gap-1">
                  <Target className="h-3 w-3" />
                  {priority.estimated_value.toLocaleString()} kWh
                </span>
              )}
              {priority.related_type && (
                <Badge variant="outline" className="text-xs">
                  {priority.related_type === 'partner' ? 'Parceiro' : 'Contrato'}
                </Badge>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              {onView && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onView(priority)}
                  className="gap-1 text-xs hover-scale"
                >
                  <Eye className="h-3 w-3" />
                  Ver
                </Button>
              )}
              {onAction && (
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => onAction(priority)}
                  className="gap-1 text-xs hover-scale"
                >
                  <CheckCircle className="h-3 w-3" />
                  Ação
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}