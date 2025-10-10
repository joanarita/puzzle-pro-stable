
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ArrowRight, Calendar } from 'lucide-react';

interface ActivityTransferIndicatorProps {
  reassignedFrom?: string;
  reassignmentDate?: string;
  reassignmentNotes?: string;
  fromKamName?: string;
}

export function ActivityTransferIndicator({
  reassignedFrom,
  reassignmentDate,
  reassignmentNotes,
  fromKamName
}: ActivityTransferIndicatorProps) {
  if (!reassignedFrom || !reassignmentDate) {
    return null;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge 
          variant="outline" 
          className="bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/20 dark:border-blue-700 dark:text-blue-300"
        >
          <ArrowRight className="w-3 h-3 mr-1" />
          Transferida
        </Badge>
      </TooltipTrigger>
      <TooltipContent className="max-w-sm">
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <ArrowRight className="w-3 h-3" />
            <span>
              <strong>Transferida de:</strong> {fromKamName || 'KAM anterior'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-3 h-3" />
            <span>
              <strong>Data:</strong> {new Date(reassignmentDate).toLocaleDateString('pt-PT')} às{' '}
              {new Date(reassignmentDate).toLocaleTimeString('pt-PT', { 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </span>
          </div>
          {reassignmentNotes && (
            <div>
              <strong>Motivo:</strong> {reassignmentNotes}
            </div>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}