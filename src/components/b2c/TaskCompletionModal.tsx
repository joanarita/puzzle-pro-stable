import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle } from 'lucide-react';

interface TaskCompletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (success: boolean) => void;
  taskTitle: string;
  loading?: boolean;
}

export const TaskCompletionModal = ({ 
  isOpen, 
  onClose, 
  onComplete, 
  taskTitle,
  loading = false 
}: TaskCompletionModalProps) => {
  const [isCompleting, setIsCompleting] = useState(false);

  const handleComplete = async (success: boolean) => {
    setIsCompleting(true);
    await onComplete(success);
    setIsCompleting(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-black/90 border border-cyan-500/30 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="text-cyan-400">Concluir Tarefa</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="p-4 bg-surface-2 rounded-lg border border-border-muted">
            <p className="text-text-secondary mb-2 font-medium">
              <strong>Tarefa:</strong> {taskTitle}
            </p>
          </div>
          
          <div className="text-center">
            <h3 className="text-lg font-semibold text-white mb-2">
              O contacto foi concluído com sucesso?
            </h3>
            <p className="text-sm text-text-secondary mb-6">
              Esta ação irá atualizar automaticamente o estado na rede MGM
            </p>
          </div>
          
          <div className="flex gap-3">
            <Button
              onClick={() => handleComplete(true)}
              disabled={isCompleting || loading}
              className="flex-1 bg-green-500 hover:bg-green-600 text-white"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              {isCompleting ? 'A processar...' : 'Sim - Convertido'}
            </Button>
            
            <Button
              onClick={() => handleComplete(false)}
              disabled={isCompleting || loading}
              className="flex-1 bg-red-500 hover:bg-red-600 text-white"
            >
              <XCircle className="w-4 h-4 mr-2" />
              {isCompleting ? 'A processar...' : 'Não - Inativo'}
            </Button>
          </div>
          
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isCompleting || loading}
            className="w-full border-border-muted text-text-secondary hover:bg-surface-2"
          >
            Cancelar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};