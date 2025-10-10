import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { Calculator, Target, TrendingUp, Users } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useB2BSimulator } from '@/hooks/useB2BSimulator';
import { useB2BParameters } from '@/hooks/useB2BParameters';
import { useTParameters } from '@/hooks/useTParameters';
import { useDraftSimulations } from '@/hooks/useDraftSimulations';
import { KMarginWarning, OptimalRangeIndicator } from '@/components/b2b/KMarginWarning';
import { SaveDraftModal } from '@/components/b2b/SaveDraftModal';
import { toast } from 'sonner';

interface SimulationResult {
  k: number;
  p: number;
  c: number;
  t: number;
  comissao: number;
}

interface B2BSimulatorProps {
  onCreateContract?: (data: {
    consumo_mensal_kwh: number;
    duracao_meses: number;
    k_margem: number;
    comissao_estimada: number;
    has_partner?: boolean;
    partner_margin?: number;
    partner_value?: number;
    kam_value: number;
  }) => void;
  prefilledData?: {
    consumo_mensal_kwh: number;
    duracao_meses: number;
    k_margem: number;
  };
  showCreateContract?: boolean; // New prop to control button visibility
}

// This function is now replaced by the T parameters system

export function B2BSimulator({ onCreateContract, prefilledData, showCreateContract = true }: B2BSimulatorProps) {
  const [consumoMensal, setConsumoMensal] = useState<number>(prefilledData?.consumo_mensal_kwh || 1000);
  const [duracaoMeses, setDuracaoMeses] = useState<number>(prefilledData?.duracao_meses || 12);
  const [selectedK, setSelectedK] = useState<number>(prefilledData?.k_margem || 15);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isDraftModalOpen, setIsDraftModalOpen] = useState(false);
  
  // Commission distribution state
  const [hasPartner, setHasPartner] = useState<'sim' | 'nao'>('nao');
  const [partnerMargin, setPartnerMargin] = useState<number>(15);
  
  const { createSimulation, isCreating, simulationHistory } = useB2BSimulator();
  const { 
    getTBaseValue, 
    getMaxPartnerMargin, 
    getMinKamMargin, 
    getMinCMA, 
    getConsumptionThreshold,
    isLoading: isLoadingParams 
  } = useB2BParameters();
  const { getAllScenarios, calculateCommissionWithT, hasMultipleScenarios, isLoading: isLoadingT } = useTParameters();
  const { draftSimulations } = useDraftSimulations();

  // Generate K values from 5 to 30
  const kValues = Array.from({ length: 26 }, (_, i) => i + 5);

  // Calculate CMA and commission for current inputs
  const cmaCalculated = consumoMensal * duracaoMeses;
  const comissaoCalculated = calculateCommissionWithT(cmaCalculated, selectedK);
  // Get all scenarios for display
  const allScenarios = getAllScenarios(cmaCalculated, selectedK);
  
  // Get current parameters from Direction
  const currentTBase = getTBaseValue();
  const maxPartnerMargin = getMaxPartnerMargin();
  const minKamMargin = getMinKamMargin();
  const minCMA = getMinCMA();
  const consumptionThreshold = getConsumptionThreshold();
  
  // Calculate commission distribution
  const partnerValue = hasPartner === 'sim' ? (comissaoCalculated * partnerMargin) / 100 : 0;
  const kamValue = comissaoCalculated - partnerValue;
  const kamMarginPercent = kamValue > 0 ? (kamValue / comissaoCalculated) * 100 : 0;

  // Validations with real-time parameters
  const isPartnerMarginValid = partnerMargin <= maxPartnerMargin;
  const isKamMarginValid = kamMarginPercent >= minKamMargin;
  const isCMAValid = cmaCalculated >= minCMA;
  const isAboveConsumptionThreshold = consumoMensal >= consumptionThreshold;
  const isHighMargin = partnerMargin >= (maxPartnerMargin * 0.9); // 90% of max

  // Auto-simulate if prefilled data is provided
  useEffect(() => {
    if (prefilledData) {
      setIsSimulating(true);
      // Simulate user interaction
      setTimeout(() => setIsSimulating(false), 500);
    }
  }, [prefilledData]);

  const handleCreateSimulation = async () => {
    if (!consumoMensal || !duracaoMeses) {
      toast.error('Por favor, preencha o consumo mensal e duração do contrato');
      return;
    }

    // Validate CMA minimum
    if (!isCMAValid) {
      toast.error(`CMA deve ser superior a ${minCMA.toLocaleString()} kWh/ano. Atual: ${cmaCalculated.toLocaleString()} kWh`);
      return;
    }

    // Validate partner margin
    if (hasPartner === 'sim' && !isPartnerMarginValid) {
      toast.error(`Margem do parceiro não pode exceder ${maxPartnerMargin}%. Atual: ${partnerMargin}%`);
      return;
    }

    // Validate KAM margin
    if (!isKamMarginValid) {
      toast.error(`Margem do KAM deve ser superior a ${minKamMargin}%. Atual: ${kamMarginPercent.toFixed(1)}%`);
      return;
    }

    try {
      setIsSimulating(true);
      
      // Create simulation in backend for history tracking
      await createSimulation.mutateAsync({
        consumo_mensal_kwh: consumoMensal,
        duracao_meses: duracaoMeses,
        valores_k: [selectedK], // Only save selected K
        has_partner: hasPartner === 'sim',
        partner_margin: hasPartner === 'sim' ? partnerMargin : null,
        partner_value: hasPartner === 'sim' ? partnerValue : null,
        kam_value: kamValue,
        total_commission: comissaoCalculated,
        is_high_margin: isHighMargin && hasPartner === 'sim',
        scenarios_tested: allScenarios
        // Note: Applied parameters are stored in the simulation for historical reference
        // but not in the current hook interface - they're captured in the backend
      });
      
      toast.success('Simulação criada com sucesso!');
      
    } catch (error) {
      console.error('Simulation error:', error);
      toast.error('Erro ao criar simulação');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleCreateContract = () => {
    // Validate before creating contract
    if (!isCMAValid) {
      toast.error(`Contrato bloqueado: CMA deve ser superior a ${minCMA.toLocaleString()} kWh/ano`);
      return;
    }

    if (hasPartner === 'sim' && !isPartnerMarginValid) {
      toast.error(`Contrato bloqueado: Margem do parceiro excede o limite de ${maxPartnerMargin}%`);
      return;
    }

    if (!isKamMarginValid) {
      toast.error(`Contrato bloqueado: Margem do KAM abaixo do mínimo de ${minKamMargin}%`);
      return;
    }

    if (onCreateContract) {
      onCreateContract({
        consumo_mensal_kwh: consumoMensal,
        duracao_meses: duracaoMeses,
        k_margem: selectedK,
        comissao_estimada: comissaoCalculated,
        has_partner: hasPartner === 'sim',
        partner_margin: hasPartner === 'sim' ? partnerMargin : undefined,
        partner_value: hasPartner === 'sim' ? partnerValue : undefined,
        kam_value: kamValue
      });

      toast.success('Contrato criado com sucesso!');
    }
  };

  // Chart data for visualization with better colors
  const chartData = [
    {
      name: 'KAM',
      value: kamValue,
      fill: '#2563eb' // Blue for KAM
    },
    ...(hasPartner === 'sim' ? [{
      name: 'Parceiro',
      value: partnerValue,
      fill: '#16a34a' // Green for Partner
    }] : [])
  ];

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Simulador B2B - Cálculo de Comissões
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="consumo">Consumo Mensal (kWh)</Label>
              <Input
                id="consumo"
                type="number"
                min="1"
                value={consumoMensal}
                onChange={(e) => setConsumoMensal(Number(e.target.value))}
                placeholder="Ex: 1000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="duracao">Duração do Contrato (meses)</Label>
              <Input
                id="duracao"
                type="number"
                min="1"
                max="120"
                value={duracaoMeses}
                onChange={(e) => setDuracaoMeses(Number(e.target.value))}
                placeholder="Ex: 12"
              />
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
            <Target className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm font-medium">CMA Calculado</p>
              <p className="text-lg font-bold">{cmaCalculated.toLocaleString()} kWh</p>
            </div>
          </div>
        </CardContent>
      </Card>

          {/* K Selection and Result */}
          <Card>
            <CardHeader>
              <CardTitle>Seleção de Margem K</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* K Value Selector */}
              <div>
                <Label className="text-sm font-medium mb-2 block">
                  Selecionar Margem K (Parceiro)
                </Label>
                <div className="flex flex-wrap gap-2">
                  {kValues.map((k) => (
                    <Button
                      key={k}
                      variant={selectedK === k ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedK(k)}
                    >
                      K={k}
                    </Button>
                  ))}
                </div>
                
                {/* Optimal Range Indicator */}
                <div className="mt-3">
                  <OptimalRangeIndicator kValue={selectedK} />
                </div>
              </div>

              {/* K Margin Warning */}
              <KMarginWarning kValue={selectedK} />

          {/* Commission Result & Distribution */}
          <div className="space-y-4">
            {/* Total Commission */}
            <div className="p-6 bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 rounded-lg">
              <div className="text-center">
                <h4 className="text-lg font-semibold mb-2">Resultado para K = {selectedK}</h4>
                <div className="text-3xl font-bold text-primary">
                  {comissaoCalculated.toLocaleString('pt-PT', {
                    style: 'currency',
                    currency: 'EUR'
                  })}
                </div>
                <p className="text-sm text-muted-foreground mt-1">Comissão Total Estimada</p>
              </div>
            </div>

            {/* Partner Distribution Question */}
            <div className="space-y-4 p-4 border rounded-lg">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <Label className="text-base font-semibold">Este negócio tem parceiro associado?</Label>
              </div>
              
              <RadioGroup value={hasPartner} onValueChange={(value) => setHasPartner(value as 'sim' | 'nao')}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="nao" id="nao" />
                  <Label htmlFor="nao">Não - Todo o valor é comissão do KAM</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="sim" id="sim" />
                  <Label htmlFor="sim">Sim - Distribuir comissão com parceiro</Label>
                </div>
              </RadioGroup>

                {hasPartner === 'sim' && (
                <div className="space-y-3 pt-3 border-t">
                  <Label className="text-sm font-medium">
                    Margem para o parceiro: {partnerMargin}% 
                    {isLoadingParams && <span className="text-muted-foreground ml-2">(carregando limites...)</span>}
                  </Label>
                  <Slider
                    value={[partnerMargin]}
                    onValueChange={(value) => setPartnerMargin(value[0])}
                    max={maxPartnerMargin}
                    min={5}
                    step={1}
                    className="w-full"
                    disabled={isLoadingParams}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>5% (Mínimo)</span>
                    <span>{maxPartnerMargin}% (Máximo permitido)</span>
                  </div>
                  
                  {!isPartnerMarginValid && (
                    <div className="text-sm text-destructive font-medium">
                      ⚠️ Margem excede o limite máximo de {maxPartnerMargin}%
                    </div>
                  )}
                  
                  {isHighMargin && isPartnerMarginValid && (
                    <div className="text-sm text-orange-600 font-medium">
                     ⚠️ Margem elevada - Coordenação será notificada
                    </div>
                   )}
                 </div>
               )}
             </div>

              {/* Validation Alerts */}
              <div className="space-y-2">
                {!isCMAValid && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-gray-900 text-sm">
                    ❌ <strong>CMA inválido:</strong> Mínimo exigido: {minCMA.toLocaleString()} kWh/ano. Atual: {cmaCalculated.toLocaleString()} kWh
                  </div>
                )}
                
                {!isKamMarginValid && hasPartner === 'sim' && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-gray-900 text-sm">
                    ❌ <strong>Margem KAM insuficiente:</strong> Mínimo exigido: {minKamMargin}%. Atual: {kamMarginPercent.toFixed(1)}%
                  </div>
                )}
                
                {!isAboveConsumptionThreshold && (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-gray-900 text-sm">
                    ⚠️ <strong>Alerta de consumo:</strong> Consumo mensal ({consumoMensal.toLocaleString()} kWh) está abaixo do limiar ({consumptionThreshold.toLocaleString()} kWh)
                  </div>
                )}
            </div>

            {/* Distribution Table */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                <Label className="text-base font-semibold">Distribuição de Comissão</Label>
              </div>
              
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-3 font-medium">Tipo</th>
                      <th className="text-right p-3 font-medium">Valor (€)</th>
                      <th className="text-right p-3 font-medium">Percentagem</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t bg-gradient-to-r from-primary/5 to-primary/10">
                      <td className="p-3 font-bold text-primary">💰 Comissão Total</td>
                      <td className="p-3 text-right font-bold text-primary text-lg">
                        {comissaoCalculated.toLocaleString('pt-PT', {
                          style: 'currency',
                          currency: 'EUR'
                        })}
                      </td>
                      <td className="p-3 text-right font-medium text-primary">100%</td>
                    </tr>
                    <tr className="border-t bg-blue-50/50">
                      <td className="p-3 font-semibold text-blue-800">💼 Comissão do KAM</td>
                      <td className="p-3 text-right font-bold text-blue-800">
                        {kamValue.toLocaleString('pt-PT', {
                          style: 'currency',
                          currency: 'EUR'
                        })}
                      </td>
                      <td className="p-3 text-right font-medium text-blue-600">
                        {((kamValue / comissaoCalculated) * 100).toFixed(1)}%
                      </td>
                    </tr>
                    {hasPartner === 'sim' && (
                      <tr className="border-t bg-green-50/50">
                        <td className="p-3 font-semibold text-green-800">🤝 Comissão do Parceiro</td>
                        <td className="p-3 text-right font-bold text-green-800">
                          {partnerValue.toLocaleString('pt-PT', {
                            style: 'currency',
                            currency: 'EUR'
                          })}
                        </td>
                        <td className="p-3 text-right font-medium text-green-600">
                          {partnerMargin}%
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Distribution Chart */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">Visualização da Distribuição</Label>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis tickFormatter={(value) => `€${(value/1000).toFixed(1)}k`} />
                    <Tooltip 
                      formatter={(value: number) => [
                        value.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' }),
                        'Valor'
                      ]}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
            </div>

            {/* Advanced Scenarios Section */}
            {hasMultipleScenarios && allScenarios.length > 1 && (
              <div className="space-y-3 mt-6 p-4 border rounded-lg bg-amber-50/50">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-amber-600" />
                  <Label className="text-base font-semibold text-amber-800">Cenários Avançados</Label>
                </div>
                
                <div className="text-sm text-amber-700 bg-amber-100 p-3 rounded border-l-4 border-amber-500">
                  ⚠️ Os valores podem variar consoante cenários definidos pela Direção
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-amber-100">
                      <tr>
                        <th className="text-left p-3 font-medium text-amber-800">Cenário</th>
                        <th className="text-right p-3 font-medium text-amber-800">Comissão Total (€)</th>
                        <th className="text-center p-3 font-medium text-amber-800">Aplicável</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allScenarios.map((scenario, index) => (
                        <tr key={index} className={`border-t ${scenario.cma_applicable ? 'bg-green-50' : 'bg-gray-50'}`}>
                          <td className="p-3 font-medium">
                            {scenario.scenario_name}
                            {scenario.cma_applicable && <span className="ml-2 text-green-600">✓</span>}
                          </td>
                          <td className="p-3 text-right font-semibold">
                            {scenario.comissao_total.toLocaleString('pt-PT', {
                              style: 'currency',
                              currency: 'EUR'
                            })}
                          </td>
                          <td className="p-3 text-center">
                            {scenario.cma_applicable ? (
                              <Badge variant="secondary" className="bg-green-100 text-green-800">
                                Sim
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-text-secondary">
                                Não
                              </Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                <div className="text-xs text-amber-600 italic">
                  * O cenário aplicável é determinado automaticamente com base no CMA calculado
                </div>
              </div>
            )}
          </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            {/* Primary Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {showCreateContract && onCreateContract && (
                <Button 
                  onClick={handleCreateContract}
                  className="w-full"
                  size="lg"
                  disabled={
                    !consumoMensal || 
                    !duracaoMeses || 
                    !isCMAValid ||
                    !isKamMarginValid ||
                    (hasPartner === 'sim' && !isPartnerMarginValid) || 
                    isLoadingT
                  }
                >
                  {isLoadingT ? 'Carregando cenários...' : 
                    (!isCMAValid || !isKamMarginValid || (hasPartner === 'sim' && !isPartnerMarginValid))
                      ? 'Contrato Bloqueado'
                      : `Fechar como Contrato (K=${selectedK})`
                  }
                </Button>
              )}
              
              <Button 
                onClick={() => setIsDraftModalOpen(true)}
                className="w-full"
                size="lg"
                variant="outline"
                disabled={!consumoMensal || !duracaoMeses || isLoadingT}
              >
                Guardar como Cenário Rascunho
              </Button>
            </div>
            
            {/* Secondary Action */}
            <Button 
              onClick={handleCreateSimulation} 
              disabled={
                isSimulating || 
                isCreating || 
                !consumoMensal || 
                !duracaoMeses || 
                !isCMAValid ||
                !isKamMarginValid ||
                (hasPartner === 'sim' && !isPartnerMarginValid) || 
                isLoadingT
              }
              className="w-full"
              variant="secondary"
              size="sm"
            >
              {(isSimulating || isCreating) ? 'Guardando Simulação...' : isLoadingT ? 'Carregando cenários...' : 
                (!isCMAValid || !isKamMarginValid || (hasPartner === 'sim' && !isPartnerMarginValid)) 
                  ? 'Simulação Bloqueada - Verifique os parâmetros' 
                  : 'Guardar no Histórico'
              }
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Simulation History */}
      {simulationHistory && simulationHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Histórico de Simulações</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {simulationHistory.slice(0, 5).map((sim) => (
                <div key={sim.id} className="flex items-center justify-between p-3 bg-muted rounded border">
                  <div className="text-sm">
                    <span className="font-medium">{sim.consumo_mensal_kwh} kWh/mês</span>
                    <span className="text-muted-foreground"> × {sim.duracao_meses} meses</span>
                    <span className="text-muted-foreground"> (CMA: {sim.cma_kwh} kWh)</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(sim.created_at).toLocaleDateString('pt-PT')}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Draft Simulations */}
      {draftSimulations && draftSimulations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Cenários Rascunho Guardados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {draftSimulations.slice(0, 3).map((draft) => (
                <div key={draft.id} className="flex items-center justify-between p-3 bg-blue-50 rounded border border-blue-200">
                  <div className="flex-1">
                    <div className="font-medium text-blue-900">{draft.nome_cenario}</div>
                    <div className="text-sm text-blue-700">
                      K={draft.k_margem} • {draft.consumo_mensal_kwh} kWh/mês • {draft.duracao_meses} meses
                    </div>
                    <div className="text-sm font-semibold text-blue-800">
                      {draft.comissao_calculada.toLocaleString('pt-PT', {
                        style: 'currency',
                        currency: 'EUR'
                      })}
                    </div>
                  </div>
                  <div className="text-xs text-blue-600">
                    {new Date(draft.created_at).toLocaleDateString('pt-PT')}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Save Draft Modal */}
      <SaveDraftModal 
        isOpen={isDraftModalOpen}
        onClose={() => setIsDraftModalOpen(false)}
        simulationData={{
          consumo_mensal_kwh: consumoMensal,
          duracao_meses: duracaoMeses,
          k_margem: selectedK,
          comissao_calculada: comissaoCalculated,
          distribuicao_comissao: {
            has_partner: hasPartner,
            partner_margin: hasPartner === 'sim' ? partnerMargin : null,
            partner_value: hasPartner === 'sim' ? partnerValue : null,
            kam_value: kamValue
          },
          cenarios_testados: allScenarios
        }}
      />
    </div>
  );
}