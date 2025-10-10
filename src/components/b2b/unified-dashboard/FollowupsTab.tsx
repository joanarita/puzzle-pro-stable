import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, Clock, AlertCircle, User, Building2, Calendar } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";

interface Activity {
  id: string;
  title: string;
  description?: string;
  status: string;
  due_date: string;
  activity_type?: string;
  deal_type: string;
  assigned_to?: string;
  kam_nome?: string;
  deal_name?: string;
}

interface Props {
  activities: Activity[];
  isKAM: boolean;
  onComplete: (activityId: string) => void;
  onReassign?: (activityId: string, newKamId: string) => void;
}

export function FollowupsTab({ activities, isKAM, onComplete, onReassign }: Props) {
  const [filter, setFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const getStatusBadge = (status: string, dueDate: string) => {
    const isOverdue = new Date(dueDate) < new Date() && status === "pendente";
    
    if (status === "concluida") {
      return <Badge className="bg-green-500"><CheckCircle className="h-3 w-3 mr-1" />Concluída</Badge>;
    }
    if (isOverdue) {
      return <Badge variant="destructive"><AlertCircle className="h-3 w-3 mr-1" />Atrasada</Badge>;
    }
    if (status === "em_progresso") {
      return <Badge className="bg-blue-500"><Clock className="h-3 w-3 mr-1" />Em Progresso</Badge>;
    }
    return <Badge variant="outline"><Clock className="h-3 w-3 mr-1" />Pendente</Badge>;
  };

  const getTypeBadge = (type?: string) => {
    const types: Record<string, { label: string; color: string }> = {
      followup: { label: "Follow-up", color: "bg-blue-100 text-blue-700" },
      pos_venda: { label: "Pós-venda", color: "bg-green-100 text-green-700" },
      recuperacao: { label: "Recuperação", color: "bg-purple-100 text-purple-700" },
      prospeccao: { label: "Prospecção", color: "bg-orange-100 text-orange-700" },
    };

    const typeInfo = types[type || ""] || { label: type || "Geral", color: "bg-gray-100 text-gray-700" };
    return <Badge className={typeInfo.color}>{typeInfo.label}</Badge>;
  };

  const filteredActivities = activities.filter(activity => {
    if (filter === "pending" && activity.status !== "pendente") return false;
    if (filter === "completed" && activity.status !== "concluida") return false;
    if (filter === "overdue") {
      const isOverdue = new Date(activity.due_date) < new Date() && activity.status === "pendente";
      if (!isOverdue) return false;
    }
    if (typeFilter !== "all" && activity.activity_type !== typeFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="pending">Pendentes</SelectItem>
                <SelectItem value="completed">Concluídas</SelectItem>
                <SelectItem value="overdue">Atrasadas</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Tipos</SelectItem>
                <SelectItem value="followup">Follow-up</SelectItem>
                <SelectItem value="pos_venda">Pós-venda</SelectItem>
                <SelectItem value="recuperacao">Recuperação</SelectItem>
                <SelectItem value="prospeccao">Prospecção</SelectItem>
              </SelectContent>
            </Select>

            <Badge variant="outline" className="ml-auto">
              {filteredActivities.length} atividades
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Atividades */}
      <div className="space-y-4">
        {filteredActivities.map((activity) => (
          <Card key={activity.id} className="hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{activity.title}</h3>
                      {activity.description && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {activity.description}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {getStatusBadge(activity.status, activity.due_date)}
                      {getTypeBadge(activity.activity_type)}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {format(new Date(activity.due_date), "dd MMM yyyy", { locale: pt })}
                    </div>
                    {!isKAM && activity.kam_nome && (
                      <div className="flex items-center gap-1">
                        <User className="h-4 w-4" />
                        {activity.kam_nome}
                      </div>
                    )}
                    {activity.deal_name && (
                      <div className="flex items-center gap-1">
                        <Building2 className="h-4 w-4" />
                        {activity.deal_name}
                      </div>
                    )}
                  </div>
                </div>

                {activity.status === "pendente" && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => onComplete(activity.id)}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Concluir
                    </Button>
                    {!isKAM && onReassign && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {/* Open reassign dialog */}}
                      >
                        Reatribuir
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredActivities.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">
                Nenhuma atividade encontrada com os filtros aplicados.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
