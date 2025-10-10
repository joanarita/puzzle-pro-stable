import { useState } from 'react';
import { Settings, TrendingUp, Shield, History } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { useB2BStrategyParams } from '@/hooks/useB2BStrategyParams';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function B2BStrategyParams() {
  const { params, history, isLoading, isLoadingHistory, updateParams, isUpdating } = useB2BStrategyParams();

  const [tBase, setTBase] = useState(params?.t_base || 0.12);
  const [cmaMinimo, setCmaMinimo] = useState(params?.cma_minimo || 12000);
  const [margemMinKam, setMargemMinKam] = useState(params?.margem_min_kam || 10);
  const [margemMaxParceiro, setMargemMaxParceiro] = useState(params?.margem_max_parceiro || 30);
  const [valPropostaDias, setValPropostaDias] = useState(params?.val_proposta_dias || 30);
  const [faixasComissao, setFaixasComissao] = useState(
    params?.faixas_comissao || []
  );
  const [parcerias, setParcerias] = useState(
    params?.parcerias || { social: false, contrato: false, outro: false }
  );

  // Update local state when params load
  if (params && tBase === 0.12 && params.t_base !== 0.12) {
    setTBase(params.t_base);
    setCmaMinimo(params.cma_minimo);
    setMargemMinKam(params.margem_min_kam);
    setMargemMaxParceiro(params.margem_max_parceiro);
    setValPropostaDias(params.val_proposta_dias);
    setFaixasComissao(params.faixas_comissao);
    setParcerias(params.parcerias);
  }

  const handleSave = () => {
    updateParams({
      t_base: tBase,
      cma_minimo: cmaMinimo,
      margem_min_kam: margemMinKam,
      margem_max_parceiro: margemMaxParceiro,
      val_proposta_dias: valPropostaDias,
      faixas_comissao: faixasComissao,
      parcerias: parcerias,
    });
  };

  const addFaixaComissao = () => {
    setFaixasComissao([
      ...faixasComissao,
      { min: 0, max: null, comissao_eur: 0 },
    ]);
  };

  const removeFaixaComissao = (index: number) => {
    setFaixasComissao(faixasComissao.filter((_, i) => i !== index));
  };

  const updateFaixaComissao = (index: number, field: string, value: any) => {
    const newFaixas = [...faixasComissao];
    newFaixas[index] = { ...newFaixas[index], [field]: value };
    setFaixasComissao(newFaixas);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Parametrizações B2B</h1>
          <p className="text-muted-foreground">
            Configurações estratégicas do negócio B2B
          </p>
        </div>
      </div>

      {/* Limites de Consumo e Comissões */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Limites de Consumo e Comissões
          </CardTitle>
          <CardDescription>
            Defina os parâmetros base para cálculo de comissões
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tBase">T Base (€/kWh)</Label>
              <Input
                id="tBase"
                type="number"
                step="0.01"
                value={tBase}
                onChange={(e) => setTBase(parseFloat(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cmaMinimo">CMA Mínimo (kWh/ano)</Label>
              <Input
                id="cmaMinimo"
                type="number"
                value={cmaMinimo}
                onChange={(e) => setCmaMinimo(parseInt(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="margemMinKam">Margem K Mínima KAM (%)</Label>
              <Input
                id="margemMinKam"
                type="number"
                value={margemMinKam}
                onChange={(e) => setMargemMinKam(parseFloat(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="margemMaxParceiro">
                Margem Máxima Parceiro (%)
              </Label>
              <Input
                id="margemMaxParceiro"
                type="number"
                value={margemMaxParceiro}
                onChange={(e) => setMargemMaxParceiro(parseFloat(e.target.value))}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Regras Estratégicas de Negócio */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Regras Estratégicas de Negócio
          </CardTitle>
          <CardDescription>
            Configure faixas de comissionamento e condições especiais
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Faixas de Comissionamento</Label>
              <Button onClick={addFaixaComissao} size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Faixa
              </Button>
            </div>

            <div className="space-y-2">
              {faixasComissao.map((faixa, index) => (
                <div key={index} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Label>Mínimo (kWh)</Label>
                    <Input
                      type="number"
                      value={faixa.min}
                      onChange={(e) =>
                        updateFaixaComissao(index, 'min', parseInt(e.target.value))
                      }
                    />
                  </div>
                  <div className="flex-1">
                    <Label>Máximo (kWh)</Label>
                    <Input
                      type="number"
                      value={faixa.max || ''}
                      onChange={(e) =>
                        updateFaixaComissao(
                          index,
                          'max',
                          e.target.value ? parseInt(e.target.value) : null
                        )
                      }
                      placeholder="Sem limite"
                    />
                  </div>
                  <div className="flex-1">
                    <Label>Comissão (€)</Label>
                    <Input
                      type="number"
                      value={faixa.comissao_eur}
                      onChange={(e) =>
                        updateFaixaComissao(
                          index,
                          'comissao_eur',
                          parseFloat(e.target.value)
                        )
                      }
                    />
                  </div>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => removeFaixaComissao(index)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="valPropostaDias">
              Validade Máxima de Propostas (dias)
            </Label>
            <Input
              id="valPropostaDias"
              type="number"
              value={valPropostaDias}
              onChange={(e) => setValPropostaDias(parseInt(e.target.value))}
            />
          </div>

          <Separator />

          <div className="space-y-3">
            <Label>Condições Especiais de Parceria</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="social"
                  checked={parcerias.social}
                  onCheckedChange={(checked) =>
                    setParcerias({ ...parcerias, social: checked as boolean })
                  }
                />
                <label htmlFor="social" className="cursor-pointer">
                  Social
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="contrato"
                  checked={parcerias.contrato}
                  onCheckedChange={(checked) =>
                    setParcerias({ ...parcerias, contrato: checked as boolean })
                  }
                />
                <label htmlFor="contrato" className="cursor-pointer">
                  Contrato
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="outro"
                  checked={parcerias.outro}
                  onCheckedChange={(checked) =>
                    setParcerias({ ...parcerias, outro: checked as boolean })
                  }
                />
                <label htmlFor="outro" className="cursor-pointer">
                  Outro
                </label>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Auditoria e Logs */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            Auditoria e Logs Estratégicos
          </CardTitle>
          <CardDescription>
            Histórico de alterações aos parâmetros estratégicos
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingHistory ? (
            <div className="flex justify-center p-4">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : history && history.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Parâmetro</TableHead>
                  <TableHead>Valor Anterior</TableHead>
                  <TableHead>Valor Novo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      {format(new Date(item.created_at), 'dd/MM/yyyy HH:mm', {
                        locale: ptBR,
                      })}
                    </TableCell>
                    <TableCell>{item.parametro_alterado}</TableCell>
                    <TableCell>{item.valor_anterior}</TableCell>
                    <TableCell className="font-medium">
                      {item.valor_novo}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-muted-foreground text-center py-4">
              Nenhuma alteração registada ainda
            </p>
          )}
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end gap-2">
        <Button onClick={handleSave} disabled={isUpdating}>
          {isUpdating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Guardar Alterações
        </Button>
      </div>
    </div>
  );
}
