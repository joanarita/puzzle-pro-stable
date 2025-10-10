import { useState, FormEvent } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useB2CModule } from '@/hooks/useB2CModule';
import { useToast } from '@/hooks/use-toast';
import { Plus, Calendar, CheckCircle, Clock, XCircle } from 'lucide-react';

export const RegistoDiario = () => {
  const { contratosDiarios, saveContratoDiario, loading } = useB2CModule();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    data_registo: new Date().toISOString().split('T')[0],
    energia: 0,
    gas: 0,
    at: 0,
    solares: 0,
    modulos_solares: 0,
    pessoas_atendidas: 0,
    observacoes: '',
    // Distribuição de origens
    energia_direto: 0,
    energia_mgm: 0,
    energia_parceiro_social: 0,
    energia_parceiro_contrato: 0,
    gas_direto: 0,
    gas_mgm: 0,
    gas_parceiro_social: 0,
    gas_parceiro_contrato: 0,
    at_direto: 0,
    at_mgm: 0,
    at_parceiro_social: 0,
    at_parceiro_contrato: 0,
    solares_direto: 0,
    solares_mgm: 0,
    solares_parceiro_social: 0,
    solares_parceiro_contrato: 0
  });

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    // Validar totais das origens
    const totalEnergiaOrigens = formData.energia_direto + formData.energia_mgm + formData.energia_parceiro_social + formData.energia_parceiro_contrato;
    const totalGasOrigens = formData.gas_direto + formData.gas_mgm + formData.gas_parceiro_social + formData.gas_parceiro_contrato;
    const totalAtOrigens = formData.at_direto + formData.at_mgm + formData.at_parceiro_social + formData.at_parceiro_contrato;
    const totalSolaresOrigens = formData.solares_direto + formData.solares_mgm + formData.solares_parceiro_social + formData.solares_parceiro_contrato;
    
    if (formData.energia > 0 && totalEnergiaOrigens !== formData.energia) {
      toast({
        title: "Erro de validação",
        description: `Total das origens de energia (${totalEnergiaOrigens}) deve ser igual ao total de energia (${formData.energia})`,
        variant: "destructive",
      });
      return;
    }
    
    if (formData.gas > 0 && totalGasOrigens !== formData.gas) {
      toast({
        title: "Erro de validação", 
        description: `Total das origens de gás (${totalGasOrigens}) deve ser igual ao total de gás (${formData.gas})`,
        variant: "destructive",
      });
      return;
    }
    
    if (formData.at > 0 && totalAtOrigens !== formData.at) {
      toast({
        title: "Erro de validação",
        description: `Total das origens de AT (${totalAtOrigens}) deve ser igual ao total de AT (${formData.at})`,
        variant: "destructive",
      });
      return;
    }
    
    if (formData.solares > 0 && totalSolaresOrigens !== formData.solares) {
      toast({
        title: "Erro de validação",
        description: `Total das origens de solares (${totalSolaresOrigens}) deve ser igual ao total de solares (${formData.solares})`,
        variant: "destructive",
      });
      return;
    }
    
    const success = await saveContratoDiario({
      ...formData,
      estado: 'pendente'
    });
    
    if (success) {
      setIsDialogOpen(false);
      setFormData({
        data_registo: new Date().toISOString().split('T')[0],
        energia: 0,
        gas: 0,
        at: 0,
        solares: 0,
        modulos_solares: 0,
        pessoas_atendidas: 0,
        observacoes: '',
        energia_direto: 0,
        energia_mgm: 0,
        energia_parceiro_social: 0,
        energia_parceiro_contrato: 0,
        gas_direto: 0,
        gas_mgm: 0,
        gas_parceiro_social: 0,
        gas_parceiro_contrato: 0,
        at_direto: 0,
        at_mgm: 0,
        at_parceiro_social: 0,
        at_parceiro_contrato: 0,
        solares_direto: 0,
        solares_mgm: 0,
        solares_parceiro_social: 0,
        solares_parceiro_contrato: 0
      });
    }
  };

  const getEstadoIcon = (estado: string) => {
    switch (estado) {
      case 'aprovado':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'pendente':
        return <Clock className="w-4 h-4 text-yellow-400" />;
      case 'rejeitado':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-text-tertiary" />;
    }
  };

  const getEstadoVariant = (estado: string) => {
    switch (estado) {
      case 'aprovado':
        return 'default';
      case 'pendente':
        return 'secondary';
      case 'rejeitado':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-text-primary mb-2">Registo Diário</h2>
          <p className="text-text-secondary">Controla a tua produção diária de contratos</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              className="bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/30"
            >
              <Plus className="w-4 h-4 mr-2" />
              Novo Registo
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-black/90 border border-cyan-500/30 text-white">
            <DialogHeader>
              <DialogTitle className="text-cyan-400">Novo Registo Diário</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="data_registo" className="text-gray-300">Data</Label>
                  <Input
                    id="data_registo"
                    type="date"
                    value={formData.data_registo}
                    onChange={(e) => handleInputChange('data_registo', e.target.value)}
                    className="bg-gray-800/50 border-gray-600 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pessoas_atendidas" className="text-gray-300">Pessoas Atendidas</Label>
                  <Input
                    id="pessoas_atendidas"
                    type="number"
                    min="0"
                    value={formData.pessoas_atendidas}
                    onChange={(e) => handleInputChange('pessoas_atendidas', parseInt(e.target.value) || 0)}
                    className="bg-gray-800/50 border-gray-600 text-white"
                  />
                </div>
              </div>

              {/* Seção de Distribuição de Origens */}
              {(formData.energia > 0 || formData.gas > 0 || formData.at > 0 || formData.solares > 0) && (
                <div className="space-y-4 p-4 bg-cyan-500/10 rounded-lg border border-cyan-500/30">
                  <h4 className="text-cyan-400 font-semibold">Distribuição por Origem</h4>
                  <p className="text-sm text-text-secondary">Distribua os contratos pelas diferentes origens (totais devem coincidir)</p>
                  
                  {/* Energia Origins */}
                  {formData.energia > 0 && (
                    <div className="space-y-2">
                      <Label className="text-gray-300">Energia (Total: {formData.energia})</Label>
                      <div className="grid grid-cols-4 gap-2">
                        <div>
                          <Input
                            type="number"
                            min="0"
                            max={formData.energia}
                            placeholder="Direto"
                            value={formData.energia_direto}
                            onChange={(e) => handleInputChange('energia_direto', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-secondary">Direto</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            max={formData.energia}
                            placeholder="MGM"
                            value={formData.energia_mgm}
                            onChange={(e) => handleInputChange('energia_mgm', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-secondary">MGM</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            max={formData.energia}
                            placeholder="P. Social"
                            value={formData.energia_parceiro_social}
                            onChange={(e) => handleInputChange('energia_parceiro_social', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-secondary">P. Social</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            max={formData.energia}
                            placeholder="P. Contrato"
                            value={formData.energia_parceiro_contrato}
                            onChange={(e) => handleInputChange('energia_parceiro_contrato', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-secondary">P. Contrato</Label>
                        </div>
                      </div>
                      <div className="text-sm text-right">
                        <span className={`${formData.energia_direto + formData.energia_mgm + formData.energia_parceiro_social + formData.energia_parceiro_contrato === formData.energia ? 'text-green-400' : 'text-red-400'}`}>
                          Total: {formData.energia_direto + formData.energia_mgm + formData.energia_parceiro_social + formData.energia_parceiro_contrato}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Gas Origins */}
                  {formData.gas > 0 && (
                    <div className="space-y-2">
                      <Label className="text-gray-300">Gás (Total: {formData.gas})</Label>
                      <div className="grid grid-cols-4 gap-2">
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.gas_direto}
                            onChange={(e) => handleInputChange('gas_direto', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">Direto</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.gas_mgm}
                            onChange={(e) => handleInputChange('gas_mgm', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">MGM</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.gas_parceiro_social}
                            onChange={(e) => handleInputChange('gas_parceiro_social', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">P. Social</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.gas_parceiro_contrato}
                            onChange={(e) => handleInputChange('gas_parceiro_contrato', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">P. Contrato</Label>
                        </div>
                      </div>
                      <div className="text-sm text-right">
                        <span className={`${formData.gas_direto + formData.gas_mgm + formData.gas_parceiro_social + formData.gas_parceiro_contrato === formData.gas ? 'text-green-400' : 'text-red-400'}`}>
                          Total: {formData.gas_direto + formData.gas_mgm + formData.gas_parceiro_social + formData.gas_parceiro_contrato}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* AT Origins */}
                  {formData.at > 0 && (
                    <div className="space-y-2">
                      <Label className="text-gray-300">AT (Total: {formData.at})</Label>
                      <div className="grid grid-cols-4 gap-2">
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.at_direto}
                            onChange={(e) => handleInputChange('at_direto', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">Direto</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.at_mgm}
                            onChange={(e) => handleInputChange('at_mgm', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">MGM</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.at_parceiro_social}
                            onChange={(e) => handleInputChange('at_parceiro_social', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">P. Social</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.at_parceiro_contrato}
                            onChange={(e) => handleInputChange('at_parceiro_contrato', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">P. Contrato</Label>
                        </div>
                      </div>
                      <div className="text-sm text-right">
                        <span className={`${formData.at_direto + formData.at_mgm + formData.at_parceiro_social + formData.at_parceiro_contrato === formData.at ? 'text-green-400' : 'text-red-400'}`}>
                          Total: {formData.at_direto + formData.at_mgm + formData.at_parceiro_social + formData.at_parceiro_contrato}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Solares Origins */}
                  {formData.solares > 0 && (
                    <div className="space-y-2">
                      <Label className="text-gray-300">Solares (Total: {formData.solares})</Label>
                      <div className="grid grid-cols-4 gap-2">
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.solares_direto}
                            onChange={(e) => handleInputChange('solares_direto', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">Direto</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.solares_mgm}
                            onChange={(e) => handleInputChange('solares_mgm', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">MGM</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.solares_parceiro_social}
                            onChange={(e) => handleInputChange('solares_parceiro_social', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">P. Social</Label>
                        </div>
                        <div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.solares_parceiro_contrato}
                            onChange={(e) => handleInputChange('solares_parceiro_contrato', parseInt(e.target.value) || 0)}
                            className="bg-gray-800/50 border-gray-600 text-white text-sm"
                          />
                          <Label className="text-xs text-text-tertiary">P. Contrato</Label>
                        </div>
                      </div>
                      <div className="text-sm text-right">
                        <span className={`${formData.solares_direto + formData.solares_mgm + formData.solares_parceiro_social + formData.solares_parceiro_contrato === formData.solares ? 'text-green-400' : 'text-red-400'}`}>
                          Total: {formData.solares_direto + formData.solares_mgm + formData.solares_parceiro_social + formData.solares_parceiro_contrato}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="energia" className="text-gray-300">Contratos Energia</Label>
                  <Input
                    id="energia"
                    type="number"
                    min="0"
                    value={formData.energia}
                    onChange={(e) => handleInputChange('energia', parseInt(e.target.value) || 0)}
                    className="bg-gray-800/50 border-gray-600 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gas" className="text-gray-300">Contratos Gás</Label>
                  <Input
                    id="gas"
                    type="number"
                    min="0"
                    value={formData.gas}
                    onChange={(e) => handleInputChange('gas', parseInt(e.target.value) || 0)}
                    className="bg-gray-800/50 border-gray-600 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="at" className="text-gray-300">Contratos AT</Label>
                  <Input
                    id="at"
                    type="number"
                    min="0"
                    value={formData.at}
                    onChange={(e) => handleInputChange('at', parseInt(e.target.value) || 0)}
                    className="bg-gray-800/50 border-gray-600 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="solares" className="text-gray-300">Contratos Solares</Label>
                  <Input
                    id="solares"
                    type="number"
                    min="0"
                    value={formData.solares}
                    onChange={(e) => handleInputChange('solares', parseInt(e.target.value) || 0)}
                    className="bg-gray-800/50 border-gray-600 text-white"
                  />
                </div>
              </div>

              {formData.solares > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="modulos_solares" className="text-gray-300">Nº Módulos Solares</Label>
                  <Input
                    id="modulos_solares"
                    type="number"
                    min="0"
                    value={formData.modulos_solares}
                    onChange={(e) => handleInputChange('modulos_solares', parseInt(e.target.value) || 0)}
                    className="bg-gray-800/50 border-gray-600 text-white"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="observacoes" className="text-gray-300">Observações</Label>
                <Textarea
                  id="observacoes"
                  value={formData.observacoes}
                  onChange={(e) => handleInputChange('observacoes', e.target.value)}
                  className="bg-gray-800/50 border-gray-600 text-white"
                  placeholder="Observações sobre o dia..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  type="submit" 
                  disabled={loading}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-600 text-white disabled:opacity-50"
                >
                  {loading ? 'A guardar...' : 'Guardar Registo'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                  className="border-gray-600 text-gray-300 hover:bg-gray-800"
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Registos List */}
      <div className="grid grid-cols-1 gap-4">
        {contratosDiarios.length === 0 ? (
          <Card className="border border-border-muted bg-surface-1/40 backdrop-blur-sm">
            <CardContent className="p-8 text-center">
              <Calendar className="w-16 h-16 text-text-tertiary mx-auto mb-4" />
              <p className="text-text-primary text-lg">Ainda não tens registos diários.</p>
              <p className="text-text-secondary">Clica em "Novo Registo" para começar.</p>
            </CardContent>
          </Card>
        ) : (
          contratosDiarios.map((registo) => (
            <Card 
              key={registo.id}
              className="border border-cyan-500/30 bg-black/40 backdrop-blur-sm hover:border-cyan-400/50 transition-colors"
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Calendar className="w-5 h-5 text-cyan-400" />
                    {new Date(registo.data_registo).toLocaleDateString('pt-PT', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </CardTitle>
                  <Badge 
                    variant={getEstadoVariant(registo.estado)}
                    className="flex items-center gap-1"
                  >
                    {getEstadoIcon(registo.estado)}
                    {registo.estado}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-cyan-400">{registo.energia}</p>
                    <p className="text-xs text-text-secondary">Energia</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-purple-400">{registo.gas}</p>
                    <p className="text-xs text-text-secondary">Gás</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-yellow-400">{registo.at}</p>
                    <p className="text-xs text-text-secondary">AT</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-400">{registo.solares}</p>
                    <p className="text-xs text-text-secondary">Solares</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-orange-400">{registo.pessoas_atendidas}</p>
                    <p className="text-xs text-text-secondary">Pessoas</p>
                  </div>
                </div>

                {registo.modulos_solares > 0 && (
                  <div className="mb-4 p-3 bg-green-500/10 rounded-lg border border-green-500/30">
                    <p className="text-sm text-green-400">
                      <strong>{registo.modulos_solares}</strong> módulos solares instalados
                    </p>
                  </div>
                )}

                {registo.observacoes && (
                  <div className="mt-4 p-3 bg-surface-2 rounded-lg border border-border-muted">
                    <p className="text-sm text-text-secondary font-medium">{registo.observacoes}</p>
                  </div>
                )}

                <div className="mt-4 p-3 bg-surface-2 rounded-lg border border-border-muted">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-cyan-400 font-semibold">
                        Contratos+AT: {registo.energia + registo.gas + registo.at}
                      </p>
                    </div>
                    <div>
                      <p className="text-green-400 font-semibold">
                        Solares: {registo.solares}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-text-secondary">
                    Pessoas Atendidas: {registo.pessoas_atendidas}
                  </div>
                </div>

                <div className="mt-4 flex justify-between items-center text-xs text-text-secondary">
                  <span>Origem: {registo.origem ? registo.origem.replace('_', ' ').toUpperCase() : 'Não definida'}</span>
                  <span>
                    {registo.estado === 'pendente' && 'Aguarda validação'}
                    {registo.estado === 'aprovado' && 'Aprovado pela coordenação'}
                    {registo.estado === 'rejeitado' && 'Rejeitado - verificar dados'}
                    {registo.estado === 'incompleto' && 'Incompleto - falta origem'}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};