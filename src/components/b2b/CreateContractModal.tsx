import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface Partner {
  id: string;
  nome: string;
}

interface CreateContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  simulationData: {
    consumo_mensal_kwh: number;
    duracao_meses: number;
    cma_kwh: number;
    k_margem: number;
    comissao_estimada: number;
    has_partner?: boolean;
    partner_margin?: number;
    partner_value?: number;
    kam_value: number;
  };
  partners: Partner[];
  onSuccess: () => void;
}

export function CreateContractModal({ 
  isOpen, 
  onClose, 
  simulationData, 
  partners,
  onSuccess 
}: CreateContractModalProps) {
  const { profile } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  
  // Form state
  const [origem, setOrigem] = useState<'parceiro' | 'direto'>('direto');
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');
  const [nomeEmpresa, setNomeEmpresa] = useState('');
  const [setor, setSetor] = useState('');
  const [localizacao, setLocalizacao] = useState('');
  const [contactoNome, setContactoNome] = useState('');
  const [contactoEmail, setContactoEmail] = useState('');
  const [contactoTelefone, setContactoTelefone] = useState('');

  const handleSubmit = async () => {
    // Validation
    if (origem === 'parceiro' && !selectedPartnerId) {
      toast.error('Selecione um parceiro quando origem é "Parceiro B2B"');
      return;
    }

    if (!nomeEmpresa.trim() || !setor.trim() || !localizacao.trim() || 
        !contactoNome.trim() || !contactoEmail.trim() || !contactoTelefone.trim()) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    try {
      setIsLoading(true);

      const contractData = {
        origem,
        id_parceiro: origem === 'parceiro' ? selectedPartnerId : null,
        nome_empresa: nomeEmpresa.trim(),
        setor: setor.trim(),
        localizacao: localizacao.trim(),
        contacto_nome: contactoNome.trim(),
        contacto_email: contactoEmail.trim(),
        contacto_telefone: contactoTelefone.trim(),
        consumo_mensal_kwh: simulationData.consumo_mensal_kwh,
        duracao_meses: simulationData.duracao_meses,
        cma_kwh: simulationData.cma_kwh,
        margem_k: simulationData.k_margem,
        comissao_calculada: simulationData.comissao_estimada,
        // Note: comissao_kam and comissao_parceiro fields don't exist in the current schema
        // The breakdown is calculated dynamically in the display component
        estado: 'proposta',
        id_kam: profile?.user_id
      };

      const { data, error } = await supabase
        .from('b2b_contratos')
        .insert([contractData])
        .select()
        .single();

      if (error) throw error;

      // Create history log only for partner deals (direct deals don't need activity entries)
      if (origem === 'parceiro' && selectedPartnerId) {
        const { error: historyError } = await supabase
          .from('b2b_atividades')
          .insert([{
            id_parceiro: selectedPartnerId,
            descricao: `Contrato criado a partir do simulador com K=${simulationData.k_margem}`,
            tipo: 'nota',
            id_kam: profile?.user_id
          }]);

        if (historyError) {
          console.warn('Error creating history log:', historyError);
        }
      }

      toast.success('Contrato criado no pipeline (estado: Proposta)');
      onSuccess();
      onClose();
      
    } catch (error) {
      console.error('Error creating contract:', error);
      toast.error('Erro ao criar contrato');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setOrigem('direto');
    setSelectedPartnerId('');
    setNomeEmpresa('');
    setSetor('');
    setLocalizacao('');
    setContactoNome('');
    setContactoEmail('');
    setContactoTelefone('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo Contrato B2B</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Origem Section */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Origem *</Label>
            <RadioGroup value={origem} onValueChange={(value) => setOrigem(value as 'parceiro' | 'direto')}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="direto" id="direto" />
                <Label htmlFor="direto">Direto</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="parceiro" id="parceiro" />
                <Label htmlFor="parceiro">Parceiro B2B</Label>
              </div>
            </RadioGroup>

            {origem === 'parceiro' && (
              <div className="space-y-2">
                <Label htmlFor="partner-select">Selecionar Parceiro *</Label>
                <Select value={selectedPartnerId} onValueChange={setSelectedPartnerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Escolha um parceiro..." />
                  </SelectTrigger>
                  <SelectContent>
                    {partners.map((partner) => (
                      <SelectItem key={partner.id} value={partner.id}>
                        {partner.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Cliente Section */}
          <div className="space-y-4">
            <Label className="text-base font-semibold">Dados do Cliente *</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nome-empresa">Nome da Empresa *</Label>
                <Input
                  id="nome-empresa"
                  value={nomeEmpresa}
                  onChange={(e) => setNomeEmpresa(e.target.value)}
                  placeholder="Ex: Empresa ABC Lda"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="setor">Setor *</Label>
                <Input
                  id="setor"
                  value={setor}
                  onChange={(e) => setSetor(e.target.value)}
                  placeholder="Ex: Indústria, Comércio"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="localizacao">Localização *</Label>
                <Input
                  id="localizacao"
                  value={localizacao}
                  onChange={(e) => setLocalizacao(e.target.value)}
                  placeholder="Ex: Lisboa, Porto"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Contacto Principal *</Label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contacto-nome">Nome *</Label>
                  <Input
                    id="contacto-nome"
                    value={contactoNome}
                    onChange={(e) => setContactoNome(e.target.value)}
                    placeholder="Nome do contacto"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contacto-email">Email *</Label>
                  <Input
                    id="contacto-email"
                    type="email"
                    value={contactoEmail}
                    onChange={(e) => setContactoEmail(e.target.value)}
                    placeholder="email@empresa.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contacto-telefone">Telefone *</Label>
                  <Input
                    id="contacto-telefone"
                    value={contactoTelefone}
                    onChange={(e) => setContactoTelefone(e.target.value)}
                    placeholder="+351 XXX XXX XXX"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Dados Econômicos Section (Read-only) */}
          <div className="space-y-4">
            <Label className="text-base font-semibold">Dados Econômicos (Simulação)</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
              <div>
                <Label className="text-xs text-muted-foreground">Consumo Mensal</Label>
                <p className="font-medium">{simulationData.consumo_mensal_kwh.toLocaleString()} kWh</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Duração</Label>
                <p className="font-medium">{simulationData.duracao_meses} meses</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">CMA</Label>
                <p className="font-medium">{simulationData.cma_kwh.toLocaleString()} kWh</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">K Selecionado</Label>
                <p className="font-medium">K={simulationData.k_margem}</p>
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs text-muted-foreground">Comissão Total</Label>
                <p className="font-bold text-primary">
                  {simulationData.comissao_estimada.toLocaleString('pt-PT', {
                    style: 'currency',
                    currency: 'EUR'
                  })}
                </p>
              </div>
            </div>

            {/* Commission Distribution (if applicable) */}
            {simulationData.has_partner && (
              <div className="p-4 bg-accent/10 border border-accent/20 rounded-lg">
                <Label className="text-sm font-semibold mb-2 block">Distribuição de Comissão</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Valor do KAM</Label>
                    <p className="font-semibold">
                      {simulationData.kam_value.toLocaleString('pt-PT', {
                        style: 'currency',
                        currency: 'EUR'
                      })}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Valor do Parceiro ({simulationData.partner_margin}%)
                    </Label>
                    <p className="font-semibold">
                      {(simulationData.partner_value || 0).toLocaleString('pt-PT', {
                        style: 'currency',
                        currency: 'EUR'
                      })}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={handleClose} disabled={isLoading}>
              Cancelar
            </Button>
            <Button 
              onClick={handleSubmit} 
              disabled={isLoading || (origem === 'parceiro' && !selectedPartnerId)}
            >
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirmar Contrato
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}