import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowRightLeft, Building2, Network, AlertTriangle, Info } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ActivityTransferManagement } from '@/components/coordination/ActivityTransferManagement';
import TransferMGMModule from '@/components/mgm/TransferMGMModule';

export default function TransferenciasCarteira() {
  const { profile } = useAuth();

  // Access control
  if (profile?.role !== 'coordenacao') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5">
        <div className="container mx-auto p-6">
          <Alert className="border-red-500 bg-red-50">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Acesso negado. Esta funcionalidade é exclusiva para Coordenação.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5">
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent flex items-center justify-center gap-3">
            <ArrowRightLeft className="h-8 w-8 text-primary" />
            Transferências de Carteira
          </h1>
          <p className="text-muted-foreground mt-2">
            Gestão unificada de transferências entre KAMs e Comerciais
          </p>
        </div>

        {/* How it Works */}
        <Card className="border-blue-500/30 bg-blue-500/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-600">
              <Info className="h-5 w-5" />
              Como Funciona
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p><strong>Transferência B2B:</strong> Move parceiros e contratos entre KAMs. Ideal para redistribuições de carteira ou saídas de colaboradores.</p>
            <p><strong>Transferência Rede MGM:</strong> Move redes de contactos MGM entre comerciais, mantendo a hierarquia de herdabilidade.</p>
            <div className="flex items-center gap-2 mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <span className="text-yellow-700">⚠️ Confirmação obrigatória antes de executar qualquer transferência</span>
            </div>
          </CardContent>
        </Card>

        {/* Transfer Tabs */}
        <Tabs defaultValue="b2b" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-muted border border-border">
            <TabsTrigger 
              value="b2b" 
              className="text-muted-foreground data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-600 flex items-center gap-2"
            >
              <Building2 className="h-4 w-4" />
              Transferência B2B
            </TabsTrigger>
            <TabsTrigger 
              value="mgm" 
              className="text-muted-foreground data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-600 flex items-center gap-2"
            >
              <Network className="h-4 w-4" />
              Transferência Rede MGM
            </TabsTrigger>
          </TabsList>

          <TabsContent value="b2b" className="space-y-4 mt-6">
            <Card className="border-blue-500/30 bg-blue-500/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-blue-600">
                  <Building2 className="h-5 w-5" />
                  Transferência B2B - Parceiros e Contratos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Transfere parceiros e contratos B2B entre KAMs. Mantém histórico completo de todas as transferências.
                </p>
                <ActivityTransferManagement />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="mgm" className="space-y-4 mt-6">
            <Card className="border-purple-500/30 bg-purple-500/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-purple-600">
                  <Network className="h-5 w-5" />
                  Transferência Rede MGM - Contactos B2C
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Transfere redes de contactos MGM entre comerciais e KAMs, preservando hierarquia e sub-redes.
                </p>
                <TransferMGMModule />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}