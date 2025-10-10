import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMGMCoordination } from '@/hooks/useMGMCoordination';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import MGMValidationPanel from './MGMValidationPanel';
import { CoordinationMGMPanel } from './CoordinationMGMPanel';
import { 
  Users, TrendingUp, CheckCircle2, Clock, AlertCircle, Trophy, 
  BarChart3, RefreshCw, Target, Store
} from 'lucide-react';

export default function MGMCoordinationDashboard() {
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const { storeStats, ranking, pendingContacts, stores, loading, validateContact, refresh } = useMGMCoordination(selectedStore);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold" style={{
            background: 'var(--gradient-primary)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Gestão Rede MGM - Coordenação Global
          </h2>
          <p className="mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
            Visão consolidada de todas as lojas e comerciais
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5" style={{ color: 'hsl(var(--muted-foreground))' }} />
            <Select value={selectedStore} onValueChange={setSelectedStore}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filtrar por loja" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Lojas</SelectItem>
                {stores.map((store) => (
                  <SelectItem key={store.id} value={store.id}>
                    {store.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" onClick={refresh}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </div>

      {/* KPIs */}
      {storeStats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
                Total Contactos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
                {storeStats.total_contactos}
              </div>
              <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                +{storeStats.novos_ultimos_7_dias} nos últimos 7 dias
              </p>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                Taxa Conversão
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>
                {storeStats.taxa_conversao}%
              </div>
              <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                {storeStats.convertidos} convertidos
              </p>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="w-4 h-4" style={{ color: 'hsl(var(--warning))' }} />
                Pendentes Validação
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" style={{ color: 'hsl(var(--warning))' }}>
                {storeStats.pendentes_validacao}
              </div>
              <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Aguardam aprovação
              </p>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500" />
                Redes Inativas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-500">
                {storeStats.redes_inativas}
              </div>
              <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Sem ação há +30 dias
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="disciplina" className="w-full">
        <TabsList className="grid w-full grid-cols-4 max-w-3xl">
          <TabsTrigger value="disciplina">
            <Target className="w-4 h-4 mr-2" />
            Disciplina Diária
          </TabsTrigger>
          <TabsTrigger value="validacao">
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Validação ({pendingContacts.length})
          </TabsTrigger>
          <TabsTrigger value="ranking">
            <Trophy className="w-4 h-4 mr-2" />
            Ranking ({ranking.length})
          </TabsTrigger>
          <TabsTrigger value="alertas">
            <AlertCircle className="w-4 h-4 mr-2" />
            Alertas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="disciplina" className="mt-6">
          <CoordinationMGMPanel selectedStoreId={selectedStore} />
        </TabsContent>

        <TabsContent value="validacao" className="mt-6">
          <MGMValidationPanel
            pendingContacts={pendingContacts}
            onValidate={validateContact}
          />
        </TabsContent>

        <TabsContent value="ranking" className="mt-6">
          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle style={{ color: 'hsl(var(--foreground))' }}>
                    Ranking Global de Comerciais
                  </CardTitle>
                  <p className="text-sm mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    {selectedStore === 'all' ? 'Todas as lojas' : stores.find(s => s.id === selectedStore)?.nome}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Comercial</TableHead>
                    <TableHead>Loja</TableHead>
                    <TableHead>Total Contactos</TableHead>
                    <TableHead>Convertidos</TableHead>
                    <TableHead>Taxa Conversão</TableHead>
                    <TableHead>Ramificações</TableHead>
                    <TableHead>Tarefas Concluídas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ranking.map((comercial, index) => (
                    <TableRow key={comercial.user_id}>
                      <TableCell>
                        {index === 0 && <Trophy className="w-5 h-5 text-yellow-500 inline mr-2" />}
                        {index === 1 && <Trophy className="w-5 h-5 text-text-tertiary inline mr-2" />}
                        {index === 2 && <Trophy className="w-5 h-5 text-orange-400 inline mr-2" />}
                        {index + 1}
                      </TableCell>
                      <TableCell className="font-medium" style={{ color: 'hsl(var(--foreground))' }}>
                        {comercial.nome}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {comercial.loja_nome}
                        </Badge>
                      </TableCell>
                      <TableCell>{comercial.total_contactos}</TableCell>
                      <TableCell>{comercial.convertidos}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={comercial.taxa_conversao >= 50 ? 'default' : 'secondary'}
                          style={comercial.taxa_conversao >= 50 ? { background: 'var(--gradient-primary)' } : {}}
                        >
                          {comercial.taxa_conversao}%
                        </Badge>
                      </TableCell>
                      <TableCell>{comercial.ramificacoes}</TableCell>
                      <TableCell>{comercial.tarefas_concluidas}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alertas" className="mt-6">
          <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
            <CardHeader>
              <CardTitle style={{ color: 'hsl(var(--foreground))' }}>Alertas Inteligentes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {storeStats && storeStats.redes_inativas > 0 && (
                <div className="p-4 rounded-lg border-l-4" style={{ 
                  backgroundColor: 'hsl(var(--muted))',
                  borderLeftColor: 'hsl(var(--destructive))'
                }}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertCircle className="w-5 h-5 text-red-500" />
                        <span className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>
                          Redes Inativas Detectadas
                        </span>
                      </div>
                      <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                        {storeStats.redes_inativas} contacto(s) sem atividade há mais de 30 dias
                      </p>
                    </div>
                    <Badge variant="destructive">Urgente</Badge>
                  </div>
                </div>
              )}

              {storeStats && storeStats.tarefas_expiradas > 0 && (
                <div className="p-4 rounded-lg border-l-4" style={{ 
                  backgroundColor: 'hsl(var(--muted))',
                  borderLeftColor: 'hsl(var(--warning))'
                }}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Clock className="w-5 h-5" style={{ color: 'hsl(var(--warning))' }} />
                        <span className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>
                          Tarefas Expiradas
                        </span>
                      </div>
                      <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                        {storeStats.tarefas_expiradas} tarefa(s) MGM expiraram sem conclusão
                      </p>
                    </div>
                    <Badge style={{ backgroundColor: 'hsl(var(--warning))' }}>Atenção</Badge>
                  </div>
                </div>
              )}

              {storeStats && storeStats.pendentes_validacao > 3 && (
                <div className="p-4 rounded-lg border-l-4" style={{ 
                  backgroundColor: 'hsl(var(--muted))',
                  borderLeftColor: 'hsl(var(--primary))'
                }}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Target className="w-5 h-5" style={{ color: 'hsl(var(--primary))' }} />
                        <span className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>
                          Validações Pendentes
                        </span>
                      </div>
                      <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                        {storeStats.pendentes_validacao} contacto(s) aguardam validação
                      </p>
                    </div>
                    <Badge variant="secondary">Normal</Badge>
                  </div>
                </div>
              )}

              {(!storeStats || (storeStats.redes_inativas === 0 && storeStats.tarefas_expiradas === 0 && storeStats.pendentes_validacao <= 3)) && (
                <div className="text-center py-12">
                  <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'hsl(var(--success))' }} />
                  <p className="text-lg font-medium" style={{ color: 'hsl(var(--foreground))' }}>
                    Tudo sob controle! 🎉
                  </p>
                  <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    Não há alertas críticos no momento
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}