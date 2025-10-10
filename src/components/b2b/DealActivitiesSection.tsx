import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Plus, 
  Calendar, 
  CheckCircle,
  Edit,
  Trash2,
  Clock,
  AlertCircle
} from "lucide-react";
import { format, isBefore, startOfDay } from "date-fns";
import { pt } from "date-fns/locale";
import { useSupabaseActivities, type SupabaseActivity } from "@/hooks/useSupabaseActivities";

interface DealActivitiesSectionProps {
  dealId: string;
  dealType: 'partner' | 'direct';
  canEdit: boolean;
  onUpdate: () => void;
}

export function DealActivitiesSection({ 
  dealId, 
  dealType, 
  canEdit, 
  onUpdate 
}: DealActivitiesSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingActivity, setEditingActivity] = useState<SupabaseActivity | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    due_date: ''
  });

  const {
    getActivitiesForDeal,
    createActivity,
    updateActivity,
    deleteActivity,
    markAsCompleted
  } = useSupabaseActivities();

  // Get activities for this specific deal
  const activities = getActivitiesForDeal(dealId, dealType);

  // Sort activities by due_date (ascending)
  const sortedActivities = [...activities].sort((a, b) => 
    new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
  );

  const resetForm = () => {
    setFormData({ title: '', description: '', due_date: '' });
    setShowForm(false);
    setEditingActivity(null);
  };

  const handleSaveActivity = async () => {
    if (!formData.title.trim() || !formData.due_date) return;

    const today = startOfDay(new Date());
    const selectedDate = startOfDay(new Date(formData.due_date));
    
    if (isBefore(selectedDate, today)) {
      alert("A data de vencimento não pode ser anterior a hoje.");
      return;
    }

    try {
      if (editingActivity) {
        await updateActivity(editingActivity.id, {
          title: formData.title,
          description: formData.description,
          due_date: formData.due_date
        });
      } else {
        await createActivity({
          deal_id: dealId,
          deal_type: dealType,
          title: formData.title,
          description: formData.description,
          due_date: formData.due_date
        });
      }
      
      resetForm();
      onUpdate();
    } catch (error) {
      console.error('Error saving activity:', error);
    }
  };

  const handleStatusChange = async (activityId: string, newStatus: string) => {
    try {
      if (newStatus === 'concluida') {
        await markAsCompleted(activityId);
      } else {
        await updateActivity(activityId, { status: newStatus as SupabaseActivity['status'] });
      }
      onUpdate();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleDeleteActivity = async (activityId: string) => {
    if (!confirm('Tem certeza que deseja remover esta atividade?')) return;
    
    try {
      await deleteActivity(activityId);
      onUpdate();
    } catch (error) {
      console.error('Error deleting activity:', error);
    }
  };

  const getStatusBadge = (status: string, dueDate: string) => {
    const isOverdue = isBefore(new Date(dueDate), startOfDay(new Date()));
    
    switch (status) {
      case 'concluida':
        return <Badge className="bg-green-100 text-green-800">✅ Concluída</Badge>;
      case 'em_andamento':
        return <Badge className="bg-blue-100 text-blue-800">🔄 Em Andamento</Badge>;
      case 'pendente':
        return isOverdue ? 
          <Badge className="bg-red-100 text-red-800">⚠️ Atrasada</Badge> :
          <Badge className="bg-gray-100 text-gray-800">⏳ Pendente</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const editActivity = (activity: SupabaseActivity) => {
    setEditingActivity(activity);
    setFormData({
      title: activity.title,
      description: activity.description || '',
      due_date: activity.due_date.split('T')[0] // Extract date part
    });
    setShowForm(true);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Atividades</CardTitle>
        {canEdit && (
          <Button
            size="sm"
            onClick={() => setShowForm(!showForm)}
            className="gap-1"
          >
            <Plus className="h-3 w-3" />
            Nova Atividade
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add/Edit Form */}
        {showForm && (
          <div className="p-4 border rounded-lg bg-muted/50 space-y-3">
            <div className="space-y-2">
              <Label htmlFor="title">Título *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ex: Ligar para cliente"
                className="text-sm"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="due_date">Data de Vencimento *</Label>
              <Input
                id="due_date"
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                min={format(new Date(), 'yyyy-MM-dd')}
                className="text-sm"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Detalhes opcionais..."
                rows={2}
                className="text-sm"
              />
            </div>
            
            <div className="flex gap-2">
              <Button 
                size="sm" 
                onClick={handleSaveActivity}
                disabled={!formData.title.trim() || !formData.due_date}
              >
                {editingActivity ? 'Atualizar' : 'Adicionar'}
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={resetForm}
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}

        {/* Activities List */}
        <div className="space-y-3 max-h-[300px] overflow-y-auto">
          {sortedActivities.length > 0 ? (
            sortedActivities.map((activity) => (
              <div key={activity.id} className="p-3 border rounded-lg space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-medium text-sm">{activity.title}</h4>
                      {getStatusBadge(activity.status, activity.due_date)}
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>
                        Vence: {format(new Date(activity.due_date), 'dd/MM/yyyy', { locale: pt })}
                      </span>
                    </div>
                    
                    {activity.description && (
                      <p className="text-sm text-muted-foreground">{activity.description}</p>
                    )}
                  </div>
                  
                  {canEdit && (
                    <div className="flex gap-1">
                      {activity.status !== 'concluida' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleStatusChange(activity.id, 'concluida')}
                          className="h-6 w-6 p-0"
                          title="Marcar como concluída"
                        >
                          <CheckCircle className="h-3 w-3" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => editActivity(activity)}
                        className="h-6 w-6 p-0"
                        title="Editar"
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteActivity(activity.id)}
                        className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                        title="Remover"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center text-muted-foreground text-sm py-8">
              Nenhuma atividade registada
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}