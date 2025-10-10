import { useState, useEffect, FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MGMContact, useRedeMGM } from '@/hooks/useRedeMGM';
import { CheckCircle2, XCircle } from 'lucide-react';

interface EditMGMContactModalProps {
  contact: MGMContact | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export default function EditMGMContactModal({ contact, open, onOpenChange, onSuccess }: EditMGMContactModalProps) {
  const { updateContact } = useRedeMGM();
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    nome: contact?.nome || '',
    telefone: contact?.telefone || '',
    email: contact?.email || '',
    observacoes: contact?.observacoes || '',
    estado: contact?.estado || 'nao_contactado',
    motivo_perda: contact?.motivo_perda || '',
  });

  // Update form when contact changes
  useEffect(() => {
    if (contact) {
      setFormData({
        nome: contact.nome,
        telefone: contact.telefone,
        email: contact.email || '',
        observacoes: contact.observacoes || '',
        estado: contact.estado,
        motivo_perda: contact.motivo_perda || '',
      });
    }
  }, [contact]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!contact) return;
    
    try {
      setLoading(true);
      await updateContact(contact.id, {
        ...formData,
        email: formData.email || null,
        observacoes: formData.observacoes || null,
        motivo_perda: formData.motivo_perda || null,
      });

      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error('Error updating contact:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkConverted = async () => {
    if (!contact) return;
    
    try {
      setLoading(true);
      await updateContact(contact.id, {
        estado: 'convertido',
        data_conversao: new Date().toISOString(),
      });

      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error('Error marking as converted:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkLost = async () => {
    if (!contact) return;
    
    try {
      setLoading(true);
      await updateContact(contact.id, {
        estado: 'sem_interesse',
        motivo_perda: formData.motivo_perda || 'Não especificado',
      });

      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error('Error marking as lost:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!contact) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
        <DialogHeader>
          <DialogTitle style={{ color: 'hsl(var(--foreground))' }}>Editar Contacto MGM</DialogTitle>
          <DialogDescription style={{ color: 'hsl(var(--muted-foreground))' }}>
            Atualizar informações e estado do contacto
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="nome" style={{ color: 'hsl(var(--foreground))' }}>Nome *</Label>
              <Input
                id="nome"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="telefone" style={{ color: 'hsl(var(--foreground))' }}>Telefone *</Label>
              <Input
                id="telefone"
                value={formData.telefone}
                onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" style={{ color: 'hsl(var(--foreground))' }}>Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="estado" style={{ color: 'hsl(var(--foreground))' }}>Estado *</Label>
            <Select 
              value={formData.estado} 
              onValueChange={(value) => setFormData({ ...formData, estado: value as MGMContact['estado'] })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecionar..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="nao_contactado">Não Contactado</SelectItem>
                <SelectItem value="em_contacto">Em Contacto</SelectItem>
                <SelectItem value="convertido">Convertido</SelectItem>
                <SelectItem value="sem_interesse">Sem Interesse</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {formData.estado === 'sem_interesse' && (
            <div className="space-y-2">
              <Label htmlFor="motivo_perda" style={{ color: 'hsl(var(--foreground))' }}>Motivo da Perda</Label>
              <Textarea
                id="motivo_perda"
                value={formData.motivo_perda}
                onChange={(e) => setFormData({ ...formData, motivo_perda: e.target.value })}
                placeholder="Descrever porque o lead não avançou..."
                rows={2}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="observacoes" style={{ color: 'hsl(var(--foreground))' }}>Observações</Label>
            <Textarea
              id="observacoes"
              value={formData.observacoes}
              onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
              placeholder="Notas sobre contactos, preferências, etc..."
              rows={3}
            />
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2 pt-4 border-t" style={{ borderColor: 'hsl(var(--border))' }}>
            <Button
              type="button"
              variant="outline"
              onClick={handleMarkConverted}
              disabled={loading || contact.estado === 'convertido'}
              className="flex-1"
              style={{ borderColor: 'hsl(var(--success))', color: 'hsl(var(--success))' }}
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Marcar como Convertido
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleMarkLost}
              disabled={loading || contact.estado === 'sem_interesse'}
              className="flex-1"
              style={{ borderColor: 'hsl(var(--destructive))', color: 'hsl(var(--destructive))' }}
            >
              <XCircle className="w-4 h-4 mr-2" />
              Marcar como Perdido
            </Button>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              style={{
                background: 'var(--gradient-primary)',
                boxShadow: 'var(--shadow-glow)',
              }}
            >
              {loading ? 'A guardar...' : 'Guardar Alterações'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
