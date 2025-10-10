import { useState, FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Store } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface CreateStoreDialogProps {
  open: boolean;
  onClose: () => void;
  onStoreCreated: () => void;
}

export function CreateStoreDialog({ open, onClose, onStoreCreated }: CreateStoreDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nome: '',
    localizacao: '',
    contacto: '',
    estado: 'ativa',
    meta_mensal: 0,
  });

  const { toast } = useToast();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('lojas')
        .insert([{
          nome: formData.nome,
          localizacao: formData.localizacao,
          contacto: formData.contacto || null,
          estado: formData.estado,
          meta_mensal: formData.meta_mensal,
          producao_atual: 0,
        }]);

      if (error) {
        console.error('Error creating store:', error);
        toast({
          variant: "destructive",
          title: "Erro ao criar loja",
          description: "Não foi possível criar a loja. Tente novamente.",
        });
        return;
      }

      // Reset form
      setFormData({
        nome: '',
        localizacao: '',
        contacto: '',
        estado: 'ativa',
        meta_mensal: 0,
      });

      onStoreCreated();
    } catch (error) {
      console.error('Error creating store:', error);
      toast({
        variant: "destructive",
        title: "Erro inesperado",
        description: "Ocorreu um erro inesperado. Tente novamente.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setFormData({
        nome: '',
        localizacao: '',
        contacto: '',
        estado: 'ativa',
        meta_mensal: 0,
      });
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Store className="w-5 h-5 text-primary" />
            Criar Nova Loja
          </DialogTitle>
          <DialogDescription>
            Adicionar uma nova loja à rede Puzzle Pro ✨
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nome">Nome da Loja *</Label>
            <Input
              id="nome"
              placeholder="Ex: Loja Centro"
              value={formData.nome}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="localizacao">Localização *</Label>
            <Textarea
              id="localizacao"
              placeholder="Ex: Rua Principal, 123 - Lisboa"
              value={formData.localizacao}
              onChange={(e) => setFormData({ ...formData, localizacao: e.target.value })}
              required
              className="min-h-[60px]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contacto">Contacto</Label>
            <Input
              id="contacto"
              placeholder="Ex: 210123456"
              value={formData.contacto}
              onChange={(e) => setFormData({ ...formData, contacto: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="estado">Estado</Label>
            <Select
              value={formData.estado}
              onValueChange={(value) => setFormData({ ...formData, estado: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ativa">Ativa</SelectItem>
                <SelectItem value="inativa">Inativa</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="meta_mensal">Meta Mensal (contratos)</Label>
            <Input
              id="meta_mensal"
              type="number"
              min="0"
              placeholder="Ex: 50"
              value={formData.meta_mensal || ''}
              onChange={(e) => setFormData({ ...formData, meta_mensal: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={loading}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 bg-gradient-primary text-white hover:shadow-glow"
            >
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Criar Loja
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}