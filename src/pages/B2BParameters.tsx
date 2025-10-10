import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import B2BParametersManagement from '@/components/direction/B2BParametersManagement';
import B2BParametersHistory from '@/components/direction/B2BParametersHistory';

export default function B2BParameters() {
  return (
    <div className="container mx-auto p-6">
      <Tabs defaultValue="parameters" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="parameters">Parâmetros</TabsTrigger>
          <TabsTrigger value="history">Histórico</TabsTrigger>
        </TabsList>
        
        <TabsContent value="parameters">
          <B2BParametersManagement />
        </TabsContent>
        
        <TabsContent value="history">
          <B2BParametersHistory />
        </TabsContent>
      </Tabs>
    </div>
  );
}