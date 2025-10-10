import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCoordinationPuzzle } from "@/hooks/useCoordinationPuzzle";
import { Puzzle, Users, TrendingUp, Award, AlertTriangle, Sparkles, Clock, Filter, Target } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function CoordinationPuzzleManagement() {
  const [selectedRole, setSelectedRole] = useState<string>("all");

  const {
    puzzleGlobal,
    teamMembers,
    missionStats,
    campaignStats,
    teamHistory,
    activeMissions,
    activeCampaigns,
    alerts,
    loadingGlobal,
    loadingTeam,
    loadingMissions,
    loadingCampaigns,
    loadingHistory,
    loadingActiveMissions,
    loadingActiveCampaigns,
    createReinforcementMission,
  } = useCoordinationPuzzle(selectedRole);

  const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(var(--accent))", "hsl(var(--muted))"];

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Puzzle className="h-8 w-8 text-primary" />
            Gestão Puzzle Mágico - Coordenação
          </h1>
          <p className="text-muted-foreground">Dashboard de gestão e acompanhamento da gamificação</p>
        </div>
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Puzzle Global</CardTitle>
            <Puzzle className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{puzzleGlobal?.media_pecas || 0}/20</div>
            <Progress value={puzzleGlobal?.progresso_pct || 0} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">
              Média de {puzzleGlobal?.progresso_pct || 0}% da equipa ({puzzleGlobal?.total_comerciais || 0} membros)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Adesão</CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{missionStats?.taxa_adesao || 0}%</div>
            <p className="text-xs text-muted-foreground mt-2">
              {missionStats?.missoes_ativas || 0} missões ativas
            </p>
            <p className="text-xs text-muted-foreground">
              {missionStats?.missoes_concluidas || 0} concluídas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Campanhas</CardTitle>
            <Award className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{campaignStats?.taxa_sucesso || 0}%</div>
            <p className="text-xs text-muted-foreground mt-2">
              Taxa de sucesso
            </p>
            <p className="text-xs text-muted-foreground">
              {campaignStats?.campanhas_ativas || 0} ativas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Top Performers</CardTitle>
            <Sparkles className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {teamMembers.filter((m) => m.is_top_performer).length}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Com 15+ peças desbloqueadas
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="team" className="space-y-4">
        <TabsList>
          <TabsTrigger value="team">Visão Equipa</TabsTrigger>
          <TabsTrigger value="active">Missões e Campanhas Ativas</TabsTrigger>
          <TabsTrigger value="graphs">Gráficos</TabsTrigger>
          <TabsTrigger value="automation">Automação</TabsTrigger>
          <TabsTrigger value="history">Histórico</TabsTrigger>
        </TabsList>

        {/* Team Vision Tab */}
        <TabsContent value="team" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Equipa Comercial e KAMs</CardTitle>
              <CardDescription>
                Progresso individual do puzzle mágico
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {teamMembers.map((member) => (
                  <div
                    key={member.user_id}
                    className={`flex items-center justify-between p-4 rounded-lg border ${
                      member.is_top_performer
                        ? "bg-gradient-to-r from-yellow-500/10 to-yellow-600/10 border-yellow-500/50"
                        : member.alerta_atraso
                        ? "border-destructive/50 bg-destructive/5"
                        : "border-border"
                    }`}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{member.nome}</p>
                          <Badge variant="outline" className="text-xs">
                            {member.role === "kam" ? "KAM" : "Comercial"}
                          </Badge>
                          {member.is_top_performer && (
                            <Badge className="bg-yellow-500 text-yellow-950">
                              <Sparkles className="h-3 w-3 mr-1" />
                              Top
                            </Badge>
                          )}
                          {member.alerta_atraso && (
                            <Badge variant="destructive">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Atraso
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-2">
                          <div className="flex-1">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-muted-foreground">
                                {member.pecas_desbloqueadas}/{member.total_pecas} peças
                              </span>
                              <span className="font-medium">{member.progresso_pct}%</span>
                            </div>
                            <Progress value={member.progresso_pct} />
                          </div>
                        </div>
                      </div>
                      {member.alerta_atraso && (
                        <Button
                          size="sm"
                          onClick={() => createReinforcementMission.mutate(member.user_id)}
                          disabled={createReinforcementMission.isPending}
                        >
                          Criar Missão Reforço
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Active Missions and Campaigns Tab */}
        <TabsContent value="active" className="space-y-4">
          {/* Alerts */}
          {alerts && alerts.length > 0 && (
            <Card className="border-primary/50 bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Alertas Automáticos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {alerts.map((alert: any, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3 rounded-lg border bg-background"
                    >
                      <span className="text-lg">{alert.type === "campaign_progress" ? "⚡" : "🎯"}</span>
                      <p className="flex-1 font-medium">{alert.message}</p>
                      <Badge variant={alert.severity === "success" ? "default" : "secondary"}>
                        {alert.severity === "success" ? "Concluída" : "Em Progresso"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Active Missions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Missões Ativas
              </CardTitle>
              <CardDescription>
                Acompanhamento de progresso por colaborador
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingActiveMissions ? (
                <div className="text-center py-8 text-text-secondary">A carregar...</div>
              ) : activeMissions.length === 0 ? (
                <div className="text-center py-8 text-text-secondary">
                  <Target className="h-12 w-12 mx-auto mb-4 text-text-tertiary" />
                  <p>Sem missões ativas no momento</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {activeMissions.map((missao: any) => (
                    <div key={missao.id} className="border rounded-lg p-4 space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{missao.titulo}</h3>
                          <p className="text-sm text-muted-foreground">{missao.descricao}</p>
                          <div className="flex items-center gap-4 mt-2">
                            <Badge variant="outline">
                              {missao.target_roles?.join(", ") || "Todos"}
                            </Badge>
                            {missao.loja_nome && (
                              <Badge variant="secondary">{missao.loja_nome}</Badge>
                            )}
                            <span className="text-sm text-muted-foreground">
                              Meta: {missao.meta_valor}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold">
                            {Math.round((missao.progresso_global / missao.meta_valor) * 100)}%
                          </div>
                          <p className="text-xs text-muted-foreground">Progresso Global</p>
                        </div>
                      </div>

                      {/* Collaborators Progress Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="border-b">
                            <tr className="text-sm text-muted-foreground">
                              <th className="text-left py-2 px-4">Colaborador</th>
                              <th className="text-left py-2 px-4">Perfil</th>
                              <th className="text-right py-2 px-4">Progresso</th>
                              <th className="text-right py-2 px-4">Estado</th>
                            </tr>
                          </thead>
                          <tbody>
                            {missao.collaborators?.map((collab: any) => (
                              <tr key={collab.user_id} className="border-b last:border-0">
                                <td className="py-2 px-4 font-medium">{collab.nome}</td>
                                <td className="py-2 px-4">
                                  <Badge variant="outline" className="text-xs">
                                    {collab.role === "kam" ? "KAM" : "Comercial"}
                                  </Badge>
                                </td>
                                <td className="py-2 px-4 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <span className="text-sm">{collab.progresso}/{missao.meta_valor}</span>
                                    <Progress
                                      value={(collab.progresso / missao.meta_valor) * 100}
                                      className="w-20 h-2"
                                    />
                                  </div>
                                </td>
                                <td className="py-2 px-4 text-right">
                                  {collab.concluida ? (
                                    <Badge className="bg-green-500">Concluída</Badge>
                                  ) : (
                                    <Badge variant="secondary">A decorrer</Badge>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Active Campaigns */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Campanhas Ativas
              </CardTitle>
              <CardDescription>
                Acompanhamento de progresso coletivo e individual
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingActiveCampaigns ? (
                <div className="text-center py-8 text-text-secondary">A carregar...</div>
              ) : activeCampaigns.length === 0 ? (
                <div className="text-center py-8 text-text-secondary">
                  <Award className="h-12 w-12 mx-auto mb-4 text-text-tertiary" />
                  <p>Sem campanhas ativas no momento</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {activeCampaigns.map((campanha: any) => (
                    <div key={campanha.id} className="border rounded-lg p-4 space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{campanha.titulo}</h3>
                          <p className="text-sm text-muted-foreground">{campanha.descricao}</p>
                          <div className="flex items-center gap-4 mt-2">
                            <Badge variant="outline">
                              {campanha.tipo === "colaborativa" ? "Colaborativa" : "Competitiva"}
                            </Badge>
                            <Badge variant="outline">
                              {campanha.target_roles?.join(", ") || "Todos"}
                            </Badge>
                            {campanha.loja_nome && (
                              <Badge variant="secondary">{campanha.loja_nome}</Badge>
                            )}
                            <span className="text-sm text-muted-foreground">
                              Meta: {campanha.meta_valor}
                            </span>
                          </div>
                          {campanha.criterio_vitoria && (
                            <p className="text-sm text-muted-foreground mt-1">
                              Critério: {campanha.criterio_vitoria}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold">
                            {Math.round((campanha.progresso_global / campanha.meta_valor) * 100)}%
                          </div>
                          <p className="text-xs text-muted-foreground">Progresso Médio</p>
                          {campanha.tipo === "colaborativa" && campanha.progresso_coletivo !== null && (
                            <div className="mt-2">
                              <div className="text-xl font-bold text-primary">
                                {campanha.progresso_coletivo}
                              </div>
                              <p className="text-xs text-muted-foreground">Progresso Coletivo</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Collaborators Progress Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="border-b">
                            <tr className="text-sm text-muted-foreground">
                              <th className="text-left py-2 px-4">Colaborador</th>
                              <th className="text-left py-2 px-4">Perfil</th>
                              <th className="text-right py-2 px-4">Progresso</th>
                              <th className="text-right py-2 px-4">Estado</th>
                            </tr>
                          </thead>
                          <tbody>
                            {campanha.collaborators?.map((collab: any) => (
                              <tr key={collab.user_id} className="border-b last:border-0">
                                <td className="py-2 px-4 font-medium">{collab.nome}</td>
                                <td className="py-2 px-4">
                                  <Badge variant="outline" className="text-xs">
                                    {collab.role === "kam" ? "KAM" : "Comercial"}
                                  </Badge>
                                </td>
                                <td className="py-2 px-4 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <span className="text-sm">{collab.progresso}/{campanha.meta_valor}</span>
                                    <Progress
                                      value={(collab.progresso / campanha.meta_valor) * 100}
                                      className="w-20 h-2"
                                    />
                                  </div>
                                </td>
                                <td className="py-2 px-4 text-right">
                                  {collab.concluida ? (
                                    <Badge className="bg-green-500">Concluída</Badge>
                                  ) : (
                                    <Badge variant="secondary">A decorrer</Badge>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Graphs Tab */}
        <TabsContent value="graphs" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filtros
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <label className="text-sm font-medium">Perfil</label>
                <Select value={selectedRole} onValueChange={setSelectedRole}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos os perfis" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os perfis</SelectItem>
                    <SelectItem value="comercial">Comercial</SelectItem>
                    <SelectItem value="kam">KAM</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Distribuição de Progresso</CardTitle>
                <CardDescription>Peças desbloqueadas por membro</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={teamMembers.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="nome" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="pecas_desbloqueadas" fill="hsl(var(--primary))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Status da Equipa</CardTitle>
                <CardDescription>Distribuição por progresso</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={[
                        {
                          name: "Top Performers (15+)",
                          value: teamMembers.filter((m) => m.pecas_desbloqueadas >= 15).length,
                        },
                        {
                          name: "Bom Progresso (10-14)",
                          value: teamMembers.filter((m) => m.pecas_desbloqueadas >= 10 && m.pecas_desbloqueadas < 15).length,
                        },
                        {
                          name: "Progresso Médio (5-9)",
                          value: teamMembers.filter((m) => m.pecas_desbloqueadas >= 5 && m.pecas_desbloqueadas < 10).length,
                        },
                        {
                          name: "Atenção (<5)",
                          value: teamMembers.filter((m) => m.pecas_desbloqueadas < 5).length,
                        },
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="hsl(var(--primary))"
                      dataKey="value"
                    >
                      {[0, 1, 2, 3].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Automation Tab */}
        <TabsContent value="automation" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Alertas e Ações Automáticas</CardTitle>
              <CardDescription>
                Membros que necessitam de atenção especial
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {teamMembers
                  .filter((m) => m.alerta_atraso)
                  .map((member) => (
                    <div
                      key={member.user_id}
                      className="flex items-center justify-between p-4 rounded-lg border border-destructive/50 bg-destructive/5"
                    >
                      <div className="flex items-center gap-4">
                        <AlertTriangle className="h-5 w-5 text-destructive" />
                        <div>
                          <p className="font-medium">{member.nome}</p>
                          <p className="text-sm text-muted-foreground">
                            {member.progresso_pct}% de progresso - Abaixo do objetivo a meio do período
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={() => createReinforcementMission.mutate(member.user_id)}
                        disabled={createReinforcementMission.isPending}
                      >
                        <Sparkles className="h-4 w-4 mr-2" />
                        Ativar Missão Reforço
                      </Button>
                    </div>
                  ))}
                {teamMembers.filter((m) => m.alerta_atraso).length === 0 && (
                  <div className="text-center py-8 text-text-secondary">
                    <Award className="h-12 w-12 mx-auto mb-4 text-text-tertiary" />
                    <p>Sem alertas no momento. Toda a equipa está a ter bom desempenho!</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Histórico da Equipa</CardTitle>
              <CardDescription>
                Feed coletivo de conquistas recentes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {teamHistory.map((item: any) => (
                  <div key={item.id} className="flex items-start gap-4 p-3 rounded-lg border">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
                      {item.tipo === "missao_concluida" && "🎯"}
                      {item.tipo === "campanha_completa" && "🏆"}
                      {item.tipo === "peca_desbloqueada" && "🧩"}
                      {!["missao_concluida", "campanha_completa", "peca_desbloqueada"].includes(item.tipo) && "🎉"}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{item.profiles?.nome || "Membro da equipa"}</p>
                        <Badge variant="secondary">{item.pontos} pts</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{item.descricao}</p>
                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {new Date(item.data).toLocaleString("pt-PT")}
                      </div>
                    </div>
                  </div>
                ))}
                {teamHistory.length === 0 && (
                  <div className="text-center py-8 text-text-secondary">
                    <Users className="h-12 w-12 mx-auto mb-4 text-text-tertiary" />
                    <p>Ainda não há histórico de conquistas</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
