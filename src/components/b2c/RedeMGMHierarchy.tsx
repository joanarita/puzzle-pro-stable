import { MGMContact } from '@/hooks/useRedeMGM';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Phone, Mail, User, Network, CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';

interface MGMContactWithChildren extends MGMContact {
  children?: MGMContactWithChildren[];
}

interface RedeMGMHierarchyProps {
  tree: MGMContactWithChildren[];
  onContactClick: (contact: MGMContact) => void;
}

const EstadoBadge = ({ estado }: { estado: MGMContact['estado'] }) => {
  const configs = {
    nao_contactado: { icon: Clock, label: 'Não Contactado', variant: 'secondary' as const },
    em_contacto: { icon: AlertCircle, label: 'Em Contacto', variant: 'default' as const },
    convertido: { icon: CheckCircle2, label: 'Convertido', variant: 'default' as const },
    sem_interesse: { icon: XCircle, label: 'Sem Interesse', variant: 'destructive' as const },
  };

  const config = configs[estado];
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className="gap-1">
      <Icon className="w-3 h-3" />
      {config.label}
    </Badge>
  );
};

const OrigemBadge = ({ origem }: { origem: MGMContact['origem'] }) => {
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

const ContactNode = ({ 
  contact, 
  level = 0, 
  onContactClick 
}: { 
  contact: MGMContactWithChildren; 
  level?: number; 
  onContactClick: (contact: MGMContact) => void;
}) => {
  const hasChildren = contact.children && contact.children.length > 0;
  const marginLeft = level * 32;

  return (
    <div className="relative">
      {/* Connection line */}
      {level > 0 && (
        <div 
          className="absolute left-0 top-6 w-8 border-t-2 border-l-2 rounded-tl-lg"
          style={{ 
            left: `${marginLeft - 32}px`,
            borderColor: 'hsl(var(--border))'
          }}
        />
      )}

      <Card 
        className="mb-4 transition-all duration-200 hover:shadow-lg cursor-pointer"
        style={{ 
          marginLeft: `${marginLeft}px`,
          backgroundColor: 'hsl(var(--card))',
          borderColor: 'hsl(var(--border))'
        }}
        onClick={() => onContactClick(contact)}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
                <h3 className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>
                  {contact.nome}
                </h3>
              </div>

              <div className="flex flex-wrap gap-2 text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                <div className="flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  <span>{contact.telefone}</span>
                </div>
                {contact.email && (
                  <div className="flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    <span>{contact.email}</span>
                  </div>
                )}
              </div>

              {contact.observacoes && (
                <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  {contact.observacoes}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <OrigemBadge origem={contact.origem} />
                <EstadoBadge estado={contact.estado} />
                {hasChildren && (
                  <Badge variant="outline" className="gap-1">
                    <Network className="w-3 h-3" />
                    {contact.children!.length} referido{contact.children!.length !== 1 ? 's' : ''}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Render children */}
      {hasChildren && (
        <div className="relative">
          {contact.children!.map((child) => (
            <ContactNode
              key={child.id}
              contact={child}
              level={level + 1}
              onContactClick={onContactClick}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default function RedeMGMHierarchy({ tree, onContactClick }: RedeMGMHierarchyProps) {
  if (tree.length === 0) {
    return (
      <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
        <CardContent className="py-12 text-center">
          <Network className="w-12 h-12 mx-auto mb-4" style={{ color: 'hsl(var(--muted-foreground))' }} />
          <p className="text-lg font-medium" style={{ color: 'hsl(var(--foreground))' }}>
            Nenhum contacto na rede
          </p>
          <p style={{ color: 'hsl(var(--muted-foreground))' }}>
            Adicione o seu primeiro contacto para começar a construir a sua rede MGM
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Network className="w-5 h-5" style={{ color: 'hsl(var(--primary))' }} />
        <h3 className="text-lg font-semibold" style={{ color: 'hsl(var(--foreground))' }}>
          Estrutura da Rede MGM
        </h3>
      </div>

      <div className="space-y-2">
        {tree.map(contact => (
          <ContactNode
            key={contact.id}
            contact={contact}
            onContactClick={onContactClick}
          />
        ))}
      </div>
    </div>
  );
}
