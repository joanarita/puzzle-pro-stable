import { useState, useEffect } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar, Monitor, MapPin, RefreshCw, Filter } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AccessLog {
  id: string;
  data_hora: string;
  ip: string | null;
  dispositivo: string | null;
  user_profile: {
    nome: string | null;
    email: string;
    role: string;
  };
}

interface AccessLogsListProps {
  selectedUserId?: string | null;
}

export function AccessLogsList({ selectedUserId }: AccessLogsListProps) {
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDays, setFilterDays] = useState("7");
  const { toast } = useToast();

  const fetchLogs = async () => {
    try {
      setLoading(true);
      
      const daysAgo = new Date();
      daysAgo.setDate(daysAgo.getDate() - parseInt(filterDays));

      let query = supabase
        .from('access_logs')
        .select(`
          id,
          data_hora,
          ip,
          dispositivo,
          user_profile:profiles!access_logs_user_id_fkey (
            nome,
            email,
            role
          )
        `)
        .gte('data_hora', daysAgo.toISOString())
        .order('data_hora', { ascending: false });

      if (selectedUserId) {
        query = query.eq('user_id', selectedUserId);
      }

      const { data, error } = await query.limit(100);

      if (error) throw error;
      setLogs(data as AccessLog[] || []);
    } catch (error: any) {
      toast({
        variant: "destructive", 
        title: "Erro ao carregar histórico",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [selectedUserId, filterDays]);

  const getRoleBadge = (role: string) => {
    const roleColors = {
      comercial: "bg-gradient-primary text-white",
      kam: "bg-gradient-accent text-white", 
      coordenacao: "bg-gradient-success text-white",
      direcao: "bg-destructive text-destructive-foreground"
    };

    const roleLabels = {
      comercial: "Comercial",
      kam: "KAM",
      coordenacao: "Coordenação", 
      direcao: "Direção"
    };

    return (
      <Badge className={roleColors[role as keyof typeof roleColors] || "bg-secondary"}>
        {roleLabels[role as keyof typeof roleLabels] || role}
      </Badge>
    );
  };

  const getDeviceIcon = (device: string | null) => {
    if (!device) return <Monitor className="w-4 h-4" />;
    
    const deviceLower = device.toLowerCase();
    if (deviceLower.includes('mobile') || deviceLower.includes('android') || deviceLower.includes('iphone')) {
      return <span className="text-lg">📱</span>;
    }
    if (deviceLower.includes('tablet') || deviceLower.includes('ipad')) {
      return <span className="text-lg">📱</span>;
    }
    return <Monitor className="w-4 h-4" />;
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center space-x-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-[300px]" />
              <Skeleton className="h-4 w-[200px]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (logs.length === 0 && !selectedUserId) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <Calendar className="w-12 h-12 mx-auto text-text-tertiary mb-4" />
          <h3 className="text-lg font-semibold mb-2 text-text-primary">Nenhum acesso registado</h3>
          <p className="text-text-secondary font-medium">
            Não foram encontrados registos de acesso no período selecionado.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-text-secondary" />
            <Select value={filterDays} onValueChange={setFilterDays}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Últimas 24 horas</SelectItem>
                <SelectItem value="7">Últimos 7 dias</SelectItem>
                <SelectItem value="30">Últimos 30 dias</SelectItem>
                <SelectItem value="90">Últimos 90 dias</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {selectedUserId && (
            <Badge variant="outline" className="text-primary border-primary">
              Filtrado por utilizador
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {logs.length} registo{logs.length !== 1 ? 's' : ''}
          </span>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchLogs}
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Atualizar
          </Button>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data/Hora</TableHead>
              <TableHead>Utilizador</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>IP</TableHead>
              <TableHead>Dispositivo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  Nenhum registo encontrado para este utilizador
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id} className="hover:bg-muted/50">
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      {format(new Date(log.data_hora), "dd/MM/yyyy HH:mm:ss", { locale: ptBR })}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">
                        {log.user_profile?.nome || 'Nome não definido'}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {log.user_profile?.email}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {getRoleBadge(log.user_profile?.role || 'comercial')}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-mono">
                        {log.ip || 'N/A'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getDeviceIcon(log.dispositivo)}
                      <span className="text-sm">
                        {log.dispositivo || 'Desconhecido'}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}