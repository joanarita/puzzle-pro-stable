import { GamificationLeaderboard } from "@/components/gamification/GamificationLeaderboard";
import { useGamification } from "@/hooks/useGamification";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, TrendingUp, Award, Activity } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export default function GamificationCoordination() {
  const { leaderboard } = useGamification();

  const { data: teamStats } = useQuery({
    queryKey: ['team-gamification-stats'],
    queryFn: async () => {
      const { data: stats } = await supabase
        .from('user_gamification_stats')
        .select(`
          *,
          profiles!inner(role)
        `)
        .eq('profiles.role', 'kam');

      const totalPoints = stats?.reduce((sum, stat) => sum + (stat.total_points || 0), 0) || 0;
      const avgPoints = stats?.length ? totalPoints / stats.length : 0;
      const activeKAMs = stats?.filter(stat => (stat.total_points || 0) > 0).length || 0;
      const totalActivities = stats?.reduce((sum, stat) => sum + (stat.activities_completed || 0), 0) || 0;

      return {
        totalPoints,
        avgPoints,
        activeKAMs,
        totalKAMs: stats?.length || 0,
        totalActivities
      };
    }
  });

  const { data: recentTeamActivities } = useQuery({
    queryKey: ['recent-team-gamification'],
    queryFn: async () => {
      const { data } = await supabase
        .from('gamification_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);
      return data;
    }
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Puzzle Mágico - Coordenação</h1>
          <p className="text-muted-foreground">Gestão e análise da gamificação da equipa</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Pontos da Equipa</CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teamStats?.totalPoints || 0}</div>
            <p className="text-xs text-muted-foreground">
              Pontuação acumulada
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Média por KAM</CardTitle>
            <Award className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(teamStats?.avgPoints || 0)}</div>
            <p className="text-xs text-muted-foreground">
              Pontos por pessoa
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">KAMs Ativos</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {teamStats?.activeKAMs}/{teamStats?.totalKAMs}
            </div>
            <p className="text-xs text-muted-foreground">
              Com pontuação &gt; 0
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Atividades Concluídas</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teamStats?.totalActivities || 0}</div>
            <p className="text-xs text-muted-foreground">
              Total da equipa
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Ranking Completo dos KAMs</CardTitle>
            <CardDescription>
              Classificação geral da equipa de vendas B2B
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GamificationLeaderboard showFullLeaderboard />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Atividade Recente da Equipa</CardTitle>
            <CardDescription>
              Últimas conquistas dos KAMs
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentTeamActivities?.map((activity) => (
                <div key={activity.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Atividade #{activity.id.slice(0, 8)}</p>
                    <p className="text-sm text-muted-foreground">
                      {activity.activity_type} - {new Date(activity.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="secondary">
                    +{activity.points} pts
                  </Badge>
                </div>
              ))}
              {(!recentTeamActivities || recentTeamActivities.length === 0) && (
                <p className="text-center text-muted-foreground py-4">
                  Nenhuma atividade recente encontrada
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}