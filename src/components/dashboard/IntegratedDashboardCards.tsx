import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, Users, Award, TrendingUp, Zap } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useIntegratedDashboard } from "@/hooks/useIntegratedDashboard";

export const IntegratedDashboardCards = () => {
  const { stats, isLoading } = useIntegratedDashboard();

  if (isLoading) {
    return <div>A carregar...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Main Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Contratos Este Mês</CardTitle>
            <Target className="h-4 w-4 text-text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.personalStats.monthlyContracts || 0}</div>
            <p className="text-xs text-text-secondary font-medium">
              {stats?.personalStats.weeklyContracts || 0} esta semana
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Rede MGM</CardTitle>
            <Users className="h-4 w-4 text-text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.personalStats.mgmContacts || 0}</div>
            <p className="text-xs text-text-secondary font-medium">Contactos ativos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Puzzle Mágico</CardTitle>
            <Award className="h-4 w-4 text-text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.puzzleProgress.completed || 0}/20
            </div>
            <Progress value={stats?.puzzleProgress.percentage || 0} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Ganhos Estimados</CardTitle>
            <TrendingUp className="h-4 w-4 text-text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.premiumModel?.estimatedEarnings.toFixed(2) || 0}€
            </div>
            <p className="text-xs text-muted-foreground">
              {stats?.premiumModel?.isActive ? (
                `${stats?.premiumModel?.currentPercentage}% partilha`
              ) : (
                'Modelo básico (25%)'
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Premium Model Aspirational Message */}
      {stats?.premiumModel && !stats.premiumModel.isActive && (
        <Card className="border-primary/50 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Modelo Premium Disponível
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold">{stats.premiumModel.message}</p>
            <p className="text-sm text-muted-foreground mt-2">
              Fala com a Direção para ativar o modelo premium e aumentar os teus ganhos.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Substitute Store Stats */}
      {stats?.storeStats && stats.storeStats.isSubstitute && (
        <Card className="border-secondary/50 bg-secondary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Badge variant="secondary">Em Substituição</Badge>
              {stats.storeStats.storeName}
            </CardTitle>
            <CardDescription>
              Os teus resultados contam para a loja E para o teu mérito individual
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Contratos (Loja)</p>
                <p className="text-2xl font-bold">{stats.storeStats.totalContracts}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Esta Semana</p>
                <p className="text-2xl font-bold">{stats.storeStats.weeklyContracts}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Missions */}
      {stats?.activeMissions && stats.activeMissions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Missões Ativas</CardTitle>
            <CardDescription>Completa missões para ganhar recompensas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.activeMissions.map((mission: any) => (
                <div key={mission.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold">{mission.titulo}</h4>
                      <p className="text-sm text-muted-foreground">{mission.descricao}</p>
                    </div>
                    <Badge>{mission.tipo}</Badge>
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-sm mb-1">
                      <span>Meta: {mission.meta_valor} {mission.meta_tipo}</span>
                      <span className="font-semibold">{mission.recompensa_valor}€</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Campaigns */}
      {stats?.activeCampaigns && stats.activeCampaigns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Campanhas Ativas</CardTitle>
            <CardDescription>Participa e desbloqueia peças do puzzle</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.activeCampaigns.map((campaign: any) => (
                <div key={campaign.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold">{campaign.titulo}</h4>
                      <p className="text-sm text-muted-foreground">{campaign.descricao}</p>
                    </div>
                    <Badge variant="secondary">
                      {campaign.puzzle_pieces_reward} peças
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Até {new Date(campaign.data_fim).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};