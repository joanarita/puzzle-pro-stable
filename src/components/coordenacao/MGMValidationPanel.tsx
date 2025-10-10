import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { CheckCircle2, XCircle, Phone, Mail, AlertCircle } from 'lucide-react';
import { useState } from 'react';
import { PendingContact } from '@/hooks/useMGMCoordination';
import { format } from 'date-fns';
import { pt } from 'date-fns/locale';

interface MGMValidationPanelProps {
  pendingContacts: PendingContact[];
  onValidate: (contactId: string, status: 'aprovado' | 'rejeitado', motivo?: string) => Promise<void>;
}

export default function MGMValidationPanel({ pendingContacts, onValidate }: MGMValidationPanelProps) {
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<PendingContact | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleApprove = async (contact: PendingContact) => {
    setLoading(true);
    try {
      await onValidate(contact.id, 'aprovado');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectClick = (contact: PendingContact) => {
    setSelectedContact(contact);
    setRejectDialogOpen(true);
  };

  const handleRejectConfirm = async () => {
    if (!selectedContact) return;
    
    setLoading(true);
    try {
      await onValidate(selectedContact.id, 'rejeitado', rejectReason);
      setRejectDialogOpen(false);
      setRejectReason('');
      setSelectedContact(null);
    } finally {
      setLoading(false);
    }
  };

  const getOrigemBadge = (origem: string) => {
    const styles = {
      direto: 'bg-blue-100 text-blue-800',
      mgm: 'bg-purple-100 text-purple-800',
      social: 'bg-green-100 text-green-800',
      contrato: 'bg-orange-100 text-orange-800',
    };
    return (
      <Badge variant="outline" className={styles[origem as keyof typeof styles] || ''}>
        {origem}
      </Badge>
    );
  };

  return (
    <>
      <Card className="p-6" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold" style={{ color: 'hsl(var(--foreground))' }}>
              Contactos Pendentes de Validação
            </h3>
            <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
              Aprovar ou rejeitar novos contactos adicionados pela equipa
            </p>
          </div>
          <Badge variant="secondary" className="text-lg px-4 py-2">
            {pendingContacts.length}
          </Badge>
        </div>

        {pendingContacts.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'hsl(var(--success))' }} />
            <p className="text-lg font-medium" style={{ color: 'hsl(var(--foreground))' }}>
              Todos os contactos validados!
            </p>
            <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
              Não há contactos pendentes de aprovação
            </p>
          </div>
        ) : (
          <div className="border rounded-lg" style={{ borderColor: 'hsl(var(--border))' }}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Contacto</TableHead>
                  <TableHead>Comercial</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Data Criação</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingContacts.map((contact) => (
                  <TableRow key={contact.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium" style={{ color: 'hsl(var(--foreground))' }}>
                          {contact.nome}
                        </div>
                        <div className="flex items-center gap-2 text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                          <Phone className="w-3 h-3" />
                          {contact.telefone}
                        </div>
                        {contact.email && (
                          <div className="flex items-center gap-2 text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                            <Mail className="w-3 h-3" />
                            {contact.email}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell style={{ color: 'hsl(var(--foreground))' }}>
                      {contact.comercial_nome}
                    </TableCell>
                    <TableCell>{getOrigemBadge(contact.origem)}</TableCell>
                    <TableCell style={{ color: 'hsl(var(--muted-foreground))' }}>
                      {format(new Date(contact.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: pt })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleApprove(contact)}
                          disabled={loading}
                          style={{ borderColor: 'hsl(var(--success))', color: 'hsl(var(--success))' }}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          Aprovar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRejectClick(contact)}
                          disabled={loading}
                          style={{ borderColor: 'hsl(var(--destructive))', color: 'hsl(var(--destructive))' }}
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Rejeitar
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <DialogHeader>
            <DialogTitle style={{ color: 'hsl(var(--foreground))' }}>Rejeitar Contacto</DialogTitle>
            <DialogDescription style={{ color: 'hsl(var(--muted-foreground))' }}>
              Por favor indique o motivo da rejeição deste contacto
            </DialogDescription>
          </DialogHeader>

          {selectedContact && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg" style={{ backgroundColor: 'hsl(var(--muted))' }}>
                <div className="font-medium mb-2" style={{ color: 'hsl(var(--foreground))' }}>
                  {selectedContact.nome}
                </div>
                <div className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  Telefone: {selectedContact.telefone}
                </div>
                <div className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  Adicionado por: {selectedContact.comercial_nome}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="motivo" style={{ color: 'hsl(var(--foreground))' }}>Motivo da Rejeição *</Label>
                <Textarea
                  id="motivo"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Ex: Contacto duplicado, dados inválidos, etc..."
                  rows={3}
                  required
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setRejectDialogOpen(false);
                setRejectReason('');
                setSelectedContact(null);
              }}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleRejectConfirm}
              disabled={loading || !rejectReason.trim()}
              variant="destructive"
            >
              {loading ? 'A rejeitar...' : 'Confirmar Rejeição'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
