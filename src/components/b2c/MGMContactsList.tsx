import { useState } from 'react';
import { MGMContact, useRedeMGM } from '@/hooks/useRedeMGM';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Pencil, Trash2, Search, Filter, CheckCircle2, Phone, Mail } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface MGMContactsListProps {
  contacts: MGMContact[];
  onContactClick: (contact: MGMContact) => void;
}

export default function MGMContactsList({ contacts, onContactClick }: MGMContactsListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<string>('all');
  const [origemFilter, setOrigemFilter] = useState<string>('all');
  const { deleteContact, updateContact } = useRedeMGM();

  const filteredContacts = contacts.filter(contact => {
    const matchesSearch = 
      contact.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.telefone.includes(searchTerm) ||
      (contact.email && contact.email.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesEstado = estadoFilter === 'all' || contact.estado === estadoFilter;
    const matchesOrigem = origemFilter === 'all' || contact.origem === origemFilter;

    return matchesSearch && matchesEstado && matchesOrigem;
  });

  const getEstadoBadge = (estado: MGMContact['estado']) => {
    const configs = {
      nao_contactado: { label: 'Não Contactado', variant: 'secondary' as const },
      em_contacto: { label: 'Em Contacto', variant: 'default' as const },
      convertido: { label: 'Convertido', variant: 'default' as const },
      sem_interesse: { label: 'Sem Interesse', variant: 'destructive' as const },
    };

    return <Badge variant={configs[estado].variant}>{configs[estado].label}</Badge>;
  };

  const getOrigemBadge = (origem: MGMContact['origem']) => {
    const configs = {
      direto: { label: 'Direto', color: 'bg-blue-500' },
      mgm: { label: 'MGM', color: 'bg-purple-500' },
      social: { label: 'Social', color: 'bg-green-500' },
      contrato: { label: 'Contrato', color: 'bg-orange-500' },
    };

    const config = configs[origem];

    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-white ${config.color}`}>
        {config.label}
      </span>
    );
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteContact(id);
    } catch (error) {
      console.error('Error deleting contact:', error);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card className="p-4" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4" style={{ color: 'hsl(var(--muted-foreground))' }} />
            <Input
              placeholder="Pesquisar por nome, telefone ou email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={estadoFilter} onValueChange={setEstadoFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Selecionar..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os estados</SelectItem>
              <SelectItem value="nao_contactado">Não Contactado</SelectItem>
              <SelectItem value="em_contacto">Em Contacto</SelectItem>
              <SelectItem value="convertido">Convertido</SelectItem>
              <SelectItem value="sem_interesse">Sem Interesse</SelectItem>
            </SelectContent>
          </Select>

          <Select value={origemFilter} onValueChange={setOrigemFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Selecionar..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as origens</SelectItem>
              <SelectItem value="direto">Direto</SelectItem>
              <SelectItem value="social">Parceiro Social</SelectItem>
              <SelectItem value="contrato">Parceiro de Contrato</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Table */}
      <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Contactos</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Adicionado</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredContacts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  Nenhum contacto encontrado
                </TableCell>
              </TableRow>
            ) : (
              filteredContacts.map((contact) => (
                <TableRow key={contact.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium" style={{ color: 'hsl(var(--foreground))' }}>{contact.nome}</div>
                      {contact.observacoes && (
                        <div className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                          {contact.observacoes.substring(0, 50)}
                          {contact.observacoes.length > 50 ? '...' : ''}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1 text-sm">
                      <div className="flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        <span>{contact.telefone}</span>
                      </div>
                      {contact.email && (
                        <div className="flex items-center gap-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                          <Mail className="w-3 h-3" />
                          <span>{contact.email}</span>
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{getOrigemBadge(contact.origem)}</TableCell>
                  <TableCell>{getEstadoBadge(contact.estado)}</TableCell>
                  <TableCell style={{ color: 'hsl(var(--muted-foreground))' }}>
                    {new Date(contact.created_at).toLocaleDateString('pt-PT')}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {contact.estado !== 'convertido' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateContact(contact.id, { estado: 'convertido', data_conversao: new Date().toISOString() })}
                          title="Marcar como convertido"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          onContactClick(contact);
                        }}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="sm" variant="outline">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Eliminar contacto?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação não pode ser revertida. O contacto {contact.nome} será permanentemente eliminado.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(contact.id)}>
                              Eliminar
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <div className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
        A mostrar {filteredContacts.length} de {contacts.length} contactos
      </div>
    </div>
  );
}
