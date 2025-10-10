import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDirectionPuzzle } from "@/hooks/useDirectionPuzzle";
import { Settings, Sparkles, TrendingUp, Image as ImageIcon, Award, Calendar, Target, Users } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";

export default function DirectionPuzzleParams() {
  const {
    puzzles,
    rewardAnalytics,
    premiumComparison,
    completionPrediction,
    loadingAnalytics,
    loadingComparison,
    loadingPrediction,
    createPuzzle,
    createMission,
    suggestReward,
  } = useDirectionPuzzle();

  const [newPuzzle, setNewPuzzle] = useState({
    nome: "",
    periodo_inicio: "",
    periodo_fim: "",
    num_pecas: 20,
    imagem_final_url: "",
    pecas_especiais: [],
    ativo: true,
  });

  const [newMission, setNewMission] = useState({
    titulo: "",
    descricao: "",
    tipo: "contratos",
    objetivo: 0,
    recompensa: "",
    pontos: 0,
    periodo_inicio: "",
    periodo_fim: "",
    role_especifico: "todos",
    ativo: true,
  });

  const handleSuggestReward = () => {
    const suggested = suggestReward(newMission.tipo, newMission.objetivo);
    setNewMission({ ...newMission, recompensa: suggested });
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Settings className="h-8 w-8 text-primary" />
            Parametrização do Puzzle Mágico - Direção
          </h1>
          <p className="text-muted-foreground">Gestão estratégica do sistema de gamificação</p>
        </div>
      </div>

      <Tabs defaultValue="puzzles" className="space-y-4">
        <TabsList>
          <TabsTrigger value="puzzles">Gestor de Puzzles</TabsTrigger>
          <TabsTrigger value="missions">Missões & Campanhas</TabsTrigger>
          <TabsTrigger value="analytics">Analytics Estratégicos</TabsTrigger>
          <TabsTrigger value="enchantment">Encantamento</TabsTrigger>
        </TabsList>

        {/* Puzzle Manager Tab */}
        <TabsContent value="puzzles" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Criar Novo Puzzle</CardTitle>
                <CardDescription>Configure um novo puzzle para a equipa</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="nome">Nome do Puzzle</Label>
                  <Input
                    id="nome"
                    value={newPuzzle.nome}
                    onChange={(e) => setNewPuzzle({ ...newPuzzle, nome: e.target.value })}
                    placeholder="Ex: Puzzle Verão 2025"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="periodo_inicio">Data Início</Label>
                    <Input
                      id="periodo_inicio"
                      type="date"
                      value={newPuzzle.periodo_inicio}
                      onChange={(e) => setNewPuzzle({ ...newPuzzle, periodo_inicio: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="periodo_fim">Data Fim</Label>
                    <Input
                      id="periodo_fim"
                      type="date"
                      value={newPuzzle.periodo_fim}
                      onChange={(e) => setNewPuzzle({ ...newPuzzle, periodo_fim: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="num_pecas">Número de Peças</Label>
                  <Input
                    id="num_pecas"
                    type="number"
                    value={newPuzzle.num_pecas}
                    onChange={(e) => setNewPuzzle({ ...newPuzzle, num_pecas: parseInt(e.target.value) })}
                    min={10}
                    max={50}
                  />
                </div>

                <div>
                  <Label htmlFor="imagem_final">URL da Imagem Final</Label>
                  <Input
                    id="imagem_final"
                    value={newPuzzle.imagem_final_url}
                    onChange={(e) => setNewPuzzle({ ...newPuzzle, imagem_final_url: e.target.value })}
                    placeholder="https://exemplo.com/imagem.jpg"
                  />
                </div>

                <div className="flex items-center gap-4">
                  <Button
                    onClick={() => createPuzzle.mutate(newPuzzle)}
                    disabled={createPuzzle.isPending || !newPuzzle.nome}
                    className="flex-1"
                  >
                    <Sparkles className="h-4 w-4 mr-2" />
                    Criar Puzzle
                  </Button>
                  <Button variant="outline" onClick={() => setNewPuzzle({ ...newPuzzle, pecas_especiais: [{ tipo: "dourada", quantidade: 3 }] })}>
                    <Award className="h-4 w-4 mr-2" />
                    Adicionar Peças Especiais
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Puzzles Ativos</CardTitle>
                <CardDescription>Puzzles atualmente em execução</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {puzzles.length === 0 && (
                    <div className="text-center py-8 text-text-secondary">
                      <ImageIcon className="h-12 w-12 mx-auto mb-4 text-text-tertiary" />
                      <p>Nenhum puzzle criado ainda</p>
                    </div>
                  )}
                  {puzzles.map((puzzle: any) => (
                    <div key={puzzle.id} className="p-4 rounded-lg border">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{puzzle.nome}</p>
                          <p className="text-sm text-muted-foreground">
                            {puzzle.num_pecas} peças • {new Date(puzzle.periodo_inicio).toLocaleDateString()} - {new Date(puzzle.periodo_fim).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant={puzzle.ativo ? "default" : "secondary"}>
                          {puzzle.ativo ? "Ativo" : "Inativo"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Missions & Campaigns Tab */}
        <TabsContent value="missions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Criar Nova Missão ou Campanha</CardTitle>
              <CardDescription>Configure missões com recompensas automáticas sugeridas</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="titulo">Título</Label>
                  <Input
                    id="titulo"
                    value={newMission.titulo}
                    onChange={(e) => setNewMission({ ...newMission, titulo: e.target.value })}
                    placeholder="Ex: Campeão de Contratos"
                  />
                </div>

                <div>
                  <Label htmlFor="tipo">Métrica</Label>
                  <Select value={newMission.tipo} onValueChange={(value) => setNewMission({ ...newMission, tipo: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="contratos">Contratos</SelectItem>
                      <SelectItem value="kwh">kWh (B2B)</SelectItem>
                      <SelectItem value="mgm">Contactos MGM</SelectItem>
                      <SelectItem value="conversao">Taxa Conversão</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="objetivo">Objetivo (número)</Label>
                  <Input
                    id="objetivo"
                    type="number"
                    value={newMission.objetivo}
                    onChange={(e) => setNewMission({ ...newMission, objetivo: parseInt(e.target.value) })}
                    placeholder="Ex: 50"
                  />
                </div>

                <div>
                  <Label htmlFor="pontos">Pontos</Label>
                  <Input
                    id="pontos"
                    type="number"
                    value={newMission.pontos}
                    onChange={(e) => setNewMission({ ...newMission, pontos: parseInt(e.target.value) })}
                    placeholder="Ex: 100"
                  />
                </div>

                <div className="md:col-span-2">
                  <Label htmlFor="descricao">Descrição</Label>
                  <Textarea
                    id="descricao"
                    value={newMission.descricao}
                    onChange={(e) => setNewMission({ ...newMission, descricao: e.target.value })}
                    placeholder="Descrição detalhada da missão"
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="periodo_inicio_missao">Data Início</Label>
                  <Input
                    id="periodo_inicio_missao"
                    type="date"
                    value={newMission.periodo_inicio}
                    onChange={(e) => setNewMission({ ...newMission, periodo_inicio: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="periodo_fim_missao">Data Fim</Label>
                  <Input
                    id="periodo_fim_missao"
                    type="date"
                    value={newMission.periodo_fim}
                    onChange={(e) => setNewMission({ ...newMission, periodo_fim: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="role">Perfil Específico (opcional)</Label>
                  <Select value={newMission.role_especifico} onValueChange={(value) => setNewMission({ ...newMission, role_especifico: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      <SelectItem value="comercial">Comerciais</SelectItem>
                      <SelectItem value="kam">KAMs</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="recompensa">Recompensa</Label>
                  <div className="flex gap-2">
                    <Input
                      id="recompensa"
                      value={newMission.recompensa}
                      onChange={(e) => setNewMission({ ...newMission, recompensa: e.target.value })}
                      placeholder="Ex: 2 Peças Douradas"
                    />
                    <Button variant="outline" onClick={handleSuggestReward} disabled={!newMission.objetivo}>
                      <Sparkles className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Clique na estrela para sugestão automática baseada no histórico
                  </p>
                </div>
              </div>

              <Button
                onClick={() => createMission.mutate(newMission)}
                disabled={createMission.isPending || !newMission.titulo}
                className="w-full"
              >
                <Target className="h-4 w-4 mr-2" />
                Criar Missão
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">ROI de Recompensas</CardTitle>
                <TrendingUp className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{rewardAnalytics?.roi_percentual || 0}%</div>
                <p className="text-xs text-muted-foreground">
                  Investido: €{rewardAnalytics?.total_investido.toFixed(2) || 0}
                </p>
                <p className="text-xs text-muted-foreground">
                  {rewardAnalytics?.total_contratos_gerados || 0} contratos gerados
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Premium vs Normal</CardTitle>
                <Users className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  +{premiumComparison?.performance_diff || 0} pts
                </div>
                <p className="text-xs text-muted-foreground">
                  Premium: {premiumComparison?.premium_avg_points || 0} pts/membro
                </p>
                <p className="text-xs text-muted-foreground">
                  Normal: {premiumComparison?.non_premium_avg_points || 0} pts/membro
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Previsão de Conclusão</CardTitle>
                <Calendar className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{completionPrediction?.dias_estimados || 0} dias</div>
                <p className="text-xs text-muted-foreground">
                  Previsto: {completionPrediction?.data_prevista ? new Date(completionPrediction.data_prevista).toLocaleDateString() : "N/A"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Confiança: {completionPrediction?.confianca || 0}%
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Recompensas Mais Eficazes</CardTitle>
                <CardDescription>Taxa de conversão por tipo de recompensa</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={rewardAnalytics?.recompensas_mais_eficazes || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="tipo" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="conversao" fill="hsl(var(--primary))" name="Conversão %" />
                    <Bar dataKey="roi" fill="hsl(var(--secondary))" name="ROI %" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Comparativo Premium</CardTitle>
                <CardDescription>Desempenho médio por grupo</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={[
                      { grupo: "Premium", pontos: premiumComparison?.premium_avg_points || 0, count: premiumComparison?.premium_count || 0 },
                      { grupo: "Normal", pontos: premiumComparison?.non_premium_avg_points || 0, count: premiumComparison?.non_premium_count || 0 },
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="grupo" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="pontos" fill="hsl(var(--primary))" name="Pontos Médios" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Enchantment Tab */}
        <TabsContent value="enchantment" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Gerador de Imagens Comemorativas</CardTitle>
              <CardDescription>
                Quando um puzzle é completado, uma imagem especial é gerada automaticamente para partilhar com a equipa
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gradient-to-r from-primary/10 to-secondary/10 p-8 rounded-lg text-center border-2 border-dashed border-primary/50">
                <ImageIcon className="h-16 w-16 mx-auto mb-4 text-primary" />
                <h3 className="text-xl font-semibold mb-2">🎉 Funcionalidade de Encantamento Ativa</h3>
                <p className="text-muted-foreground mb-4">
                  Ao completar um puzzle, o sistema irá automaticamente:
                </p>
                <ul className="text-left max-w-md mx-auto space-y-2">
                  <li className="flex items-start gap-2">
                    <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                    <span>Gerar uma imagem comemorativa personalizada</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                    <span>Incluir os nomes de todos os participantes</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                    <span>Tornar a imagem partilhável nas redes sociais</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                    <span>Enviar notificação para toda a equipa</span>
                  </li>
                </ul>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Configurações de Imagem</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Dimensões:</span>
                      <span className="font-medium">1200x630px (ideal para redes sociais)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Formato:</span>
                      <span className="font-medium">PNG com transparência</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Template:</span>
                      <span className="font-medium">Personalizado por puzzle</span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Histórico de Comemorações</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Nenhum puzzle foi completado ainda. Quando o primeiro puzzle for concluído, as imagens comemorativas aparecerão aqui.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
