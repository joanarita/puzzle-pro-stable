import { useState } from "react";
import { Plus, Users, History, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UsersList } from "@/components/access-management/UsersList";
import { CreateUserDialog } from "@/components/access-management/CreateUserDialog";
import { AccessLogsList } from "@/components/access-management/AccessLogsList";

export default function AccessManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: 'hsl(var(--background))' }}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ 
              background: 'var(--gradient-primary)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Gestão de Acessos
            </h1>
            <p className="mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
              Controlo total sobre utilizadores e permissões ✨
            </p>
          </div>
          <Button 
            onClick={() => setShowCreateDialog(true)}
            className="transition-all duration-300"
            style={{ 
              background: 'var(--gradient-primary)',
              boxShadow: 'var(--shadow-glow)'
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Novo Utilizador
          </Button>
        </div>

        {/* Search */}
        <Card className="transition-all duration-300" style={{ 
          backgroundColor: 'hsl(var(--card))', 
          borderColor: 'hsl(var(--border))',
          boxShadow: 'var(--shadow-card)'
        }}>
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4" style={{ color: 'hsl(var(--muted-foreground))' }} />
              <Input
                placeholder="Pesquisar utilizadores..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Main Content */}
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Utilizadores
            </TabsTrigger>
            <TabsTrigger value="logs" className="flex items-center gap-2">
              <History className="w-4 h-4" />
              Histórico
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-6">
            <Card className="shadow-card hover:shadow-card-hover transition-all duration-300">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  Lista de Utilizadores
                </CardTitle>
                <CardDescription>
                  Gerir permissões e acessos dos exploradores Puzzle Pro
                </CardDescription>
              </CardHeader>
              <CardContent>
                <UsersList 
                  searchTerm={searchTerm} 
                  onSelectUser={setSelectedUserId}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="logs" className="space-y-6">
            <Card className="shadow-card hover:shadow-card-hover transition-all duration-300">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="w-5 h-5 text-primary" />
                  Histórico de Acessos
                </CardTitle>
                <CardDescription>
                  Monitorização de entradas e atividade dos utilizadores
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AccessLogsList selectedUserId={selectedUserId} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <CreateUserDialog 
        open={showCreateDialog} 
        onOpenChange={setShowCreateDialog}
      />
    </div>
  );
}