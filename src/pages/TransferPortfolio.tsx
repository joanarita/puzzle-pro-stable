import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowRight, Users, Network, AlertTriangle, CheckCircle, UserX, Mail, Calendar, Eye } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Comercial {
  id: string;
  nome: string;
  email: string;
  estado: string;
  user_id: string;
}

interface MGMContact {
  id: string;
  nome: string;
  telefone: string;
  email?: string;
  estado: string;
  nivel_hierarquia?: number;
  created_at: string;
  comercial_id: string;
}

interface TransferResult {
  affected_contacts: number;
  affected_tasks: number;
}

export default function TransferPortfolio() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [comerciais, setComerciais] = useState<Comercial[]>([]);
  const [activeComerciais, setActiveComerciais] = useState<Comercial[]>([]);
  const [fromComercial, setFromComercial] = useState("");
  const [selectedComercialDetails, setSelectedComercialDetails] = useState<Comercial | null>(null);
  const [toComercial, setToComercial] = useState("");
  const [motivo, setMotivo] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [mgmContacts, setMgmContacts] = useState<MGMContact[]>([]);
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [transferMode, setTransferMode] = useState<'all' | 'selective'>('all');
  const [transferResult, setTransferResult] = useState<TransferResult | null>(null);
  const [includeSubNetworks, setIncludeSubNetworks] = useState(true);
  const [reassignTasks, setReassignTasks] = useState(true);

  // Fetch all comerciais (active and inactive)
  useEffect(() => {
    const fetchComerciais = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, nome, email, user_id, estado')
          .eq('role', 'comercial')
          .order('estado', { ascending: false })
          .order('nome');

        if (error) throw error;
        
        const comercialUsers: Comercial[] = data?.map(comercial => ({
          id: comercial.id,
          user_id: comercial.user_id || comercial.id,
          nome: comercial.nome || comercial.email,
          email: comercial.email,
          estado: comercial.estado
        })) || [];
        
        setComerciais(comercialUsers);
        setActiveComerciais(comercialUsers.filter(comercial => comercial.estado === 'ativo'));
      } catch (error) {
        console.error('Error fetching comerciais:', error);
        toast({
          title: "Erro",
          description: "Erro ao carregar lista de comerciais",
          variant: "destructive",
        });
      }
    };

    if (profile?.role === 'coordenacao') {
      fetchComerciais();
    }
  }, [profile, toast]);

  // Fetch MGM contacts when comercial is selected
  useEffect(() => {
    const fetchMGMContacts = async () => {
      if (!fromComercial) {
        setMgmContacts([]);
        setSelectedComercialDetails(null);
        return;
      }

      const selectedComercial = comerciais.find(comercial => comercial.id === fromComercial);
      if (!selectedComercial) return;

      setSelectedComercialDetails(selectedComercial);

      try {
        const { data: contacts, error } = await supabase
          .from('rede_mgm')
          .select('id, nome, telefone, email, estado, nivel_hierarquia, created_at, comercial_id')
          .eq('comercial_id', selectedComercial.user_id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setMgmContacts(contacts || []);
        setSelectedContacts(transferMode === 'all' ? (contacts || []).map(c => c.id) : []);
      } catch (error) {
        console.error('Error fetching MGM contacts:', error);
        toast({
          title: "Erro",
          description: "Erro ao carregar contactos MGM do comercial",
          variant: "destructive",
        });
      }
    };

    fetchMGMContacts();
  }, [fromComercial, comerciais, transferMode, toast]);

  // Toggle contact selection
  const toggleContactSelection = (contactId: string) => {
    setSelectedContacts(prev => 
      prev.includes(contactId) 
        ? prev.filter(id => id !== contactId)
        : [...prev, contactId]
    );
  };

  // Toggle all contacts selection
  const toggleAllContacts = (selected: boolean) => {
    setSelectedContacts(selected ? mgmContacts.map(c => c.id) : []);
  };

  // Handle transfer
  const handleTransfer = async () => {
    const targetComercialId = comerciais.find(comercial => comercial.id === toComercial)?.user_id;
    const sourceComercialId = selectedComercialDetails?.user_id;
    
    if (!sourceComercialId || !targetComercialId) {
      toast({
        title: "Erro",
        description: "Selecione comercial de origem e destino",
        variant: "destructive",
      });
      return;
    }

    if (sourceComercialId === targetComercialId) {
      toast({
        title: "Erro",
        description: "Comercial de origem e destino devem ser diferentes",
        variant: "destructive",
      });
      return;
    }

    if (transferMode === 'selective' && selectedContacts.length === 0) {
      toast({
        title: "Erro",
        description: "Selecione pelo menos um contacto para transferir",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);
      
      if (transferMode === 'all') {
        // Transfer all MGM network using existing function
        const rootContacts = mgmContacts.filter(c => !c.nivel_hierarquia || c.nivel_hierarquia === 1);
        
        for (const rootContact of rootContacts) {
          const { data, error } = await supabase.rpc('transfer_mgm_subtree', {
            root_contact_id: rootContact.id,
            new_owner_user_id: targetComercialId
          });

          if (error) throw error;
        }

        setTransferResult({
          affected_contacts: mgmContacts.length,
          affected_tasks: 0 // Will be filled by the function
        });
      } else {
        // Selective transfer - transfer individual contacts
        for (const contactId of selectedContacts) {
          const { data, error } = await supabase.rpc('transfer_mgm_subtree', {
            root_contact_id: contactId,
            new_owner_user_id: targetComercialId
          });

          if (error) throw error;
        }

        setTransferResult({
          affected_contacts: selectedContacts.length,
          affected_tasks: 0
        });
      }

      toast({
        title: "Sucesso",
        description: "Transferência de rede MGM realizada com sucesso",
      });

      // Reset form
      setFromComercial("");
      setToComercial("");
      setMotivo("");
      setMgmContacts([]);
      setSelectedContacts([]);

    } catch (error: any) {
      console.error('Error transferring MGM network:', error);
      toast({
        title: "Erro",
        description: error.message || "Erro na transferência",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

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
    <div className="space-y-6">
      {/* Transfer Mode Selection */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card 
          className={`cursor-pointer transition-all ${transferMode === 'all' ? 'border-purple-500 bg-purple-50' : 'border-border'}`}
          onClick={() => setTransferMode('all')}
        >
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className={`w-4 h-4 rounded-full border-2 ${transferMode === 'all' ? 'bg-purple-500 border-purple-500' : 'border-gray-300'}`} />
              <span className="font-medium">Transferência Completa</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Transferir toda a rede MGM do comercial
            </p>
          </CardContent>
        </Card>

        <Card 
          className={`cursor-pointer transition-all ${transferMode === 'selective' ? 'border-purple-500 bg-purple-50' : 'border-border'}`}
          onClick={() => setTransferMode('selective')}
        >
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className={`w-4 h-4 rounded-full border-2 ${transferMode === 'selective' ? 'bg-purple-500 border-purple-500' : 'border-gray-300'}`} />
              <span className="font-medium">Transferência Seletiva</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Escolher contactos específicos para transferir
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Comercial Selection */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserX className="h-5 w-5 text-red-500" />
              Comercial de Origem
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fromComercial">Selecione o comercial *</Label>
              <Select value={fromComercial} onValueChange={setFromComercial}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolha o comercial..." />
                </SelectTrigger>
                <SelectContent>
                  {comerciais.map((comercial) => (
                    <SelectItem key={comercial.id} value={comercial.id}>
                      <div className="flex items-center gap-2">
                        {comercial.nome} ({comercial.email})
                        <Badge variant={comercial.estado === 'ativo' ? 'default' : 'secondary'}>
                          {comercial.estado}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedComercialDetails && (
              <div className="p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant={selectedComercialDetails.estado === 'ativo' ? 'default' : 'destructive'}>
                    {selectedComercialDetails.estado}
                  </Badge>
                </div>
                <p className="text-sm font-medium">{selectedComercialDetails.nome}</p>
                <p className="text-sm text-muted-foreground">{selectedComercialDetails.email}</p>
                <p className="text-sm text-purple-600 mt-2">
                  📱 {mgmContacts.length} contactos MGM
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-green-500" />
              Comercial de Destino
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="toComercial">Selecione o comercial ativo *</Label>
              <Select value={toComercial} onValueChange={setToComercial}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolha o comercial de destino..." />
                </SelectTrigger>
                <SelectContent>
                  {activeComerciais.filter(comercial => comercial.id !== fromComercial).map((comercial) => (
                    <SelectItem key={comercial.id} value={comercial.id}>
                      {comercial.nome} ({comercial.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="motivo">Motivo (Opcional)</Label>
              <Textarea
                id="motivo"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Ex: Saída da empresa, redistribuição..."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="includeSubNetworks"
                  checked={includeSubNetworks}
                  onCheckedChange={(checked) => setIncludeSubNetworks(checked === true)}
                />
                <Label htmlFor="includeSubNetworks" className="text-sm">
                  Incluir sub-redes (contactos herdados)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="reassignTasks"
                  checked={reassignTasks}
                  onCheckedChange={(checked) => setReassignTasks(checked === true)}
                />
                <Label htmlFor="reassignTasks" className="text-sm">
                  Reatribuir tarefas em aberto
                </Label>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* MGM Contacts List - Only for selective mode */}
      {transferMode === 'selective' && fromComercial && mgmContacts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Network className="h-5 w-5 text-purple-500" />
                Contactos MGM
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleAllContacts(true)}
                >
                  Seleccionar Tudo
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleAllContacts(false)}
                >
                  Deseleccionar Tudo
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {mgmContacts.map((contact) => (
                <div
                  key={contact.id}
                  className="flex items-center space-x-3 p-2 border rounded hover:bg-muted"
                >
                  <Checkbox
                    checked={selectedContacts.includes(contact.id)}
                    onCheckedChange={() => toggleContactSelection(contact.id)}
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{contact.nome}</span>
                      <Badge variant="outline">{contact.estado}</Badge>
                      {contact.nivel_hierarquia && (
                        <Badge variant="secondary">Nível {contact.nivel_hierarquia}</Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      📞 {contact.telefone}
                      {contact.email && <span> • ✉️ {contact.email}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 p-3 bg-muted rounded">
              <p className="text-sm font-medium">
                {selectedContacts.length} de {mgmContacts.length} contactos selecionados
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Transfer Button */}
      <div className="flex justify-center">
        <Button 
          onClick={handleTransfer}
          disabled={!fromComercial || !toComercial || isLoading || (transferMode === 'selective' && selectedContacts.length === 0)}
          size="lg"
          className="px-8"
        >
          {isLoading ? (
            "Transferindo..."
          ) : (
            <>
              <ArrowRight className="w-4 h-4 mr-2" />
              Confirmar Transferência
            </>
          )}
        </Button>
      </div>

      {/* Transfer Result */}
      {transferResult && (
        <Card className="border-green-500 bg-green-50">
          <CardContent className="p-6 text-center">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-green-700 mb-2">
              Transferência Concluída com Sucesso!
            </h3>
            <div className="space-y-1 text-sm text-green-600">
              <p>📱 {transferResult.affected_contacts} contactos transferidos</p>
              <p>📋 {transferResult.affected_tasks} tarefas reatribuídas</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Help Section */}
      <Card className="border-blue-500/30 bg-blue-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-600">
            <Eye className="h-5 w-5" />
            Como Funciona
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p><strong>Transferência Completa:</strong> Move toda a rede MGM do comercial, incluindo sub-redes e tarefas.</p>
          <p><strong>Transferência Seletiva:</strong> Permite escolher contactos específicos para transferir.</p>
          <p><strong>Sub-redes:</strong> Contactos descendentes na hierarquia MGM também são transferidos automaticamente.</p>
          <p><strong>Tarefas:</strong> Tarefas pendentes relacionadas aos contactos são reatribuídas ao novo comercial.</p>
        </CardContent>
      </Card>
    </div>
  );
}