import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingDown } from "lucide-react";
import { useB2BReports } from "@/hooks/useB2BReports";

interface LossReasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (motivo: string, observacoes?: string) => void;
  dealName: string;
  dealType: 'partner' | 'direct';
}

export function LossReasonModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  dealName, 
  dealType 
}: LossReasonModalProps) {
  const { lossReasons, loadLossReasons } = useB2BReports();
  const [selectedReason, setSelectedReason] = useState("");
  const [observations, setObservations] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  useEffect(() => {
    if (isOpen) {
      loadLossReasons();
      setSelectedReason("");
      setObservations("");
      setSelectedCategory("");
    }
  }, [isOpen, loadLossReasons]);

  const handleConfirm = () => {
    if (!selectedReason) return;
    
    onConfirm(selectedReason, observations.trim() || undefined);
    onClose();
  };

  const filteredReasons = selectedCategory 
    ? lossReasons.filter(reason => reason.categoria === selectedCategory)
    : lossReasons;

  const getCategoryColor = (categoria: string) => {
    switch (categoria) {
      case 'preco': return 'bg-red-100 text-red-800 border-red-200';
      case 'concorrencia': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'timing': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'outro': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const categories = [...new Set(lossReasons.map(r => r.categoria))];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-red-500" />
            Motivo da Perda - {dealName}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Deal Type Info */}
          <div className="flex items-center gap-2">
            <Badge variant={dealType === 'partner' ? 'default' : 'secondary'}>
              {dealType === 'partner' ? 'Parceiro B2B' : 'Negócio Direto'}
            </Badge>
          </div>

          {/* Warning */}
          <div className="flex items-start gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-yellow-800">
                Motivo Obrigatório
              </p>
              <p className="text-sm text-yellow-700 mt-1">
                Para análise de inteligência, é obrigatório registar o motivo da perda.
                Esta informação ajuda a identificar padrões e melhorar estratégias futuras.
              </p>
            </div>
          </div>

          {/* Category Filter */}
          <div className="space-y-2">
            <Label>Categoria (Filtro)</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selectedCategory === "" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("")}
              >
                Todas
              </Button>
              {categories.map(category => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category)}
                  className={selectedCategory === category ? "" : getCategoryColor(category)}
                >
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {/* Reason Selection */}
          <div className="space-y-2">
            <Label htmlFor="reason">Motivo da Perda *</Label>
            <Select value={selectedReason} onValueChange={setSelectedReason}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o motivo..." />
              </SelectTrigger>
              <SelectContent>
                {filteredReasons.map(reason => (
                  <SelectItem key={reason.id} value={reason.motivo}>
                    <div className="flex items-center gap-2">
                      <span>{reason.motivo}</span>
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${getCategoryColor(reason.categoria)}`}
                      >
                        {reason.categoria}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedReason && (
              <p className="text-xs text-muted-foreground">
                {lossReasons.find(r => r.motivo === selectedReason)?.descricao}
              </p>
            )}
          </div>

          {/* Additional Observations */}
          <div className="space-y-2">
            <Label htmlFor="observations">Observações Adicionais</Label>
            <Textarea
              id="observations"
              placeholder="Detalhes adicionais sobre a perda (opcional)..."
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              rows={3}
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button 
              onClick={handleConfirm}
              disabled={!selectedReason}
              className="bg-red-600 hover:bg-red-700"
            >
              <TrendingDown className="h-4 w-4 mr-2" />
              Confirmar Perda
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}