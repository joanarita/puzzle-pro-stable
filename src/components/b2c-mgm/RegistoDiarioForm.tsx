import { useState, FormEvent } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRegistosDiarios } from "@/hooks/useRegistosDiarios";
import { FileText, Save, CheckCircle, Clock, XCircle, AlertTriangle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function RegistoDiarioForm() {
  const { profile } = useAuth();
  const { registoHoje, saveRegisto, isSaving } = useRegistosDiarios();
  const isKAM = profile?.role === 'kam';

  const [formData, setFormData] = useState({
    contratos_energia: registoHoje?.contratos_energia || 0,
    contratos_gas: registoHoje?.contratos_gas || 0,
    num_at: registoHoje?.num_at || 0,
    contratos_solares: registoHoje?.contratos_solares || 0,
    num_modulos_solares: registoHoje?.num_modulos_solares || 0,
    pessoas_atendidas: registoHoje?.pessoas_atendidas || 0,
    origem_direto: registoHoje?.origem_direto || 0,
    origem_mgm: registoHoje?.origem_mgm || 0,
    origem_parceiro_social: registoHoje?.origem_parceiro_social || 0,
    origem_parceiro_contrato: registoHoje?.origem_parceiro_contrato || 0,
    loja_nome: registoHoje?.loja_nome || "",
    substituicao_ativa: registoHoje?.substituicao_ativa || false,
    observacoes: registoHoje?.observacoes || "",
  });

  const [validationError, setValidationError] = useState<string | null>(null);

  // Calculate totals
  const totalContratos = formData.contratos_energia + formData.contratos_gas + 
                        formData.num_at + formData.contratos_solares;
  const totalOrigens = formData.origem_direto + formData.origem_mgm + 
                      formData.origem_parceiro_social + formData.origem_parceiro_contrato;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    
    // Validate: total contracts must match total origins
    if (totalContratos !== totalOrigens) {
      setValidationError(
        `⚠️ O total de contratos (${totalContratos}) não coincide com as origens (${totalOrigens}). Corrige antes de submeter.`
      );
      return;
    }

    setValidationError(null);
    saveRegisto(formData);
  };

  const getStatusBadge = () => {
    if (!registoHoje) return null;
    
    const statusConfig = {
      pendente: { icon: Clock, label: "Pendente", variant: "secondary" as const },
      aprovado: { icon: CheckCircle, label: "Aprovado", variant: "default" as const },
      rejeitado: { icon: XCircle, label: "Rejeitado", variant: "destructive" as const },
    };

    const config = statusConfig[registoHoje.status];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Registo Diário - {new Date().toLocaleDateString('pt-PT')}
            </CardTitle>
            <CardDescription className="mt-1">
              Regista a tua atividade diária. Todos os campos são obrigatórios.
            </CardDescription>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Validation Error Alert */}
          {validationError && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{validationError}</AlertDescription>
            </Alert>
          )}

          {/* Totals Summary */}
          <div className="grid gap-4 md:grid-cols-2 p-4 bg-muted rounded-lg">
            <div className="space-y-1">
              <p className="text-sm font-medium">Total de Contratos</p>
              <p className="text-2xl font-bold">{totalContratos}</p>
              <p className="text-xs text-muted-foreground">
                Energia: {formData.contratos_energia} | Gás: {formData.contratos_gas} | 
                AT: {formData.num_at} | Solar: {formData.contratos_solares}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Total de Origens</p>
              <p className={`text-2xl font-bold ${totalContratos !== totalOrigens ? 'text-destructive' : 'text-primary'}`}>
                {totalOrigens}
              </p>
              <p className="text-xs text-muted-foreground">
                Direto: {formData.origem_direto} | MGM: {formData.origem_mgm} | 
                Social: {formData.origem_parceiro_social} | Contrato: {formData.origem_parceiro_contrato}
              </p>
            </div>
          </div>
          {/* Contratos */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="contratos_energia">Contratos Energia</Label>
              <Input
                id="contratos_energia"
                type="number"
                min="0"
                value={formData.contratos_energia}
                onChange={(e) => setFormData(prev => ({ ...prev, contratos_energia: parseInt(e.target.value) || 0 }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contratos_gas">Contratos Gás</Label>
              <Input
                id="contratos_gas"
                type="number"
                min="0"
                value={formData.contratos_gas}
                onChange={(e) => setFormData(prev => ({ ...prev, contratos_gas: parseInt(e.target.value) || 0 }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="num_at">Nº de AT</Label>
              <Input
                id="num_at"
                type="number"
                min="0"
                value={formData.num_at}
                onChange={(e) => setFormData(prev => ({ ...prev, num_at: parseInt(e.target.value) || 0 }))}
              />
            </div>
          </div>

          {/* Solar */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="contratos_solares">Contratos Solares</Label>
              <Input
                id="contratos_solares"
                type="number"
                min="0"
                value={formData.contratos_solares}
                onChange={(e) => setFormData(prev => ({ ...prev, contratos_solares: parseInt(e.target.value) || 0 }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="num_modulos_solares">Nº Módulos Solares</Label>
              <Input
                id="num_modulos_solares"
                type="number"
                min="0"
                value={formData.num_modulos_solares}
                onChange={(e) => setFormData(prev => ({ ...prev, num_modulos_solares: parseInt(e.target.value) || 0 }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pessoas_atendidas">Pessoas Atendidas (Fluxo Loja)</Label>
              <Input
                id="pessoas_atendidas"
                type="number"
                min="0"
                value={formData.pessoas_atendidas}
                onChange={(e) => setFormData(prev => ({ ...prev, pessoas_atendidas: parseInt(e.target.value) || 0 }))}
              />
            </div>
          </div>

          {/* Origem */}
          <div className="space-y-2">
            <Label className="text-base font-semibold">Origem dos Contratos</Label>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="origem_direto">Direto</Label>
                <Input
                  id="origem_direto"
                  type="number"
                  min="0"
                  value={formData.origem_direto}
                  onChange={(e) => setFormData(prev => ({ ...prev, origem_direto: parseInt(e.target.value) || 0 }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="origem_mgm">MGM</Label>
                <Input
                  id="origem_mgm"
                  type="number"
                  min="0"
                  value={formData.origem_mgm}
                  onChange={(e) => setFormData(prev => ({ ...prev, origem_mgm: parseInt(e.target.value) || 0 }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="origem_parceiro_social">Parceiro Social</Label>
                <Input
                  id="origem_parceiro_social"
                  type="number"
                  min="0"
                  value={formData.origem_parceiro_social}
                  onChange={(e) => setFormData(prev => ({ ...prev, origem_parceiro_social: parseInt(e.target.value) || 0 }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="origem_parceiro_contrato">Parceiro Contrato</Label>
                <Input
                  id="origem_parceiro_contrato"
                  type="number"
                  min="0"
                  value={formData.origem_parceiro_contrato}
                  onChange={(e) => setFormData(prev => ({ ...prev, origem_parceiro_contrato: parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>
          </div>

          {/* KAM Substitution Fields */}
          {isKAM && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="loja_nome">Loja (se em substituição)</Label>
                <Input
                  id="loja_nome"
                  placeholder="Nome da loja"
                  value={formData.loja_nome}
                  onChange={(e) => setFormData(prev => ({ ...prev, loja_nome: e.target.value, substituicao_ativa: !!e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">
                  Preenche apenas se estiveres em substituição. Os resultados contarão para a loja.
                </p>
              </div>
            </div>
          )}

          {/* Observações */}
          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações (opcional)</Label>
            <Textarea
              id="observacoes"
              placeholder="Notas adicionais sobre o dia..."
              value={formData.observacoes}
              onChange={(e) => setFormData(prev => ({ ...prev, observacoes: e.target.value }))}
              rows={3}
            />
          </div>

          <Button type="submit" disabled={isSaving} className="w-full">
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "A guardar..." : "Guardar Registo"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
