
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Target, BarChart3, Bell, Activity, Settings } from "lucide-react";
import { useUnifiedB2BDashboard } from "@/hooks/useUnifiedB2BDashboard";
import { StrategicVisionTab } from "./StrategicVisionTab";
import { MetricsTab } from "./MetricsTab";
import { FollowupsTab } from "./FollowupsTab";
import { ConfigurationsTab } from "./ConfigurationsTab";
import { KAMPreferencesTab } from "./KAMPreferencesTab";
import { ActivityNotificationsPanel } from "@/components/coordination/ActivityNotificationsPanel";
import { useAuth } from "@/hooks/useAuth";

export function UnifiedB2BDashboard() {
  const { profile } = useAuth();
  const {
    loading,
    isKAM,
    isCoordination,
    kamPerformance,
    activities,
    metrics,
    globalMetrics,
    completeActivity,
  } = useUnifiedB2BDashboard();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!metrics || !globalMetrics) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">
            A carregar dados do dashboard...
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Dashboard Unificado de Atividades B2B
        </h1>
        <p className="text-muted-foreground mt-1">
          {isKAM
            ? "Acompanhe suas atividades e performance"
            : "Visão global e gestão de todas as atividades B2B"}
        </p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="vision" className="space-y-6">
        <TabsList className={`grid w-full ${isKAM ? 'grid-cols-4' : 'grid-cols-5'}`}>
          <TabsTrigger value="vision" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Visão Estratégica
          </TabsTrigger>
          {isCoordination && (
            <TabsTrigger value="metrics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Métricas
            </TabsTrigger>
          )}
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Notificações de Atividades
          </TabsTrigger>
          <TabsTrigger value="followups" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Follow-ups
          </TabsTrigger>
          {isKAM && (
            <TabsTrigger value="preferences" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Preferências Pessoais
            </TabsTrigger>
          )}
          {isCoordination && (
            <TabsTrigger value="configurations" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Configurações de Alertas
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="vision" className="space-y-6">
          <StrategicVisionTab
            kamPerformance={kamPerformance}
            isKAM={isKAM}
            currentUserId={profile?.user_id}
            globalMetrics={globalMetrics}
          />
        </TabsContent>

        {isCoordination && (
          <TabsContent value="metrics" className="space-y-6">
            <MetricsTab isKAM={isKAM} metrics={metrics} />
          </TabsContent>
        )}

        <TabsContent value="notifications" className="space-y-6">
          <ActivityNotificationsPanel isKAM={isKAM} currentUserId={profile?.user_id} />
        </TabsContent>

        <TabsContent value="followups" className="space-y-6">
          <FollowupsTab
            activities={activities}
            isKAM={isKAM}
            onComplete={completeActivity}
          />
        </TabsContent>

        {isKAM && (
          <TabsContent value="preferences" className="space-y-6">
            <KAMPreferencesTab />
          </TabsContent>
        )}

        {isCoordination && (
          <TabsContent value="configurations" className="space-y-6">
            <ConfigurationsTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
