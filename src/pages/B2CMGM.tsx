import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutDashboard, FileText, Users } from "lucide-react";
import { VisaoGeralB2C } from "@/components/b2c-mgm/VisaoGeralB2C";
import { RegistoDiarioForm } from "@/components/b2c-mgm/RegistoDiarioForm";
import { ContactsPanel } from "@/components/b2c-mgm/ContactsPanel";

export default function B2CMGM() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <LayoutDashboard className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Registos Comerciais</h1>
            <p className="text-muted-foreground">
              Gestão rápida e produtiva da tua atividade diária
            </p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="visao-geral" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="visao-geral" className="flex items-center gap-2">
              <LayoutDashboard className="h-4 w-4" />
              <span>Visão Geral</span>
            </TabsTrigger>
            <TabsTrigger value="contactos" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>Contactos</span>
            </TabsTrigger>
            <TabsTrigger value="registo" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <span>Registo Diário</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="visao-geral">
            <VisaoGeralB2C />
          </TabsContent>

          <TabsContent value="contactos">
            <ContactsPanel />
          </TabsContent>

          <TabsContent value="registo">
            <RegistoDiarioForm />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
