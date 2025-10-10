import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bell, AlertTriangle, TrendingUp, Activity } from "lucide-react";
import { ActivityAlertsPanel } from "@/components/b2b/ActivityAlertsPanel";
import { ActivityTransferNotifications } from "@/components/kam/ActivityTransferNotifications";
import { FollowupActivitiesPanel } from "@/components/activities/FollowupActivitiesPanel";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useFollowupActivities } from "@/hooks/useFollowupActivities";

export function KamDashboardAlerts() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { getFilteredActivities } = useFollowupActivities();
  const [activeTab, setActiveTab] = useState('alerts');
  
  // Get overdue and pending follow-up activities
  const overdueActivities = getFilteredActivities('overdue');

  const handleActivityClick = (dealId: string, dealType: 'partner' | 'direct') => {
    // Navigate to CRM B2B and show the deal modal
    navigate('/kam/crm-b2b', { 
      state: { 
        openDeal: { id: dealId, type: dealType } 
      }
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Central de Alertas KAM
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="alerts">Alertas B2B</TabsTrigger>
              <TabsTrigger value="transfers">Transferências</TabsTrigger>
              <TabsTrigger value="followups" className="relative">
                Follow-ups
                {overdueActivities.length > 0 && (
                  <Badge className="absolute -top-1 -right-1 bg-red-500 text-white text-xs px-1 min-w-[16px] h-4">
                    {overdueActivities.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="alerts">
              <ActivityAlertsPanel onActivityClick={handleActivityClick} />
            </TabsContent>

            <TabsContent value="transfers">
              <ActivityTransferNotifications />
            </TabsContent>

            <TabsContent value="followups">
              <FollowupActivitiesPanel />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}