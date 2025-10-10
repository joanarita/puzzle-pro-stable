import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Edit, MapPin, Phone, Users, Target, TrendingUp, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useState } from 'react';

interface Store {
  id: string;
  nome: string;
  localizacao: string;
  contacto: string | null;
  estado: string;
  meta_mensal: number;
  producao_atual: number;
  created_at: string;
  updated_at: string;
}

interface StoresListProps {
  stores: Store[];
  onEditStore: (store: Store) => void;
  onDeleteStore: (storeId: string) => void;
  userRole?: string;
}

export function StoresList({ stores, onEditStore, onDeleteStore, userRole }: StoresListProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [storeToDelete, setStoreToDelete] = useState<Store | null>(null);

  const handleDeleteClick = (store: Store) => {
    setStoreToDelete(store);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (storeToDelete) {
      onDeleteStore(storeToDelete.id);
      setDeleteDialogOpen(false);
      setStoreToDelete(null);
    }
  };

  const canDelete = (store: Store) => {
    return userRole === 'direcao' && (store.estado === 'inativa' || store.producao_atual === 0);
  };
  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-green-500';
    if (percentage >= 80) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getStatusBadge = (estado: string) => {
    return estado === 'ativa' 
      ? <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Ativa</Badge>
      : <Badge variant="secondary">Inativa</Badge>;
  };

  const getProgressMessage = (percentage: number, nome: string) => {
    if (percentage >= 100) {
      return `🧩 A ${nome} acaba de desbloquear uma conquista mágica!`;
    }
    if (percentage >= 80) {
      return `✨ A ${nome} está quase a atingir a meta!`;
    }
    return `💪 A ${nome} está a crescer com determinação!`;
  };

  if (stores.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="text-center">
            <Users className="w-12 h-12 text-text-tertiary mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Nenhuma loja encontrada
            </h3>
            <p className="text-text-secondary font-medium">
              Tente ajustar os filtros ou criar uma nova loja.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {stores.map((store) => {
        const progressPercentage = store.meta_mensal > 0 
          ? Math.round((store.producao_atual / store.meta_mensal) * 100)
          : 0;

        return (
          <Card 
            key={store.id} 
            className="overflow-hidden hover:shadow-elegant transition-all duration-300 hover:scale-105"
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg font-bold text-foreground">
                    {store.nome}
                  </CardTitle>
                  <div className="flex items-center gap-1 text-sm text-text-secondary mt-1 font-medium">
                    <MapPin className="w-4 h-4" />
                    {store.localizacao}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  {getStatusBadge(store.estado)}
                  <div className="flex gap-1">
                    {userRole && ['coordenacao', 'direcao'].includes(userRole) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEditStore(store)}
                        className="h-8 w-8 p-0"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    )}
                    {canDelete(store) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteClick(store)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Contact */}
              {store.contacto && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="w-4 h-4 text-text-secondary" />
                  <span>{store.contacto}</span>
                </div>
              )}

              {/* Progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1">
                    <Target className="w-4 h-4 text-primary" />
                    Meta Mensal
                  </span>
                  <span className="font-medium">
                    {store.producao_atual} / {store.meta_mensal}
                  </span>
                </div>
                
                <Progress 
                  value={progressPercentage} 
                  className="h-2"
                />
                
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-secondary font-medium">
                    {progressPercentage}% concluído
                  </span>
                  <div className="flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    <span className="font-medium">
                      {store.producao_atual} contratos
                    </span>
                  </div>
                </div>
              </div>

              {/* Motivational message */}
              {store.estado === 'ativa' && (
                <div className="text-xs text-center p-2 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-lg">
                  {getProgressMessage(progressPercentage, store.nome)}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tens a certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação é irreversível. A loja <strong>{storeToDelete?.nome}</strong> será eliminada permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar Loja
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}