
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { UnifiedB2BDashboard } from "@/components/b2b/unified-dashboard/UnifiedB2BDashboard";

interface AlertConfig {
  id: string;
  type: string;
  name: string;
  description: string;
  enabled: boolean;
  days_threshold: number;
  priority: string;
  channels: any; // JSONB type
  target_roles: any; // JSONB type
  frequency_hours: number;
}

interface AlertMetrics {
  type: string;
  total_generated: number;
  total_acted: number;
  total_dismissed: number;
  conversion_rate: number;
  avg_response_time_hours: number;
}

export default function AlertsManagement() {
  const { profile } = useAuth();

  // Access control
  if (!profile || (profile.role !== 'kam' && profile.role !== 'coordenacao' && profile.role !== 'direcao')) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5">
        <div className="container mx-auto p-6">
          <Alert className="border-red-500 bg-red-50">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Acesso negado. Esta funcionalidade é exclusiva para KAM, Coordenação e Direção.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5">
      <div className="container mx-auto p-6">
        <UnifiedB2BDashboard />
      </div>
    </div>
  );
}