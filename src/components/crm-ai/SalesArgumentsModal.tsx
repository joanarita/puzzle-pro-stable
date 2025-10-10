import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Lightbulb, 
  Target, 
  Users, 
  Zap, 
  Copy,
  CheckCircle,
  RefreshCw
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface SalesArgumentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  partnerName?: string;
  partnerSector?: string;
  meetingContext?: string;
}

import { ComponentType } from 'react';

interface SalesArgument {
  category: string;
  points: string[];
  icon: ComponentType<{ className?: string }>;
  color: string;
}

export default function SalesArgumentsModal({
  isOpen,
  onClose,
  partnerName,
  partnerSector,
  meetingContext
}: SalesArgumentsModalProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [sector, setSector] = useState(partnerSector || '');
  const [context, setContext] = useState(meetingContext || '');
  const [arguments_, setArguments] = useState<SalesArgument[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { toast } = useToast();

  const generateArguments = async () => {
    if (!sector.trim()) {
      toast({
        title: "Setor Obrigatório",
        description: "Por favor, indique o setor da empresa",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('crm-ai-insights', {
        body: {
          type: 'sales_arguments',
          sector: sector.trim(),
          meeting_context: context.trim() || undefined,
          partner_name: partnerName
        }
      });

      if (error) throw error;

      // Parse AI response into structured arguments
      const generatedArgs: SalesArgument[] = [
        {
          category: 'Sustentabilidade',
          points: data.sustainability_points || ['Redução da pegada de carbono', 'Energia 100% renovável', 'Contributo para metas ambientais'],
          icon: Target,
          color: 'text-green-500'
        },
        {
          category: 'Redução de Custos',
          points: data.cost_savings_points || ['Tarifas competitivas garantidas', 'Sem custos de instalação', 'ROI em 12-18 meses'],
          icon: Zap,
          color: 'text-blue-500'
        },
        {
          category: 'Eficiência Operacional',
          points: data.efficiency_points || ['Gestão simplificada da energia', 'Relatórios detalhados de consumo', 'Suporte técnico dedicado'],
          icon: Users,
          color: 'text-purple-500'
        },
        {
          category: 'Vantagens Competitivas',
          points: data.competitive_points || ['Diferenciação no mercado', 'Certificação de energia verde', 'Melhoria da imagem corporativa'],
          icon: Lightbulb,
          color: 'text-orange-500'
        }
      ].filter(arg => arg.points.length > 0);

      setArguments(generatedArgs);

      toast({
        title: "Argumentos Gerados",
        description: `${generatedArgs.length} categorias de argumentos criadas para ${sector}`,
      });

    } catch (error) {
      console.error('Error generating sales arguments:', error);
      toast({
        title: "Erro na Geração",
        description: "Erro ao gerar argumentos de venda",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      
      toast({
        title: "Copiado",
        description: "Argumento copiado para o clipboard",
      });

      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao copiar para o clipboard",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
            Argumentários de Venda IA
            {partnerName && (
              <Badge variant="outline" className="ml-2">
                {partnerName}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="sector">Setor da Empresa*</Label>
              <Input
                id="sector"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="ex: Industrial, Agrícola, Serviços..."
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="context">Contexto da Reunião</Label>
              <Input
                id="context"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="ex: Primeira reunião, renovação, expansão..."
                className="mt-1"
              />
            </div>
          </div>

          <Button
            onClick={generateArguments}
            disabled={isGenerating || !sector.trim()}
            className="w-full gap-2"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Gerando Argumentos...
              </>
            ) : (
              <>
                <Lightbulb className="h-4 w-4" />
                Gerar Argumentário Personalizado
              </>
            )}
          </Button>

          {/* Generated Arguments */}
          {arguments_.length > 0 && (
            <>
              <Separator />
              <ScrollArea className="h-96">
                <div className="space-y-6">
                  {arguments_.map((argument, categoryIndex) => {
                    const IconComponent = argument.icon;
                    return (
                      <div key={categoryIndex} className="space-y-3">
                        <div className="flex items-center gap-2">
                          <IconComponent className={`h-5 w-5 ${argument.color}`} />
                          <h3 className="font-semibold text-lg">{argument.category}</h3>
                        </div>
                        
                        <div className="space-y-2 pl-7">
                          {argument.points.map((point, pointIndex) => {
                            const globalIndex = categoryIndex * 100 + pointIndex;
                            return (
                              <div
                                key={pointIndex}
                                className="flex items-start gap-2 p-3 bg-accent/30 rounded-lg hover:bg-accent/50 transition-colors"
                              >
                                <div className="flex-1">
                                  <p className="text-sm leading-relaxed">{point}</p>
                                </div>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => copyToClipboard(point, globalIndex)}
                                  className="shrink-0 hover-scale"
                                >
                                  {copiedIndex === globalIndex ? (
                                    <CheckCircle className="h-4 w-4 text-green-500" />
                                  ) : (
                                    <Copy className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </>
          )}

          {/* Empty State */}
          {arguments_.length === 0 && !isGenerating && (
            <div className="text-center py-8 text-text-secondary">
              <Lightbulb className="h-12 w-12 mx-auto mb-4 text-text-tertiary" />
              <p>Preencha o setor e clique em "Gerar Argumentário" para começar</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}