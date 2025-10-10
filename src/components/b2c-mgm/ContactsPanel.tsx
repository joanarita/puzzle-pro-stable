import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useRedeMGM } from '@/hooks/useRedeMGM';
import { Phone, Mail, User, TrendingUp, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { useState } from 'react';
import EditMGMContactModal from '@/components/b2c/EditMGMContactModal';

export const ContactsPanel = () => {
  const { contacts, loading: isLoading } = useRedeMGM();
  const [selectedContact, setSelectedContact] = useState<any>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const getStatusBadge = (estado: string) => {
    const badges: Record<string, { variant: any; icon: any; label: string }> = {
      nao_contactado: { variant: 'secondary', icon: <User className="h-3 w-3" />, label: 'Novo' },
      em_contacto: { variant: 'default', icon: <TrendingUp className="h-3 w-3" />, label: 'Em Contacto' },
      convertido: { variant: 'default', icon: <CheckCircle2 className="h-3 w-3" />, label: 'Convertido' },
      sem_interesse: { variant: 'destructive', icon: <XCircle className="h-3 w-3" />, label: 'Sem Interesse' },
    };

    const badge = badges[estado] || badges.nao_contactado;
    
    return (
      <Badge variant={badge.variant} className="flex items-center gap-1">
        {badge.icon}
        {badge.label}
      </Badge>
    );
  };

  const getOrigemBadge = (origem?: string) => {
    if (!origem) return null;
    
    const badges: Record<string, string> = {
      direto: 'Direto',
      mgm: 'MGM',
      social: 'Social',
      contrato: 'Contrato',
    };

    return (
      <Badge variant="outline" className="text-xs">
        {badges[origem] || origem}
      </Badge>
    );
  };

  const handleEditContact = (contact: any) => {
    setSelectedContact(contact);
    setIsEditModalOpen(true);
  };

  if (isLoading) {
    return <div className="text-center py-8">A carregar contactos...</div>;
  }

  // Group contacts by status
  const newContacts = contacts?.filter(c => c.estado === 'nao_contactado') || [];
  const activeContacts = contacts?.filter(c => c.estado === 'em_contacto') || [];
  const convertedContacts = contacts?.filter(c => c.estado === 'convertido') || [];
  const lostContacts = contacts?.filter(c => c.estado === 'sem_interesse') || [];

  return (
    <div className="space-y-6">
      {/* Progress Indicators */}
      <Card className="bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10">
        <CardHeader>
          <CardTitle className="text-lg">📊 Progresso da Rede MGM</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-3xl font-bold text-blue-600">{newContacts.length}</div>
              <div className="text-sm text-muted-foreground">Novos</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-yellow-600">{activeContacts.length}</div>
              <div className="text-sm text-muted-foreground">Em Contacto</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-green-600">{convertedContacts.length}</div>
              <div className="text-sm text-muted-foreground">Convertidos</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-red-600">{lostContacts.length}</div>
              <div className="text-sm text-muted-foreground">Sem Interesse</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contacts List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Lista de Contactos ({contacts?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {contacts && contacts.length > 0 ? (
            contacts.map((contact) => (
              <div
                key={contact.id}
                className="flex items-center justify-between p-4 bg-card rounded-lg border hover:border-primary/50 transition-colors cursor-pointer"
                onClick={() => handleEditContact(contact)}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-medium text-lg">{contact.nome}</span>
                    {getStatusBadge(contact.estado)}
                    {getOrigemBadge(contact.origem)}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {contact.telefone}
                    </div>
                    {contact.email && (
                      <div className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {contact.email}
                      </div>
                    )}
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => handleEditContact(contact)}>
                  Ver Detalhes
                </Button>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-text-secondary">
              <AlertCircle className="h-12 w-12 mx-auto mb-2 text-text-tertiary" />
              <p>Ainda não tens contactos na tua rede MGM.</p>
              <p className="text-sm">Começa a adicionar contactos para expandir a tua rede!</p>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedContact && (
        <EditMGMContactModal
          contact={selectedContact}
          open={isEditModalOpen}
          onOpenChange={(open) => {
            setIsEditModalOpen(open);
            if (!open) setSelectedContact(null);
          }}
        />
      )}
    </div>
  );
};
