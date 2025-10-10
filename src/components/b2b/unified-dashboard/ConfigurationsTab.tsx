import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAlertConfiguration } from "@/hooks/useAlertConfiguration";
import { useState } from "react";
import { Settings, Bell, MessageSquare, Loader2, Clock, Zap, FileText, Shield, Activity } from "lucide-react";

export function ConfigurationsTab() {
  const { rules, channels, calendar, templates, isLoading } = useAlertConfiguration();

  // Local state for configurations
  const [alertThreshold, setAlertThreshold] = useState<number>(1000);
  const [vencimentoHoras, setVencimentoHoras] = useState<number>(48);
  const [inactivityDays, setInactivityDays] = useState<number>(3);
  const [pipelineStalledDays, setPipelineStalledDays] = useState<number>(30);
  const [propostaDays, setPropostaDays] = useState<number>(7);
  const [posVendaDays, setPosVendaDays] = useState<number>(7);
  const [recuperacaoDays, setRecuperacaoDays] = useState<number>(30);
  
  const [enableVencimento, setEnableVencimento] = useState<boolean>(true);
  const [enableInactivity, setEnableInactivity] = useState<boolean>(true);
  const [enableAtrasoImediato, setEnableAtrasoImediato] = useState<boolean>(true);
  const [enablePipelineStalled, setEnablePipelineStalled] = useState<boolean>(true);
  const [enableProposta, setEnableProposta] = useState<boolean>(true);
  const [enablePosVenda, setEnablePosVenda] = useState<boolean>(true);
  const [enableRecuperacao, setEnableRecuperacao] = useState<boolean>(true);
  
  const [channelInApp, setChannelInApp] = useState<boolean>(true);
  const [channelTelegram, setChannelTelegram] = useState<boolean>(true);
  const [channelEmail, setChannelEmail] = useState<boolean>(false);
  const [channelSms, setChannelSms] = useState<boolean>(false);

  const [timezone, setTimezone] = useState<string>("Europe/Lisbon");
  const [dedupeWindow, setDedupeWindow] = useState<number>(60);
  const [kamLimit, setKamLimit] = useState<number>(10);

  const handleSave = async () => {
    // Implementation will save all configurations
    console.log("Saving configurations...");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Configurações de Alertas B2B</h2>
          <p className="text-muted-foreground">
            Gestão completa de alertas operacionais, canais e regras de disparo
          </p>
        </div>
      </div>

      <Tabs defaultValue="trigger-rules" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8">
          <TabsTrigger value="trigger-rules" className="gap-2">
            <Zap className="h-4 w-4" />
            <span className="hidden sm:inline">Regras</span>
          </TabsTrigger>
          <TabsTrigger value="service-windows" className="gap-2">
            <Clock className="h-4 w-4" />
            <span className="hidden sm:inline">Horários</span>
          </TabsTrigger>
          <TabsTrigger value="channels" className="gap-2">
            <MessageSquare className="h-4 w-4" />
            <span className="hidden sm:inline">Canais</span>
          </TabsTrigger>
          <TabsTrigger value="severity" className="gap-2">
            <Activity className="h-4 w-4" />
            <span className="hidden sm:inline">Severidade</span>
          </TabsTrigger>
          <TabsTrigger value="deduplication" className="gap-2">
            <Shield className="h-4 w-4" />
            <span className="hidden sm:inline">Dedup</span>
          </TabsTrigger>
          <TabsTrigger value="templates" className="gap-2">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Templates</span>
          </TabsTrigger>
          <TabsTrigger value="scope" className="gap-2">
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Âmbito</span>
          </TabsTrigger>
          <TabsTrigger value="actions" className="gap-2">
            <Bell className="h-4 w-4" />
            <span className="hidden sm:inline">Ações</span>
          </TabsTrigger>
        </TabsList>

        {/* 2.1 Regras de Disparo */}
        <TabsContent value="trigger-rules" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                Regras de Disparo Operacionais
              </CardTitle>
              <CardDescription>
                Configure os gatilhos que acionam alertas automáticos
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="alertThreshold">Limiar de Alerta de Consumo (kWh)</Label>
                <Input
                  id="alertThreshold"
                  type="number"
                  value={alertThreshold}
                  onChange={(e) => setAlertThreshold(parseInt(e.target.value))}
                  placeholder="1000"
                />
                <p className="text-xs text-muted-foreground">
                  Valor mínimo para disparar alertas de consumo
                </p>
              </div>

              <Separator />

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Vencimento em X horas</Label>
                      <p className="text-xs text-muted-foreground">
                        Alertar {vencimentoHoras}h antes do vencimento
                      </p>
                    </div>
                    <Switch checked={enableVencimento} onCheckedChange={setEnableVencimento} />
                  </div>
                  {enableVencimento && (
                    <Input
                      type="number"
                      value={vencimentoHoras}
                      onChange={(e) => setVencimentoHoras(parseInt(e.target.value))}
                      placeholder="48"
                    />
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Inatividade de Parceria</Label>
                      <p className="text-xs text-muted-foreground">
                        Sem movimento há {inactivityDays} dias
                      </p>
                    </div>
                    <Switch checked={enableInactivity} onCheckedChange={setEnableInactivity} />
                  </div>
                  {enableInactivity && (
                    <Input
                      type="number"
                      value={inactivityDays}
                      onChange={(e) => setInactivityDays(parseInt(e.target.value))}
                      placeholder="3"
                    />
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Atraso Imediato</Label>
                      <p className="text-xs text-muted-foreground">
                        Notificar no dia do vencimento
                      </p>
                    </div>
                    <Switch checked={enableAtrasoImediato} onCheckedChange={setEnableAtrasoImediato} />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Pipeline Parado</Label>
                      <p className="text-xs text-muted-foreground">
                        Sem mudança de fase há {pipelineStalledDays} dias
                      </p>
                    </div>
                    <Switch checked={enablePipelineStalled} onCheckedChange={setEnablePipelineStalled} />
                  </div>
                  {enablePipelineStalled && (
                    <Input
                      type="number"
                      value={pipelineStalledDays}
                      onChange={(e) => setPipelineStalledDays(parseInt(e.target.value))}
                      placeholder="30"
                    />
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Proposta sem Resposta</Label>
                      <p className="text-xs text-muted-foreground">
                        Sem resposta há {propostaDays} dias
                      </p>
                    </div>
                    <Switch checked={enableProposta} onCheckedChange={setEnableProposta} />
                  </div>
                  {enableProposta && (
                    <Input
                      type="number"
                      value={propostaDays}
                      onChange={(e) => setPropostaDays(parseInt(e.target.value))}
                      placeholder="7"
                    />
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Follow-up Pós-Venda</Label>
                      <p className="text-xs text-muted-foreground">
                        {posVendaDays} dias após "Ganho"
                      </p>
                    </div>
                    <Switch checked={enablePosVenda} onCheckedChange={setEnablePosVenda} />
                  </div>
                  {enablePosVenda && (
                    <Input
                      type="number"
                      value={posVendaDays}
                      onChange={(e) => setPosVendaDays(parseInt(e.target.value))}
                      placeholder="7"
                    />
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Recuperação de Perdidos</Label>
                      <p className="text-xs text-muted-foreground">
                        Reacender após {recuperacaoDays} dias
                      </p>
                    </div>
                    <Switch checked={enableRecuperacao} onCheckedChange={setEnableRecuperacao} />
                  </div>
                  {enableRecuperacao && (
                    <Input
                      type="number"
                      value={recuperacaoDays}
                      onChange={(e) => setRecuperacaoDays(parseInt(e.target.value))}
                      placeholder="30"
                    />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2.2 Janelas de Serviço */}
        <TabsContent value="service-windows" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Janelas de Serviço e Silêncio
              </CardTitle>
              <CardDescription>
                Configure horários de trabalho e períodos de silêncio
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="timezone">Fuso Horário</Label>
                <Input
                  id="timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  placeholder="Europe/Lisbon"
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>Horário Útil</Label>
                <p className="text-sm text-muted-foreground">
                  Configure intervalos de trabalho por dia da semana (Segunda a Sexta: 09:00-18:00)
                </p>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>Horas de Silêncio (Do Not Disturb)</Label>
                <p className="text-sm text-muted-foreground">
                  Não enviar notificações durante estas horas (ex: 22:00-08:00)
                </p>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>Feriados</Label>
                <p className="text-sm text-muted-foreground">
                  Lista de feriados em que os alertas não serão enviados
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2.3 Canais de Notificação */}
        <TabsContent value="channels" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                Canais de Notificação
              </CardTitle>
              <CardDescription>
                Configure onde as notificações serão enviadas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <Label className="text-base">In-App</Label>
                    <p className="text-sm text-muted-foreground">
                      Notificações dentro da plataforma
                    </p>
                  </div>
                  <Switch checked={channelInApp} onCheckedChange={setChannelInApp} />
                </div>

                <div className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <Label className="text-base">Telegram</Label>
                    <p className="text-sm text-text-secondary font-medium">
                      Alertas via Telegram
                    </p>
                  </div>
                  <Switch checked={channelTelegram} onCheckedChange={setChannelTelegram} />
                </div>

                <div className="flex items-center justify-between rounded-lg border p-4 bg-surface-2/50">
                  <div className="space-y-0.5">
                    <Label className="text-base">Email</Label>
                    <p className="text-sm text-text-secondary font-medium">
                      Resumo diário por email (em breve)
                    </p>
                  </div>
                  <Switch checked={channelEmail} onCheckedChange={setChannelEmail} disabled />
                </div>

                <div className="flex items-center justify-between rounded-lg border p-4 bg-surface-2/50">
                  <div className="space-y-0.5">
                    <Label className="text-base">SMS</Label>
                    <p className="text-sm text-text-secondary font-medium">
                      Alertas críticos via SMS (em breve)
                    </p>
                  </div>
                  <Switch checked={channelSms} onCheckedChange={setChannelSms} disabled />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2.4 Severidade e Escalonamento */}
        <TabsContent value="severity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Severidade e Escalonamento
              </CardTitle>
              <CardDescription>
                Defina a criticidade de alertas e regras de escalonamento
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Níveis de Severidade</Label>
                <div className="grid gap-2">
                  <div className="flex items-center gap-2 p-2 border rounded">
                    <div className="h-3 w-3 rounded-full bg-destructive" />
                    <span className="font-medium">Crítico</span>
                    <span className="text-sm text-muted-foreground ml-auto">
                      Requer ação imediata
                    </span>
                  </div>
                  <div className="flex items-center gap-2 p-2 border rounded">
                    <div className="h-3 w-3 rounded-full bg-yellow-500" />
                    <span className="font-medium">Aviso</span>
                    <span className="text-sm text-muted-foreground ml-auto">
                      Atenção necessária
                    </span>
                  </div>
                  <div className="flex items-center gap-2 p-2 border rounded">
                    <div className="h-3 w-3 rounded-full bg-blue-500" />
                    <span className="font-medium">Informativo</span>
                    <span className="text-sm text-muted-foreground ml-auto">
                      Apenas informação
                    </span>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>Escalonamento Automático</Label>
                <p className="text-sm text-muted-foreground">
                  Escalonar para Coordenação/Direção se não resolvido em X horas
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2.5 Deduplicação e Throttling */}
        <TabsContent value="deduplication" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Deduplicação e Throttling
              </CardTitle>
              <CardDescription>
                Evite alertas duplicados e sobrecarga de notificações
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="dedupeWindow">Janela de Deduplicação (minutos)</Label>
                <Input
                  id="dedupeWindow"
                  type="number"
                  value={dedupeWindow}
                  onChange={(e) => setDedupeWindow(parseInt(e.target.value))}
                  placeholder="60"
                />
                <p className="text-xs text-muted-foreground">
                  Não repetir o mesmo alerta para a mesma entidade dentro deste período
                </p>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="kamLimit">Limite por KAM (alertas/hora)</Label>
                <Input
                  id="kamLimit"
                  type="number"
                  value={kamLimit}
                  onChange={(e) => setKamLimit(parseInt(e.target.value))}
                  placeholder="10"
                />
                <p className="text-xs text-muted-foreground">
                  Máximo de alertas que um KAM pode receber por hora
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2.6 Templates */}
        <TabsContent value="templates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Modelos de Mensagens (Templates)
              </CardTitle>
              <CardDescription>
                Personalize mensagens de alerta por regra e canal
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Variáveis disponíveis: {'{'}kam_nome{'}'}, {'{'}parceiro_nome{'}'}, {'{'}negocio_nome{'}'}, 
                {'{'}consumo_kwh{'}'}, {'{'}prazo{'}'}, {'{'}link_detalhe{'}'}, {'{'}loja_nome{'}'}
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2.7 Âmbito e Permissões */}
        <TabsContent value="scope" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-primary" />
                Âmbito e Permissões
              </CardTitle>
              <CardDescription>
                Defina o alcance das regras e permissões de override
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Escopo das Regras</Label>
                <p className="text-sm text-muted-foreground">
                  Aplicar configurações globalmente ou por loja selecionada
                </p>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>Permitir Overrides por KAM?</Label>
                <p className="text-sm text-muted-foreground">
                  KAMs podem ajustar preferências pessoais (canais, DND, snooze)
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2.8 Ações */}
        <TabsContent value="actions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-primary" />
                Guardar e Testar
              </CardTitle>
              <CardDescription>
                Salve configurações, restaure padrões ou execute teste
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Button onClick={handleSave} size="lg">
                  <Settings className="mr-2 h-4 w-4" />
                  Guardar Configurações
                </Button>
                <Button variant="outline" size="lg">
                  Publicar
                </Button>
                <Button variant="outline" size="lg">
                  Restaurar Padrões
                </Button>
                <Button variant="secondary" size="lg">
                  <Bell className="mr-2 h-4 w-4" />
                  Executar Teste
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
