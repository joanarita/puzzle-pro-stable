import { useState, DragEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Phone, Mail, Calendar, User, ChevronRight } from "lucide-react";
import { useRedeMGM, MGMContact } from "@/hooks/useRedeMGM";
import { toast } from "sonner";
import EditMGMContactModal from "@/components/b2c/EditMGMContactModal";

type PipelineStage = 'nao_contactado' | 'em_contacto' | 'convertido' | 'sem_interesse';

interface PipelineColumn {
  id: PipelineStage;
  title: string;
  color: string;
  bgColor: string;
}

const columns: PipelineColumn[] = [
  { id: 'nao_contactado', title: 'Não Contactado', color: 'text-gray-600', bgColor: 'bg-gray-100 dark:bg-gray-900' },
  { id: 'em_contacto', title: 'Em Contacto', color: 'text-blue-600', bgColor: 'bg-blue-50 dark:bg-blue-950' },
  { id: 'convertido', title: 'Convertido', color: 'text-green-600', bgColor: 'bg-green-50 dark:bg-green-950' },
  { id: 'sem_interesse', title: 'Sem Interesse', color: 'text-red-600', bgColor: 'bg-red-50 dark:bg-red-950' },
];

export const MGMPipelinePanel = () => {
  const { contacts, updateContact } = useRedeMGM();
  const [draggingContact, setDraggingContact] = useState<MGMContact | null>(null);
  const [selectedContact, setSelectedContact] = useState<MGMContact | null>(null);

  const getContactsByStage = (stage: PipelineStage) => {
    return Array.isArray(contacts) 
      ? contacts.filter(contact => contact.estado === stage)
      : [];
  };

  const handleDragStart = (contact: MGMContact) => {
    setDraggingContact(contact);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = async (stage: PipelineStage) => {
    if (!draggingContact) return;

    try {
      await updateContact(draggingContact.id, { estado: stage });
      toast.success(`Contacto movido para ${columns.find(c => c.id === stage)?.title}`);
      setDraggingContact(null);
    } catch (error) {
      toast.error("Erro ao mover contacto");
    }
  };

  const ContactCard = ({ contact }: { contact: MGMContact }) => (
    <Card
      draggable
      onDragStart={() => handleDragStart(contact)}
      onClick={() => setSelectedContact(contact)}
      className="mb-2 cursor-pointer hover:shadow-md transition-shadow"
      style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
    >
      <CardContent className="p-3">
        <div className="space-y-2">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="font-semibold text-sm text-foreground">
                {contact.nome}
              </p>
              <div className="flex items-center gap-1 mt-1">
                <Badge variant="outline" className="text-xs">
                  {contact.origem}
                </Badge>
              </div>
            </div>
          </div>

          {contact.telefone && (
            <div className="flex items-center gap-1 text-xs text-foreground/80">
              <Phone className="w-3 h-3" />
              <span>{contact.telefone}</span>
            </div>
          )}

          {contact.email && (
            <div className="flex items-center gap-1 text-xs text-foreground/80">
              <Mail className="w-3 h-3" />
              <span className="truncate">{contact.email}</span>
            </div>
          )}

          {contact.pai_contacto_id && (
            <div className="flex items-center gap-1 text-xs text-foreground/80">
              <User className="w-3 h-3" />
              <span>Recomendado</span>
            </div>
          )}

          <div className="flex items-center gap-1 text-xs text-foreground/70">
            <Calendar className="w-3 h-3" />
            <span>{new Date(contact.created_at).toLocaleDateString('pt-PT')}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-foreground/80">
          <p>💡 <strong>Dica:</strong> Arrasta os cartões entre colunas para mudar o estado do contacto</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {columns.map((column) => {
            const stageContacts = getContactsByStage(column.id);
            
            return (
              <div
                key={column.id}
                onDragOver={handleDragOver}
                onDrop={() => handleDrop(column.id)}
                className="space-y-2"
              >
                <Card className={column.bgColor}>
                  <CardHeader className="pb-3">
                    <CardTitle className={`text-sm font-semibold flex items-center justify-between ${column.color}`}>
                      <span>{column.title}</span>
                      <Badge variant="secondary" className="ml-2">
                        {stageContacts.length}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-2">
                    <ScrollArea className="h-[600px] pr-2">
                      {stageContacts.length === 0 ? (
                        <div className="text-center py-8 text-sm text-foreground/70">
                          Nenhum contacto
                        </div>
                      ) : (
                        stageContacts.map((contact) => (
                          <ContactCard key={contact.id} contact={contact} />
                        ))
                      )}
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>

        {/* Pipeline Flow Indicator */}
        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <CardHeader>
            <CardTitle className="text-sm">Fluxo do Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center gap-2 text-xs text-foreground/80">
              <span>Não Contactado</span>
              <ChevronRight className="w-4 h-4" />
              <span>Em Contacto</span>
              <ChevronRight className="w-4 h-4" />
              <span className="text-green-600 font-semibold">Convertido</span>
              <span className="mx-2">ou</span>
              <span className="text-red-600">Sem Interesse</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {selectedContact && (
        <EditMGMContactModal
          contact={selectedContact}
          open={!!selectedContact}
          onOpenChange={(open) => {
            if (!open) setSelectedContact(null);
          }}
        />
      )}
    </>
  );
};
