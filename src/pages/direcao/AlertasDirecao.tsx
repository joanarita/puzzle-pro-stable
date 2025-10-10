import { useState } from "react";
import { useDirectionAlerts, AlertRule } from "@/hooks/useDirectionAlerts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VisualAuditPanel } from "@/components/direcao/VisualAuditPanel";
import { SystemFlowTester } from "@/components/direcao/SystemFlowTester";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  AlertTriangle, 
  CheckCircle2, 
  Activity, 
  TrendingUp,
  Play,
  Plus,
  Edit,
  Trash2,
  ArrowUp
} from "lucide-react";

const priorityColors = {
  baixa: 'bg-blue-500/10 text-blue-500',
  media: 'bg-yellow-500/10 text-yellow-500',
  alta: 'bg-orange-500/10 text-orange-500',
  critica: 'bg-red-500/10 text-red-500',
};

const emptyRule: Partial<AlertRule> = {
  nome: '',
  descricao: '',
  metrica: 'tarefas_vencidas_kam',
  condicao: '>',
  valor: 0,
  periodo: '7 days',
  filtro_nivel: 'comercial',
  filtro_publico: 'todos',
  filtro_loja: null,
  prioridade: 'media',
  ativo: true,
};

export default function AlertasDirecao() {
  const [ruleDialogOpen, setRuleDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedRule, setSelectedRule] = useState<Partial<AlertRule>>(emptyRule);
  const [ruleToDelete, setRuleToDelete] = useState<string | null>(null);

  const {
    summary,
    alerts,
    rules,
    isLoading,
    resolveAlert,
    escalateAlert,
    saveRule,
    deleteRule,
    runRules,
    isResolving,
    isEscalating,
    isSavingRule,
    isDeletingRule,
    isRunningRules,
  } = useDirectionAlerts();

  const handleEditRule = (rule: AlertRule) => {
    setSelectedRule(rule);
    setRuleDialogOpen(true);
  };

  const handleNewRule = () => {
    setSelectedRule(emptyRule);
    setRuleDialogOpen(true);
  };

  const handleSaveRule = () => {
    saveRule(selectedRule);
    setRuleDialogOpen(false);
  };

  const handleDeleteRule = (ruleId: string) => {
    setRuleToDelete(ruleId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (ruleToDelete) {
      deleteRule(ruleToDelete);
      setDeleteDialogOpen(false);
      setRuleToDelete(null);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Alertas & Notificações</h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {isLoading ? (
          <>
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
          </>
        ) : (
          <>
            <Stat
              label="Alertas Ativos"
              value={summary?.ativos || 0}
              icon={Activity}
              variant="default"
            />
            <Stat
              label="Prioridade Alta"
              value={summary?.alta || 0}
              icon={AlertTriangle}
              variant="warning"
            />
            <Stat
              label="Escalados"
              value={summary?.escalados || 0}
              icon={TrendingUp}
              variant="danger"
            />
            <Stat
              label="Resolvidos"
              value={summary?.resolvidos || 0}
              icon={CheckCircle2}
              variant="success"
            />
          </>
        )}
      </div>

      <Tabs defaultValue="alerts" className="space-y-6">
        <TabsList>
          <TabsTrigger value="alerts">Alertas Globais</TabsTrigger>
          <TabsTrigger value="rules">Regras de Alerta</TabsTrigger>
          <TabsTrigger value="tests">Testes de Fluxo</TabsTrigger>
          <TabsTrigger value="audit">Auditoria Visual</TabsTrigger>
        </TabsList>

        {/* Global Alerts Tab */}
        <TabsContent value="alerts">
          <Card>
            <CardHeader>
              <CardTitle>Alertas Globais Ativos</CardTitle>
            </CardHeader>
            <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-2">
                      <Skeleton className="h-5 w-1/2" />
                      <Skeleton className="h-5 w-20" />
                      <Skeleton className="h-5 w-24" />
                    </div>
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                ))}
              </div>
            ) : alerts.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="mx-auto h-12 w-12 mb-4 text-success" />
                <p className="text-text-primary font-semibold">Sem desvios globais no momento 🎯</p>
                <p className="text-text-secondary text-sm mt-2">O sistema está a funcionar normalmente.</p>
              </div>
            ) : (
                <div className="space-y-4">
                  {(alerts ?? []).map((alert) => (
                    <div
                      key={alert.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">{alert.titulo}</h3>
                          <Badge className={priorityColors[alert.prioridade as keyof typeof priorityColors] || priorityColors.media}>
                            {alert.prioridade?.toUpperCase() || 'MÉDIA'}
                          </Badge>
                          {alert.loja_id && (
                            <Badge variant="outline">Loja: {alert.loja_id.substring(0, 8)}</Badge>
                          )}
                        </div>
                        {alert.mensagem && (
                          <p className="text-sm text-muted-foreground">{alert.mensagem}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Criado em: {new Date(alert.criado_em).toLocaleString()}
                        </p>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => escalateAlert(alert)}
                          disabled={isEscalating || alert.prioridade === 'alta'}
                        >
                          <ArrowUp className="w-4 h-4 mr-2" />
                          Escalar
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => resolveAlert(alert.id)}
                          disabled={isResolving}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                          Resolver
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Rules Tab */}
        <TabsContent value="rules">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Regras de Alerta</CardTitle>
              <div className="flex gap-2">
                <Button onClick={() => runRules()} disabled={isRunningRules}>
                  <Play className="w-4 h-4 mr-2" />
                  Executar Agora
                </Button>
                <Button onClick={handleNewRule}>
                  <Plus className="w-4 h-4 mr-2" />
                  Nova Regra
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}
                </div>
              ) : rules.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <AlertTriangle className="mx-auto h-12 w-12 mb-4 opacity-50" />
                  <p>Nenhuma regra configurada</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(rules ?? []).map((rule) => (
                    <div
                      key={rule.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">{rule.nome}</h3>
                          <Badge className={priorityColors[rule.prioridade]}>
                            {rule.prioridade}
                          </Badge>
                          <Badge variant={rule.ativo ? "default" : "secondary"}>
                            {rule.ativo ? 'Ativa' : 'Inativa'}
                          </Badge>
                        </div>
                        {rule.descricao && (
                          <p className="text-sm text-muted-foreground">{rule.descricao}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {rule.metrica} {rule.condicao} {rule.valor} | Período: {rule.periodo} | Nível: {rule.filtro_nivel}
                        </p>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditRule(rule)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteRule(rule.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* System Flow Tests Tab - Only for Direction */}
        <TabsContent value="tests">
          <SystemFlowTester />
        </TabsContent>

        {/* Visual Audit Tab - Only for Direction */}
        <TabsContent value="audit">
          <VisualAuditPanel />
        </TabsContent>
      </Tabs>

      {/* Rule Dialog */}
      <Dialog open={ruleDialogOpen} onOpenChange={setRuleDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedRule.id ? 'Editar Regra' : 'Nova Regra'}</DialogTitle>
            <DialogDescription>
              Configure os parâmetros da regra de alerta
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Nome</Label>
                <Input
                  value={selectedRule.nome}
                  onChange={(e) => setSelectedRule({ ...selectedRule, nome: e.target.value })}
                  placeholder="Nome da regra"
                />
              </div>
              
              <div className="col-span-2">
                <Label>Descrição</Label>
                <Textarea
                  value={selectedRule.descricao || ''}
                  onChange={(e) => setSelectedRule({ ...selectedRule, descricao: e.target.value })}
                  placeholder="Descrição da regra"
                  rows={2}
                />
              </div>
              
              <div>
                <Label>Métrica</Label>
                <Select
                  value={selectedRule.metrica}
                  onValueChange={(value) => setSelectedRule({ ...selectedRule, metrica: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tarefas_vencidas_kam">Tarefas Vencidas KAM</SelectItem>
                    <SelectItem value="producao_b2c_percent_meta">Produção B2C % Meta</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Condição</Label>
                <Select
                  value={selectedRule.condicao}
                  onValueChange={(value) => setSelectedRule({ ...selectedRule, condicao: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value=">">Maior que (&gt;)</SelectItem>
                    <SelectItem value="<">Menor que (&lt;)</SelectItem>
                    <SelectItem value=">=">Maior ou igual (&gt;=)</SelectItem>
                    <SelectItem value="<=">Menor ou igual (&lt;=)</SelectItem>
                    <SelectItem value="=">Igual (=)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Valor</Label>
                <Input
                  type="number"
                  value={selectedRule.valor}
                  onChange={(e) => setSelectedRule({ ...selectedRule, valor: parseFloat(e.target.value) })}
                />
              </div>
              
              <div>
                <Label>Período</Label>
                <Input
                  value={selectedRule.periodo}
                  onChange={(e) => setSelectedRule({ ...selectedRule, periodo: e.target.value })}
                  placeholder="Ex: 7 days, 1 month"
                />
              </div>
              
              <div>
                <Label>Nível</Label>
                <Select
                  value={selectedRule.filtro_nivel}
                  onValueChange={(value) => setSelectedRule({ ...selectedRule, filtro_nivel: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="comercial">Comercial</SelectItem>
                    <SelectItem value="coordenacao">Coordenação</SelectItem>
                    <SelectItem value="direcao">Direção</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Público</Label>
                <Select
                  value={selectedRule.filtro_publico}
                  onValueChange={(value) => setSelectedRule({ ...selectedRule, filtro_publico: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="kam">KAM</SelectItem>
                    <SelectItem value="comercial">Comercial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Prioridade</Label>
                <Select
                  value={selectedRule.prioridade}
                  onValueChange={(value) => setSelectedRule({ ...selectedRule, prioridade: value as any })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="baixa">Baixa</SelectItem>
                    <SelectItem value="media">Média</SelectItem>
                    <SelectItem value="alta">Alta</SelectItem>
                    <SelectItem value="critica">Crítica</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="ativo"
                  checked={selectedRule.ativo}
                  onCheckedChange={(checked) => setSelectedRule({ ...selectedRule, ativo: checked })}
                />
                <Label htmlFor="ativo">Regra Ativa</Label>
              </div>
            </div>
          </div>
          
          <div className="flex gap-2 justify-end pt-4">
            <Button variant="outline" onClick={() => setRuleDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveRule} disabled={isSavingRule || !selectedRule.nome}>
              Guardar Regra
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Regra</AlertDialogTitle>
            <AlertDialogDescription>
              Tem a certeza que deseja eliminar esta regra? Esta ação não pode ser revertida.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={isDeletingRule}>
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
