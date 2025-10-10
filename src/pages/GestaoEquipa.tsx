import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, FileCheck, UserCheck, AlertTriangle } from "lucide-react";
import { GestaoRegistos } from "@/components/coordenacao/GestaoRegistos";
import { GestaoSubstituicoes } from "@/components/coordenacao/GestaoSubstituicoes";
import { AlertasCoord } from "@/components/coordenacao/AlertasCoord";

export default function GestaoEquipa() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Users className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Gestão da Equipa</h1>
            <p className="text-muted-foreground">Coordenação e Gestão de Equipas Comerciais</p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="registos" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="registos" className="flex items-center gap-2">
              <FileCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Registos Diários</span>
            </TabsTrigger>
            <TabsTrigger value="substituicoes" className="flex items-center gap-2">
              <UserCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Substituições</span>
            </TabsTrigger>
            <TabsTrigger value="alertas" className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              <span className="hidden sm:inline">Alertas</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="registos">
            <GestaoRegistos />
          </TabsContent>

          <TabsContent value="substituicoes">
            <GestaoSubstituicoes />
          </TabsContent>

          <TabsContent value="alertas">
            <AlertasCoord />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
