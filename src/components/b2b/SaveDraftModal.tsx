import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Save, FileText } from 'lucide-react';
import { useDraftSimulations } from '@/hooks/useDraftSimulations';

interface SaveDraftModalProps {
  isOpen: boolean;
  onClose: () => void;
  simulationData: {
    consumo_mensal_kwh: number;
    duracao_meses: number;
    k_margem: number;
    comissao_calculada: number;
    distribuicao_comissao?: any;
    cenarios_testados?: any;
  };
}

export function SaveDraftModal({ isOpen, onClose, simulationData }: SaveDraftModalProps) {
  const [nome_cenario, setNomeCenario] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const { createDraftSimulation, isCreatingDraft } = useDraftSimulations();

  const handleSave = async () => {
    if (!nome_cenario.trim()) {
      return;
    }

    await createDraftSimulation.mutateAsync({
      nome_cenario: nome_cenario.trim(),
      observacoes: observacoes.trim(),
      ...simulationData,
    });

    // Reset form and close
    setNomeCenario('');
    setObservacoes('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Guardar Cenário Rascunho
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Simulation Summary */}
          <div className="p-3 bg-muted rounded-lg">
            <div className="text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Consumo Mensal:</span>
                <span className="font-medium">{simulationData.consumo_mensal_kwh.toLocaleString()} kWh</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Duração:</span>
                <span className="font-medium">{simulationData.duracao_meses} meses</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Margem K:</span>
                <span className="font-medium">K={simulationData.k_margem}</span>
              </div>
              <div className="flex justify-between border-t pt-1">
                <span className="text-muted-foreground">Comissão Total:</span>
                <span className="font-bold text-primary">
                  {simulationData.comissao_calculada.toLocaleString('pt-PT', {
                    style: 'currency',
                    currency: 'EUR'
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="space-y-3">
            <div>
              <Label htmlFor="nome_cenario">Nome do Cenário *</Label>
              <Input
                id="nome_cenario"
                value={nome_cenario}
                onChange={(e) => setNomeCenario(e.target.value)}
                placeholder="Ex: Cliente ABC - Proposta Inicial"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="observacoes">Observações</Label>
              <Textarea
                id="observacoes"
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Notas adicionais sobre este cenário..."
                className="mt-1"
                rows={3}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isCreatingDraft}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={!nome_cenario.trim() || isCreatingDraft}
              className="flex-1"
            >
              <Save className="h-4 w-4 mr-2" />
              {isCreatingDraft ? 'Guardando...' : 'Guardar Rascunho'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}