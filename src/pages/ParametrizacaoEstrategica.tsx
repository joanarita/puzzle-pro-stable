import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Settings, Target, Trophy, Percent, Plus, Edit, Trash2, BarChart as BarChartIcon } from "lucide-react";
import { useStrategicMissions } from "@/hooks/useStrategicMissions";
import { useStrategicCampaigns } from "@/hooks/useStrategicCampaigns";
import { useStrategicStats } from "@/hooks/useStrategicStats";
import { useShareModel } from "@/hooks/useShareModel";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function ParametrizacaoEstrategica() {
  const [activeTab, setActiveTab] = useState("missoes");
  const { missions, createMission, updateMission, deleteMission, isCreating } = useStrategicMissions();
  const { campaigns, createCampaign, updateCampaign, deleteCampaign } = useStrategicCampaigns();
  const { stats, profileStats, storeStats, isLoading: loadingStats } = useStrategicStats();

  // Mission form state
  const [missionForm, setMissionForm] = useState({
    titulo: "",
    descricao: "",
    tipo: "diaria" as "diaria" | "semanal" | "mensal" | "pontual",
    publico_alvo: "todos",
    loja_id: null as string | null,
    metrica: "contratos",
    meta_valor: 0,
    meta_tipo: "contratos" as "contratos" | "b2b" | "mgm" | "outro",
    recompensa_tipo: "puzzle",
    recompensa_valor: 0,
    data_inicio: "",
    data_fim: "",
    ativa: true,
  });

  // Campaign form state
  const [campaignForm, setCampaignForm] = useState({
    titulo: "",
    descricao: "",
    data_inicio: "",
    data_fim: "",
    publico_alvo: "todos",
    loja_id: null as string | null,
    metrica: "contratos",
    meta_valor: 0,
    criterio_vitoria: "",
    recompensa_tipo: "puzzle",
    recompensa_valor: 0,
    puzzle_pieces_reward: 0,
    tipo: "competitiva" as "competitiva" | "colaborativa",
    ativo: true,
  });

  // Fetch available stores
  const { data: stores = [] } = useQuery({
    queryKey: ['lojas'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lojas')
        .select('id, nome')
        .order('nome');
      
      if (error) throw error;
      return data as { id: string; nome: string }[];
    },
  });

  const handleCreateMission = () => {
    // Convert empty strings to null for optional dates
    const payload = {
      ...missionForm,
      data_inicio: missionForm.data_inicio.trim() === "" ? null : missionForm.data_inicio,
      data_fim: missionForm.data_fim.trim() === "" ? null : missionForm.data_fim,
    };
    
    createMission(payload);
    setMissionForm({
      titulo: "",
      descricao: "",
      tipo: "diaria",
      publico_alvo: "todos",
      loja_id: null,
      metrica: "contratos",
      meta_valor: 0,
      meta_tipo: "contratos",
      recompensa_tipo: "puzzle",
      recompensa_valor: 0,
      data_inicio: "",
      data_fim: "",
      ativa: true,
    });
  };

  const handleCreateCampaign = () => {
    // Convert empty strings to null for optional dates and loja_id
    const payload = {
      ...campaignForm,
      data_inicio: campaignForm.data_inicio.trim() === "" ? null : campaignForm.data_inicio,
      data_fim: campaignForm.data_fim.trim() === "" ? null : campaignForm.data_fim,
      loja_id: campaignForm.loja_id || null,
    };
    
    createCampaign(payload);
    setCampaignForm({
      titulo: "",
      descricao: "",
      data_inicio: "",
      data_fim: "",
      publico_alvo: "todos",
      loja_id: null,
      metrica: "contratos",
      meta_valor: 0,
      criterio_vitoria: "",
      recompensa_tipo: "puzzle",
      recompensa_valor: 0,
      puzzle_pieces_reward: 0,
      tipo: "competitiva",
      ativo: true,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <Settings className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Parametrização Estratégica</h1>
            <p className="text-muted-foreground">Configuração de Missões, Campanhas e Modelo de Partilha</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="missoes">
              <Target className="w-4 h-4 mr-2" />
              Missões
            </TabsTrigger>
            <TabsTrigger value="campanhas">
              <Trophy className="w-4 h-4 mr-2" />
              Campanhas
            </TabsTrigger>
            <TabsTrigger value="acompanhamento">
              <Settings className="w-4 h-4 mr-2" />
              Acompanhamento
            </TabsTrigger>
          </TabsList>

          {/* MISSÕES TAB */}
          <TabsContent value="missoes" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Criar Nova Missão</CardTitle>
                <CardDescription>Defina metas e recompensas para os utilizadores</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Título</Label>
                    <Input
                      value={missionForm.titulo}
                      onChange={(e) => setMissionForm({ ...missionForm, titulo: e.target.value })}
                      placeholder="Ex: Fechar 5 contratos"
                    />
                  </div>
                  <div>
                    <Label>Tipo</Label>
                    <Select
                      value={missionForm.tipo}
                      onValueChange={(value: any) => setMissionForm({ ...missionForm, tipo: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="diaria">Diária</SelectItem>
                        <SelectItem value="semanal">Semanal</SelectItem>
                        <SelectItem value="mensal">Mensal</SelectItem>
                        <SelectItem value="pontual">Pontual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Descrição</Label>
                  <Textarea
                    value={missionForm.descricao}
                    onChange={(e) => setMissionForm({ ...missionForm, descricao: e.target.value })}
                    placeholder="Descrição detalhada da missão"
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Meta (Valor)</Label>
                    <Input
                      type="number"
                      value={missionForm.meta_valor}
                      onChange={(e) => setMissionForm({ ...missionForm, meta_valor: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <Label>Métrica</Label>
                    <Select
                      value={missionForm.metrica}
                      onValueChange={(value) => setMissionForm({ ...missionForm, metrica: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="contratos">Contratos</SelectItem>
                        <SelectItem value="followups">Follow-ups</SelectItem>
                        <SelectItem value="reunioes">Reuniões</SelectItem>
                        <SelectItem value="mgm_contactos">Contactos MGM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Tipo de Meta</Label>
                    <Select
                      value={missionForm.meta_tipo}
                      onValueChange={(value: any) => setMissionForm({ ...missionForm, meta_tipo: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="contratos">Contratos</SelectItem>
                        <SelectItem value="b2b">B2B</SelectItem>
                        <SelectItem value="mgm">MGM</SelectItem>
                        <SelectItem value="outro">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Tipo de Recompensa</Label>
                    <Select
                      value={missionForm.recompensa_tipo}
                      onValueChange={(value) => setMissionForm({ ...missionForm, recompensa_tipo: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="puzzle">Peças Puzzle</SelectItem>
                        <SelectItem value="dinheiro">Dinheiro (€)</SelectItem>
                        <SelectItem value="premio">Prémio</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Valor da Recompensa</Label>
                    <Input
                      type="number"
                      value={missionForm.recompensa_valor}
                      onChange={(e) => setMissionForm({ ...missionForm, recompensa_valor: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Público-Alvo</Label>
                    <Select
                      value={missionForm.publico_alvo}
                      onValueChange={(value) => setMissionForm({ ...missionForm, publico_alvo: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todos">Todos</SelectItem>
                        <SelectItem value="comercial">Comerciais</SelectItem>
                        <SelectItem value="kam">KAMs</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Loja/Equipa (opcional)</Label>
                    <Select
                      value={missionForm.loja_id || "todas"}
                      onValueChange={(value) => setMissionForm({ ...missionForm, loja_id: value === "todas" ? null : value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas as Lojas</SelectItem>
                        {stores?.map((store) => (
                          <SelectItem key={store.id} value={store.id}>
                            {store.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Data Início (opcional)</Label>
                    <Input
                      type="date"
                      value={missionForm.data_inicio}
                      onChange={(e) => setMissionForm({ ...missionForm, data_inicio: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Data Fim (opcional)</Label>
                    <Input
                      type="date"
                      value={missionForm.data_fim}
                      onChange={(e) => setMissionForm({ ...missionForm, data_fim: e.target.value })}
                    />
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  💡 Se não definir datas, a missão ficará ativa até ser manualmente encerrada.
                </p>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={missionForm.ativa}
                    onCheckedChange={(checked) => setMissionForm({ ...missionForm, ativa: checked })}
                  />
                  <Label>Missão Ativa</Label>
                </div>

                <Button onClick={handleCreateMission} disabled={isCreating} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Missão
                </Button>
              </CardContent>
            </Card>

            {/* Lista de Missões */}
            <Card>
              <CardHeader>
                <CardTitle>Missões Existentes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {missions?.map((mission) => (
                    <div key={mission.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold">{mission.titulo}</h4>
                          <p className="text-sm text-muted-foreground">{mission.descricao}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateMission({ id: mission.id, ativa: !mission.ativa })}
                          >
                            {mission.ativa ? 'Desativar' : 'Ativar'}
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deleteMission(mission.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-sm">
                        <div>
                          <span className="text-muted-foreground">Tipo:</span> {mission.tipo}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Meta:</span> {mission.meta_valor} {mission.metrica}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Recompensa:</span> {mission.recompensa_valor} ({mission.recompensa_tipo})
                        </div>
                        <div>
                          <span className="text-muted-foreground">Status:</span> {mission.ativa ? '✅ Ativa' : '❌ Inativa'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* CAMPANHAS TAB */}
          <TabsContent value="campanhas" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Criar Nova Campanha</CardTitle>
                <CardDescription>Defina campanhas com recompensas e desbloqueios de peças do puzzle</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Título da Campanha</Label>
                  <Input
                    value={campaignForm.titulo}
                    onChange={(e) => setCampaignForm({ ...campaignForm, titulo: e.target.value })}
                    placeholder="Ex: Campanha de Verão 2024"
                  />
                </div>

                <div>
                  <Label>Descrição</Label>
                  <Textarea
                    value={campaignForm.descricao}
                    onChange={(e) => setCampaignForm({ ...campaignForm, descricao: e.target.value })}
                    placeholder="Descrição da campanha"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Tipo de Campanha</Label>
                    <Select
                      value={campaignForm.tipo}
                      onValueChange={(value: any) => setCampaignForm({ ...campaignForm, tipo: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="competitiva">Competitiva</SelectItem>
                        <SelectItem value="colaborativa">Colaborativa</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Público-Alvo</Label>
                    <Select
                      value={campaignForm.publico_alvo}
                      onValueChange={(value) => setCampaignForm({ ...campaignForm, publico_alvo: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todos">Todos</SelectItem>
                        <SelectItem value="comercial">Comerciais</SelectItem>
                        <SelectItem value="kam">KAMs</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Critério de Vitória</Label>
                  <Input
                    value={campaignForm.criterio_vitoria}
                    onChange={(e) => setCampaignForm({ ...campaignForm, criterio_vitoria: e.target.value })}
                    placeholder="Ex: Maior número de contratos fechados"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Data Início (opcional)</Label>
                    <Input
                      type="date"
                      value={campaignForm.data_inicio}
                      onChange={(e) => setCampaignForm({ ...campaignForm, data_inicio: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Data Fim (opcional)</Label>
                    <Input
                      type="date"
                      value={campaignForm.data_fim}
                      onChange={(e) => setCampaignForm({ ...campaignForm, data_fim: e.target.value })}
                    />
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  💡 Se não definir datas, a campanha ficará ativa até ser manualmente encerrada.
                </p>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Meta (Valor)</Label>
                    <Input
                      type="number"
                      value={campaignForm.meta_valor}
                      onChange={(e) => setCampaignForm({ ...campaignForm, meta_valor: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <Label>Métrica</Label>
                    <Select
                      value={campaignForm.metrica}
                      onValueChange={(value) => setCampaignForm({ ...campaignForm, metrica: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="contratos">Contratos</SelectItem>
                        <SelectItem value="followups">Follow-ups</SelectItem>
                        <SelectItem value="reunioes">Reuniões</SelectItem>
                        <SelectItem value="mgm_contactos">Contactos MGM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Tipo de Recompensa</Label>
                    <Select
                      value={campaignForm.recompensa_tipo}
                      onValueChange={(value) => setCampaignForm({ ...campaignForm, recompensa_tipo: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="puzzle">Peças Puzzle</SelectItem>
                        <SelectItem value="dinheiro">Dinheiro (€)</SelectItem>
                        <SelectItem value="premio">Prémio</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Valor da Recompensa</Label>
                    <Input
                      type="number"
                      value={campaignForm.recompensa_valor}
                      onChange={(e) => setCampaignForm({ ...campaignForm, recompensa_valor: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <Label>Loja/Equipa (opcional)</Label>
                    <Select
                      value={campaignForm.loja_id || "todas"}
                      onValueChange={(value) => setCampaignForm({ ...campaignForm, loja_id: value === "todas" ? null : value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas as Lojas</SelectItem>
                        {stores?.map((store) => (
                          <SelectItem key={store.id} value={store.id}>
                            {store.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={campaignForm.ativo}
                    onCheckedChange={(checked) => setCampaignForm({ ...campaignForm, ativo: checked })}
                  />
                  <Label>Campanha Ativa</Label>
                </div>

                <Button onClick={handleCreateCampaign} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Campanha
                </Button>
              </CardContent>
            </Card>

            {/* Lista de Campanhas */}
            <Card>
              <CardHeader>
                <CardTitle>Campanhas Existentes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {campaigns?.map((campaign) => (
                    <div key={campaign.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold">{campaign.titulo}</h4>
                          <p className="text-sm text-muted-foreground">{campaign.descricao}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateCampaign({ id: campaign.id, ativo: !campaign.ativo })}
                          >
                            {campaign.ativo ? 'Desativar' : 'Ativar'}
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deleteCampaign(campaign.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-sm">
                        <div>
                          <span className="text-muted-foreground">Período:</span> {new Date(campaign.data_inicio).toLocaleDateString()} - {new Date(campaign.data_fim).toLocaleDateString()}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Peças Puzzle:</span> {campaign.puzzle_pieces_reward}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Status:</span> {campaign.ativo ? '✅ Ativa' : '❌ Inativa'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ACOMPANHAMENTO TAB */}
          <TabsContent value="acompanhamento" className="space-y-6">
            {/* Estatísticas Globais */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Missões Criadas</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats?.missions.total || 0}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats?.missions.active || 0} ativas / {stats?.missions.completed || 0} concluídas
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Campanhas Criadas</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats?.campaigns.total || 0}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats?.campaigns.active || 0} ativas / {stats?.campaigns.completed || 0} concluídas
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Taxa de Conclusão</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats?.missions.completion_rate || 0}%</div>
                  <p className="text-xs text-muted-foreground mt-1">Missões concluídas</p>
                  <div className="mt-2">
                    <div className="text-2xl font-semibold">{stats?.campaigns.completion_rate || 0}%</div>
                    <p className="text-xs text-muted-foreground">Campanhas concluídas</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Top Participante</CardTitle>
                </CardHeader>
                <CardContent>
                  {stats?.participation && stats.participation.length > 0 ? (
                    <>
                      <div className="text-2xl font-bold">{stats.participation[0].nome}</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {stats.participation[0].total_participations} participações
                      </p>
                      <div className="flex items-center gap-1 mt-2">
                        <Trophy className="w-4 h-4 text-yellow-500" />
                        <span className="text-xs font-medium">{stats.participation[0].role === 'kam' ? 'KAM' : 'Comercial'}</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-sm text-muted-foreground">Sem dados</div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Gráficos */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Taxa de Adesão por Perfil</CardTitle>
                  <CardDescription>Distribuição de participações entre Comerciais e KAMs</CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingStats ? (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">A carregar...</div>
                  ) : profileStats && profileStats.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={profileStats}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="hsl(var(--primary))"
                          dataKey="value"
                        >
                          {profileStats.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? "hsl(var(--primary))" : "hsl(var(--secondary))"} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">Sem dados disponíveis</div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Distribuição por Loja</CardTitle>
                  <CardDescription>Número de missões e campanhas por loja</CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingStats ? (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">A carregar...</div>
                  ) : storeStats && storeStats.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={storeStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="missoes" fill="hsl(var(--primary))" name="Missões" />
                        <Bar dataKey="campanhas" fill="hsl(var(--secondary))" name="Campanhas" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">Sem dados disponíveis</div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Ranking de Adesão */}
            <Card>
              <CardHeader>
                <CardTitle>Ranking de Adesão</CardTitle>
                <CardDescription>Top colaboradores com mais participações</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingStats ? (
                  <div className="py-8 text-center text-muted-foreground">A carregar...</div>
                ) : stats?.participation && stats.participation.length > 0 ? (
                  <div className="space-y-3">
                    {stats.participation.map((participant: any, index: number) => (
                      <div key={participant.user_id} className="flex items-center gap-4 p-3 rounded-lg border">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 font-bold">
                          {index + 1}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">{participant.nome}</span>
                            <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
                              {participant.role === 'kam' ? 'KAM' : 'Comercial'}
                            </span>
                          </div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {participant.missions_completed} missões • {participant.campaigns_completed} campanhas
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold">{participant.total_participations}</div>
                          <div className="text-xs text-muted-foreground">participações</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-muted-foreground">Sem dados de participação</div>
                )}
              </CardContent>
            </Card>

            {/* Lista de Missões e Campanhas */}
            <Card>
              <CardHeader>
                <CardTitle>Gestão de Missões e Campanhas</CardTitle>
                <CardDescription>Visualize e gira todas as missões e campanhas criadas</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Missões Section */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Missões Criadas</h3>
                  <div className="space-y-3">
                    {missions?.map((mission) => (
                      <div key={mission.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-semibold">{mission.titulo}</h4>
                              <span className={`text-xs px-2 py-1 rounded-full ${mission.ativa ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                {mission.ativa ? 'Ativa' : 'Inativa'}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">{mission.descricao}</p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                              <div>
                                <span className="font-medium">Tipo:</span> {mission.tipo}
                              </div>
                              <div>
                                <span className="font-medium">Meta:</span> {mission.meta_valor} {mission.metrica}
                              </div>
                              <div>
                                <span className="font-medium">Recompensa:</span> {mission.recompensa_valor} ({mission.recompensa_tipo})
                              </div>
                              <div>
                                <span className="font-medium">Público:</span> {mission.publico_alvo}
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateMission({ id: mission.id, ativa: !mission.ativa })}
                            >
                              {mission.ativa ? 'Desativar' : 'Ativar'}
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => deleteMission(mission.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                    {!missions || missions.length === 0 && (
                      <p className="text-center text-muted-foreground py-8">Nenhuma missão criada ainda</p>
                    )}
                  </div>
                </div>

                {/* Campanhas Section */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Campanhas Criadas</h3>
                  <div className="space-y-3">
                    {campaigns?.map((campaign) => (
                      <div key={campaign.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-semibold">{campaign.titulo}</h4>
                              <span className={`text-xs px-2 py-1 rounded-full ${campaign.ativo ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                {campaign.ativo ? 'Ativa' : 'Inativa'}
                              </span>
                              <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800">
                                {campaign.tipo}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">{campaign.descricao}</p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                              <div>
                                <span className="font-medium">Período:</span> {new Date(campaign.data_inicio).toLocaleDateString()} - {new Date(campaign.data_fim).toLocaleDateString()}
                              </div>
                              <div>
                                <span className="font-medium">Peças Puzzle:</span> {campaign.puzzle_pieces_reward}
                              </div>
                              <div>
                                <span className="font-medium">Critério:</span> {campaign.criterio_vitoria || "N/A"}
                              </div>
                              <div>
                                <span className="font-medium">Público:</span> {campaign.target_roles.join(", ")}
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateCampaign({ id: campaign.id, ativo: !campaign.ativo })}
                            >
                              {campaign.ativo ? 'Desativar' : 'Ativar'}
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => deleteCampaign(campaign.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                    {!campaigns || campaigns.length === 0 && (
                      <p className="text-center text-muted-foreground py-8">Nenhuma campanha criada ainda</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
