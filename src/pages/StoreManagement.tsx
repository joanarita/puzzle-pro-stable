import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Filter, Store, Users, Target, TrendingUp } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { StoresList } from '@/components/store-management/StoresList';
import { CreateStoreDialog } from '@/components/store-management/CreateStoreDialog';
import { EditStoreDialog } from '@/components/store-management/EditStoreDialog';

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

export default function StoreManagement() {
  const [stores, setStores] = useState<Store[]>([]);
  const [filteredStores, setFilteredStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ativa' | 'inativa'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'production'>('name');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);

  const { profile } = useAuth();
  const { toast } = useToast();

  const canCreateStores = profile?.role === 'direcao';

  useEffect(() => {
    fetchStores();
  }, []);

  useEffect(() => {
    filterAndSortStores();
  }, [stores, searchTerm, statusFilter, sortBy]);

  const fetchStores = async () => {
    try {
      const { data, error } = await supabase
        .from('lojas')
        .select('*')
        .order('nome');

      if (error) {
        console.error('Error fetching stores:', error);
        toast({
          variant: "destructive",
          title: "Erro ao carregar lojas",
          description: "Não foi possível carregar a lista de lojas.",
        });
        return;
      }

      setStores(data || []);
    } catch (error) {
      console.error('Error fetching stores:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortStores = () => {
    let filtered = stores.filter(store => {
      const matchesSearch = store.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           store.localizacao.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || store.estado === statusFilter;
      return matchesSearch && matchesStatus;
    });

    // Sort stores
    filtered.sort((a, b) => {
      if (sortBy === 'name') {
        return a.nome.localeCompare(b.nome);
      } else {
        return b.producao_atual - a.producao_atual;
      }
    });

    setFilteredStores(filtered);
  };

  const handleStoreCreated = () => {
    fetchStores();
    setCreateDialogOpen(false);
    toast({
      title: "Nova loja Puzzle Pro pronta para crescer ✨",
      description: "A loja foi criada com sucesso!",
    });
  };

  const handleStoreUpdated = () => {
    fetchStores();
    setEditDialogOpen(false);
    setSelectedStore(null);
    toast({
      title: "Loja atualizada com sucesso! 🧩",
      description: "As alterações foram guardadas.",
    });
  };

  const handleEditStore = (store: Store) => {
    setSelectedStore(store);
    setEditDialogOpen(true);
  };

  const handleDeleteStore = async (storeId: string) => {
    try {
      const { error } = await supabase.rpc('delete_loja', {
        loja_id: storeId
      });

      if (error) {
        console.error('Error deleting store:', error);
        toast({
          variant: "destructive",
          title: "Erro ao eliminar loja",
          description: error.message || "Não foi possível eliminar a loja.",
        });
        return;
      }

      // Refresh stores list
      await fetchStores();
      
      toast({
        title: "Loja eliminada com sucesso! 🧩",
        description: "A loja foi removida permanentemente.",
      });
    } catch (error) {
      console.error('Error deleting store:', error);
      toast({
        variant: "destructive",
        title: "Erro ao eliminar loja",
        description: "Ocorreu um erro inesperado.",
      });
    }
  };

  const getStoreStats = () => {
    const activeStores = stores.filter(s => s.estado === 'ativa').length;
    const totalProduction = stores.reduce((sum, s) => sum + s.producao_atual, 0);
    const totalTargets = stores.reduce((sum, s) => sum + s.meta_mensal, 0);
    const overallProgress = totalTargets > 0 ? Math.round((totalProduction / totalTargets) * 100) : 0;

    return { activeStores, totalProduction, totalTargets, overallProgress };
  };

  const stats = getStoreStats();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Store className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Carregando lojas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6" style={{ backgroundColor: 'hsl(var(--background))' }}>
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>Gestão de Lojas</h1>
          <p style={{ color: 'hsl(var(--muted-foreground))' }}>
            Gerir a rede de lojas Puzzle Pro com encanto ✨
          </p>
        </div>
        
        {canCreateStores && (
          <Button 
            onClick={() => setCreateDialogOpen(true)}
            className="text-white shadow-glow hover:shadow-elegant transition-all duration-300"
            style={{ background: 'var(--gradient-primary)' }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Loja
          </Button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/50 dark:to-blue-900/50 border-blue-200 dark:border-blue-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Lojas Ativas</CardTitle>
            <Store className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
              {stats.activeStores}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/50 dark:to-green-900/50 border-green-200 dark:border-green-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Produção Total</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-700 dark:text-green-300">
              {stats.totalProduction}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/50 dark:to-purple-900/50 border-purple-200 dark:border-purple-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meta Total</CardTitle>
            <Target className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-700 dark:text-purple-300">
              {stats.totalTargets}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/50 dark:to-amber-900/50 border-amber-200 dark:border-amber-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Progresso Geral</CardTitle>
            <Users className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">
              {stats.overallProgress}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Pesquisar por nome ou localização..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="ativa">Ativas</SelectItem>
                <SelectItem value="inativa">Inativas</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Nome</SelectItem>
                <SelectItem value="production">Produção</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Stores List */}
      <StoresList 
        stores={filteredStores}
        onEditStore={handleEditStore}
        onDeleteStore={handleDeleteStore}
        userRole={profile?.role}
      />

      {/* Dialogs */}
      <CreateStoreDialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        onStoreCreated={handleStoreCreated}
      />

      <EditStoreDialog
        open={editDialogOpen}
        onClose={() => {
          setEditDialogOpen(false);
          setSelectedStore(null);
        }}
        store={selectedStore}
        onStoreUpdated={handleStoreUpdated}
        userRole={profile?.role}
      />
    </div>
  );
}