import { useState, FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus } from 'lucide-react';
import { MGMContact, useRedeMGM } from '@/hooks/useRedeMGM';

interface AddMGMContactDialogProps {
  contacts: MGMContact[];
  onSuccess?: () => void;
}

export default function AddMGMContactDialog({ contacts, onSuccess }: AddMGMContactDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { addContact } = useRedeMGM();

  const [formData, setFormData] = useState({
    nome: '',
    telefone: '',
    email: '',
    observacoes: '',
    origem: 'direto' as MGMContact['origem'],
    pai_contacto_id: '',
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      await addContact({
        ...formData,
        pai_contacto_id: formData.pai_contacto_id || null,
        email: formData.email || null,
        observacoes: formData.observacoes || null,
        estado: 'nao_contactado',
      });

      setFormData({
        nome: '',
        telefone: '',
        email: '',
        observacoes: '',
        origem: 'direto',
        pai_contacto_id: '',
      });

      setOpen(false);
      onSuccess?.();
    } catch (error) {
      console.error('Error adding contact:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          className="transition-all duration-300"
          style={{
            background: 'var(--gradient-primary)',
            boxShadow: 'var(--shadow-glow)',
          }}
        >
          <Plus className="w-4 h-4 mr-2" />
          Adicionar Contacto
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
        <DialogHeader>
          <DialogTitle style={{ color: 'hsl(var(--foreground))' }}>Adicionar Contacto MGM</DialogTitle>
          <DialogDescription style={{ color: 'hsl(var(--muted-foreground))' }}>
            Adicione um novo contacto à sua rede MGM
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
                placeholder="Nome completo"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="telefone" style={{ color: 'hsl(var(--foreground))' }}>Telefone *</Label>
              <Input
                id="telefone"
                value={formData.telefone}
                onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                required
                placeholder="912345678"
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
              placeholder="email@exemplo.com"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="origem" style={{ color: 'hsl(var(--foreground))' }}>Origem *</Label>
              <Select value={formData.origem} onValueChange={(value) => setFormData({ ...formData, origem: value as MGMContact['origem'] })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="direto">Direto</SelectItem>
                  <SelectItem value="social">Parceiro Social</SelectItem>
                  <SelectItem value="contrato">Parceiro de Contrato</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="referenciador" style={{ color: 'hsl(var(--foreground))' }}>Referenciador</Label>
              <Select value={formData.pai_contacto_id || "placeholder"} onValueChange={(value) => setFormData({ ...formData, pai_contacto_id: value === "placeholder" ? "" : value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="placeholder">Sem referenciador</SelectItem>
                  {contacts.map((contact) => (
                    <SelectItem key={contact.id} value={contact.id}>
                      {contact.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="observacoes" style={{ color: 'hsl(var(--foreground))' }}>Observações</Label>
            <Textarea
              id="observacoes"
              value={formData.observacoes}
              onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
              placeholder="Notas adicionais sobre o contacto..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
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
              {loading ? 'A adicionar...' : 'Adicionar Contacto'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
