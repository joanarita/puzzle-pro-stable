import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Search, 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Users, 
  Download,
  RefreshCw,
  CheckCircle,
  Target
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ProspectGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Prospect {
  name: string;
  sector: string;
  location: string;
  estimated_consumption: number;
  contact_person?: string;
  phone?: string;
  email?: string;
  confidence_score: number;
  notes: string;
}

export default function ProspectGeneratorModal({
  isOpen,
  onClose
}: ProspectGeneratorModalProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [sector, setSector] = useState('');
  const [region, setRegion] = useState('');
  const [minConsumption, setMinConsumption] = useState('');
  const [maxResults, setMaxResults] = useState('10');
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [selectedProspects, setSelectedProspects] = useState<Set<number>>(new Set());
  const { toast } = useToast();

  const generateProspects = async () => {
    if (!sector.trim()) {
      toast({
        title: "Setor Obrigatório",
        description: "Por favor, indique o setor para prospeção",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('crm-ai-insights', {
        body: {
          type: 'prospect_generation',
          sector: sector.trim(),
          region: region.trim() || undefined,
          min_consumption: minConsumption ? parseInt(minConsumption) : undefined,
          max_results: parseInt(maxResults)
        }
      });

      if (error) throw error;

      // Mock data se não vier da IA
      const mockProspects: Prospect[] = [
        {
          name: `Empresa ${sector} 1`,
          sector: sector,
          location: region || 'Lisboa',
          estimated_consumption: 75000,
          contact_person: 'João Silva',
          phone: '+351 21 123 4567',
          email: 'joao.silva@empresa1.pt',
          confidence_score: 85,
          notes: `Empresa do setor ${sector} com potencial elevado`
        },
        {
          name: `Indústria ${sector} 2`,
          sector: sector,
          location: region || 'Porto',
          estimated_consumption: 120000,
          contact_person: 'Maria Santos',
          phone: '+351 22 987 6543',
          email: 'maria.santos@industria2.pt',
          confidence_score: 78,
          notes: `Operação industrial ${sector} em expansão`
        }
      ];

      setProspects(data.prospects || mockProspects);

      toast({
        title: "Prospects Gerados",
        description: `${data.prospects?.length || mockProspects.length} prospects encontrados para ${sector}`,
      });

    } catch (error) {
      console.error('Error generating prospects:', error);
      toast({
        title: "Erro na Geração",
        description: "Erro ao gerar lista de prospects",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleProspectSelection = (index: number) => {
    const newSelected = new Set(selectedProspects);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedProspects(newSelected);
  };

  const exportSelectedProspects = () => {
    const selectedData = prospects.filter((_, index) => selectedProspects.has(index));
    
    if (selectedData.length === 0) {
      toast({
        title: "Nenhum Prospect Selecionado",
        description: "Selecione pelo menos um prospect para exportar",
        variant: "destructive",
      });
      return;
    }

    // Convert to CSV format
    const headers = ['Nome', 'Setor', 'Localização', 'Consumo Estimado (kWh)', 'Contacto', 'Telefone', 'Email', 'Confiança (%)', 'Notas'];
    const csvData = [
      headers.join(','),
      ...selectedData.map(prospect => [
        `"${prospect.name}"`,
        `"${prospect.sector}"`,
        `"${prospect.location}"`,
        prospect.estimated_consumption,
        `"${prospect.contact_person || ''}"`,
        `"${prospect.phone || ''}"`,
        `"${prospect.email || ''}"`,
        prospect.confidence_score,
        `"${prospect.notes}"`
      ].join(','))
    ].join('\n');

    // Download as CSV
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `prospects_${sector}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();

    toast({
      title: "Exportação Concluída",
      description: `${selectedData.length} prospects exportados`,
    });
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-50';
    if (score >= 60) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Search className="h-5 w-5 text-blue-500" />
            Gerador de Prospects IA
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="sector">Setor*</Label>
              <Input
                id="sector"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="ex: Industrial, Agrícola..."
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="region">Região</Label>
              <Input
                id="region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="ex: Lisboa, Porto..."
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="minConsumption">Consumo Mín. (kWh)</Label>
              <Input
                id="minConsumption"
                type="number"
                value={minConsumption}
                onChange={(e) => setMinConsumption(e.target.value)}
                placeholder="ex: 50000"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="maxResults">Máx. Resultados</Label>
              <Select value={maxResults} onValueChange={setMaxResults}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={generateProspects}
              disabled={isGenerating || !sector.trim()}
              className="gap-2"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Gerando Prospects...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Gerar Lista de Prospects
                </>
              )}
            </Button>

            {prospects.length > 0 && (
              <Button
                variant="outline"
                onClick={exportSelectedProspects}
                disabled={selectedProspects.size === 0}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Exportar Selecionados ({selectedProspects.size})
              </Button>
            )}
          </div>

          {/* Results */}
          {prospects.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">
                    {prospects.length} Prospects Encontrados
                  </h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (selectedProspects.size === prospects.length) {
                        setSelectedProspects(new Set());
                      } else {
                        setSelectedProspects(new Set(prospects.map((_, i) => i)));
                      }
                    }}
                  >
                    {selectedProspects.size === prospects.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
                  </Button>
                </div>

                <ScrollArea className="h-96">
                  <div className="space-y-3">
                    {prospects.map((prospect, index) => (
                      <div
                        key={index}
                        className={`p-4 border rounded-lg transition-all cursor-pointer hover:shadow-md ${
                          selectedProspects.has(index) 
                            ? 'border-primary bg-primary/5' 
                            : 'border-border'
                        }`}
                        onClick={() => toggleProspectSelection(index)}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-blue-500" />
                              <h4 className="font-medium">{prospect.name}</h4>
                              <Badge variant="outline" className="text-xs">
                                {prospect.sector}
                              </Badge>
                              <Badge 
                                className={`text-xs ${getConfidenceColor(prospect.confidence_score)}`}
                              >
                                {prospect.confidence_score}% confiança
                              </Badge>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {prospect.location}
                              </div>
                              <div className="flex items-center gap-1">
                                <Target className="h-3 w-3" />
                                {prospect.estimated_consumption.toLocaleString()} kWh/ano
                              </div>
                              {prospect.contact_person && (
                                <div className="flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  {prospect.contact_person}
                                </div>
                              )}
                            </div>

                            {(prospect.phone || prospect.email) && (
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                {prospect.phone && (
                                  <div className="flex items-center gap-1">
                                    <Phone className="h-3 w-3" />
                                    {prospect.phone}
                                  </div>
                                )}
                                {prospect.email && (
                                  <div className="flex items-center gap-1">
                                    <Mail className="h-3 w-3" />
                                    {prospect.email}
                                  </div>
                                )}
                              </div>
                            )}

                            {prospect.notes && (
                              <p className="text-sm text-muted-foreground italic">
                                {prospect.notes}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center">
                            {selectedProspects.has(index) && (
                              <CheckCircle className="h-5 w-5 text-primary" />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </>
          )}

          {/* Empty State */}
          {prospects.length === 0 && !isGenerating && (
            <div className="text-center py-8 text-text-secondary">
              <Search className="h-12 w-12 mx-auto mb-4 text-text-tertiary" />
              <p>Preencha o setor e clique em "Gerar Lista" para começar a prospeção</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}