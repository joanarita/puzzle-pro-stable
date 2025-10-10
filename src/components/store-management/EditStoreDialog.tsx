import { useState, useEffect, FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Store, Users, Target } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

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

interface EditStoreDialogProps {
  open: boolean;
  onClose: () => void;
  store: Store | null;
  onStoreUpdated: () => void;
  userRole?: string;
}

export function EditStoreDialog({ open, onClose, store, onStoreUpdated, userRole }: EditStoreDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nome: '',
    localizacao: '',
    contacto: '',
    estado: 'ativa',
    meta_mensal: 0,
    producao_atual: 0,
  });

  const { toast } = useToast();
  const canEditBasicInfo = userRole === 'direcao';
  const canEditOperational = userRole === 'coordenacao' || userRole === 'direcao';

  useEffect(() => {
    if (store) {
      setFormData({
        nome: store.nome,
        localizacao: store.localizacao,
        contacto: store.contacto || '',
        estado: store.estado,
        meta_mensal: store.meta_mensal,
        producao_atual: store.producao_atual,
      });
    }
  }, [store]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!store) return;

    setLoading(true);

    try {
      const updateData: any = {};

      // Only allow updates based on user role
      if (canEditBasicInfo) {
        updateData.nome = formData.nome;
        updateData.localizacao = formData.localizacao;
        updateData.contacto = formData.contacto || null;
        updateData.estado = formData.estado;
      }

      if (canEditOperational) {
        updateData.meta_mensal = formData.meta_mensal;
        updateData.producao_atual = formData.producao_atual;
      }

      const { error } = await supabase
        .from('lojas')
        .update(updateData)
        .eq('id', store.id);

      if (error) {
        console.error('Error updating store:', error);
        toast({
          variant: "destructive",
          title: "Erro ao atualizar loja",
          description: "Não foi possível atualizar a loja. Tente novamente.",
        });
        return;
      }

      onStoreUpdated();
    } catch (error) {
      console.error('Error updating store:', error);
      toast({
        variant: "destructive",
        title: "Erro inesperado",
        description: "Ocorreu um erro inesperado. Tente novamente.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      onClose();
    }
  };

  if (!store) return null;

  const progressPercentage = store.meta_mensal > 0 
    ? Math.round((store.producao_atual / store.meta_mensal) * 100)
    : 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Store className="w-5 h-5 text-primary" />
            Editar {store.nome}
          </DialogTitle>
          <DialogDescription>
            Gerir informações e configurações da loja
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="info" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="info">Informações</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome da Loja</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  disabled={!canEditBasicInfo}
                  required
                />
                {!canEditBasicInfo && (
                  <p className="text-xs text-text-secondary font-medium">
                    Apenas a Direção pode alterar o nome da loja.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="localizacao">Localização</Label>
                <Textarea
                  id="localizacao"
                  value={formData.localizacao}
                  onChange={(e) => setFormData({ ...formData, localizacao: e.target.value })}
                  disabled={!canEditBasicInfo}
                  required
                  className="min-h-[60px]"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contacto">Contacto</Label>
                <Input
                  id="contacto"
                  value={formData.contacto}
                  onChange={(e) => setFormData({ ...formData, contacto: e.target.value })}
                  disabled={!canEditBasicInfo}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="estado">Estado</Label>
                <Select
                  value={formData.estado}
                  onValueChange={(value) => setFormData({ ...formData, estado: value })}
                  disabled={!canEditBasicInfo}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativa">Ativa</SelectItem>
                    <SelectItem value="inativa">Inativa</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="meta_mensal">Meta Mensal</Label>
                  <Input
                    id="meta_mensal"
                    type="number"
                    min="0"
                    value={formData.meta_mensal || ''}
                    onChange={(e) => setFormData({ ...formData, meta_mensal: parseInt(e.target.value) || 0 })}
                    disabled={!canEditOperational}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="producao_atual">Produção Atual</Label>
                  <Input
                    id="producao_atual"
                    type="number"
                    min="0"
                    value={formData.producao_atual || ''}
                    onChange={(e) => setFormData({ ...formData, producao_atual: parseInt(e.target.value) || 0 })}
                    disabled={!canEditOperational}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={loading}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={loading || (!canEditBasicInfo && !canEditOperational)}
                  className="flex-1 bg-gradient-primary text-white hover:shadow-glow"
                >
                  {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Guardar Alterações
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="performance" className="space-y-4">
            <div className="grid gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Target className="w-5 h-5 text-primary" />
                    Performance Mensal
                  </CardTitle>
                  <CardDescription>
                    Progresso atual em relação à meta estabelecida
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span>Progresso</span>
                      <span className="font-medium">
                        {formData.producao_atual} / {formData.meta_mensal} contratos
                      </span>
                    </div>
                    
                    <div className="w-full bg-secondary rounded-full h-3">
                      <div
                        className={`h-3 rounded-full transition-all duration-300 ${
                          progressPercentage >= 100 
                            ? 'bg-green-500' 
                            : progressPercentage >= 80 
                            ? 'bg-yellow-500' 
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${Math.min(progressPercentage, 100)}%` }}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between text-xs text-text-secondary font-medium">
                      <span>0%</span>
                      <span className="font-medium text-foreground">
                        {progressPercentage}%
                      </span>
                      <span>100%</span>
                    </div>

                    <div className="text-center p-3 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-lg">
                      <p className="text-sm">
                        {progressPercentage >= 100 
                          ? `🧩 A ${store.nome} acaba de desbloquear uma conquista mágica!`
                          : progressPercentage >= 80 
                          ? `✨ A ${store.nome} está quase a atingir a meta!`
                          : `💪 A ${store.nome} está a crescer com determinação!`
                        }
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Users className="w-5 h-5 text-primary" />
                    Colaboradores Atribuídos
                  </CardTitle>
                  <CardDescription>
                    Comerciais e KAMs responsáveis por esta loja
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-6 text-text-secondary">
                    <Users className="w-8 h-8 mx-auto mb-2 text-text-tertiary" />
                    <p className="text-sm">
                      Funcionalidade de atribuição de colaboradores em desenvolvimento
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}