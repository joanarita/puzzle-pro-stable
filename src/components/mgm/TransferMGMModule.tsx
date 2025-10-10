import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowRight, 
  Users, 
  Network, 
  AlertTriangle, 
  CheckCircle, 
  UserX, 
  Eye, 
  Info,
  Phone,
  Mail,
  Calendar
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Comercial {
  id: string;
  nome: string;
  email: string;
  estado: string;
  user_id: string;
  role: string;
}

interface MGMContact {
  id: string;
  nome: string;
  telefone: string;
  email?: string;
  estado: string;
  nivel_hierarquia: number;
  created_at: string;
  comercial_id: string;
  pai_contacto_id?: string;
}

interface TransferResult {
  affected_contacts: number;
  affected_tasks: number;
  transfer_log_id: string;
  tipo: string;
}

interface TransferLog {
  id: string;
  comercial_origem: string;
  comercial_destino: string;
  tipo: string;
  motivo?: string;
  contactos_transferidos: number;
  tarefas_transferidas: number;
  created_at: string;
  origem_profile?: { nome: string };
  destino_profile?: { nome: string };
}

export default function TransferMGMModule() {
  const { profile } = useAuth();
  const { toast } = useToast();
  
  // State for transfer form
  const [comerciais, setComerciais] = useState<Comercial[]>([]);
  const [activeComerciais, setActiveComerciais] = useState<Comercial[]>([]);
  const [fromComercial, setFromComercial] = useState("");
  const [selectedComercialDetails, setSelectedComercialDetails] = useState<Comercial | null>(null);
  const [toComercial, setToComercial] = useState("");
  const [motivo, setMotivo] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [mgmContacts, setMgmContacts] = useState<MGMContact[]>([]);
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [transferMode, setTransferMode] = useState<'completa' | 'seletiva'>('completa');
  const [transferResult, setTransferResult] = useState<TransferResult | null>(null);
  
  // State for transfer logs
  const [transferLogs, setTransferLogs] = useState<TransferLog[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  // Fetch all comerciais and KAMs
  useEffect(() => {
    const fetchComerciais = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, nome, email, user_id, estado, role')
          .in('role', ['comercial', 'kam'])
          .order('estado', { ascending: false })
          .order('nome');

        if (error) throw error;
        
        const comercialUsers: Comercial[] = data?.map(comercial => ({
          id: comercial.id,
          user_id: comercial.user_id || comercial.id,
          nome: comercial.nome || comercial.email,
          email: comercial.email,
          estado: comercial.estado,
          role: comercial.role
        })) || [];
        
        setComerciais(comercialUsers);
        setActiveComerciais(comercialUsers.filter(comercial => comercial.estado === 'ativo'));
      } catch (error) {
        console.error('Error fetching comerciais:', error);
        toast({
          title: "Erro",
          description: "Erro ao carregar lista de comerciais/KAMs",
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
          .select('id, nome, telefone, email, estado, nivel_hierarquia, created_at, comercial_id, pai_contacto_id')
          .eq('comercial_id', selectedComercial.user_id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setMgmContacts(contacts || []);
        setSelectedContacts([]);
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
  }, [fromComercial, comerciais, toast]);

  // Fetch transfer logs
  const fetchTransferLogs = async () => {
    if (!profile?.user_id || profile.role !== 'coordenacao') return;

    setIsLoadingLogs(true);
    try {
      const { data: logs, error } = await supabase
        .from('transferencias_mgm')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      // Fetch profile names for origin and destination
      if (logs && logs.length > 0) {
        const userIds = [...new Set([
          ...logs.map(log => log.comercial_origem),
          ...logs.map(log => log.comercial_destino)
        ])];

        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, nome')
          .in('user_id', userIds);

        const profilesMap = (profiles || []).reduce((acc, p) => {
          acc[p.user_id] = p;
          return acc;
        }, {} as Record<string, { nome: string }>);

        const enrichedLogs = logs.map(log => ({
          ...log,
          origem_profile: profilesMap[log.comercial_origem],
          destino_profile: profilesMap[log.comercial_destino]
        }));

        setTransferLogs(enrichedLogs as TransferLog[]);
      } else {
        setTransferLogs([]);
      }
    } catch (error) {
      console.error('Error fetching transfer logs:', error);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchTransferLogs();
  }, [profile]);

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

    if (transferMode === 'seletiva' && selectedContacts.length === 0) {
      toast({
        title: "Erro",
        description: "Selecione pelo menos um contacto para transferir",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);
      
      const { data, error } = await supabase.rpc('transfer_mgm_network_enhanced', {
        p_comercial_origem: sourceComercialId,
        p_comercial_destino: targetComercialId,
        p_contactos_ids: transferMode === 'seletiva' ? selectedContacts : null,
        p_tipo: transferMode,
        p_motivo: motivo || null
      });

      if (error) throw error;

      setTransferResult(data as any as TransferResult);

      toast({
        title: "Sucesso",
        description: `Transferência ${transferMode} de rede MGM realizada com sucesso`,
      });

      // Reset form
      setFromComercial("");
      setToComercial("");
      setMotivo("");
      setMgmContacts([]);
      setSelectedContacts([]);
      
      // Refresh logs
      await fetchTransferLogs();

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
      <Alert className="border-red-500 bg-red-50">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          Acesso negado. Esta funcionalidade é exclusiva para Coordenação.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Help Section */}
      <Alert className="border-purple-500/30 bg-purple-500/5">
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Use esta função para redistribuir redes MGM</strong> de um Comercial/KAM que saiu ou mudou de carteira. 
          A transferência preserva toda a estrutura hierárquica e herdabilidade dos contactos.
        </AlertDescription>
      </Alert>

      <Tabs defaultValue="transfer" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="transfer">Nova Transferência</TabsTrigger>
          <TabsTrigger value="logs">Histórico de Transferências</TabsTrigger>
        </TabsList>

        <TabsContent value="transfer" className="space-y-6">
          {/* Transfer Mode Selection */}
          <div className="grid md:grid-cols-2 gap-4">
            <Card 
              className={`cursor-pointer transition-all ${transferMode === 'completa' ? 'border-purple-500 bg-purple-50' : 'border-border'}`}
              onClick={() => setTransferMode('completa')}
            >
              <CardContent className="p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <div className={`w-4 h-4 rounded-full border-2 ${transferMode === 'completa' ? 'bg-purple-500 border-purple-500' : 'border-gray-300'}`} />
                  <span className="font-medium">Transferência Completa</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Transferir toda a rede MGM do comercial (todos os contactos e sub-pirâmides)
                </p>
              </CardContent>
            </Card>

            <Card 
              className={`cursor-pointer transition-all ${transferMode === 'seletiva' ? 'border-purple-500 bg-purple-50' : 'border-border'}`}
              onClick={() => setTransferMode('seletiva')}
            >
              <CardContent className="p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <div className={`w-4 h-4 rounded-full border-2 ${transferMode === 'seletiva' ? 'bg-purple-500 border-purple-500' : 'border-gray-300'}`} />
                  <span className="font-medium">Transferência Seletiva</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Escolher contactos específicos para transferir (mantém sub-pirâmides)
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
                  Comercial/KAM de Origem
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fromComercial">Selecione o comercial/KAM *</Label>
                  <Select value={fromComercial} onValueChange={setFromComercial}>
                    <SelectTrigger>
                      <SelectValue placeholder="Escolha o comercial/KAM..." />
                    </SelectTrigger>
                    <SelectContent>
                      {comerciais.map((comercial) => (
                        <SelectItem key={comercial.id} value={comercial.id}>
                          <div className="flex items-center gap-2">
                            {comercial.nome} ({comercial.email})
                            <Badge variant={comercial.estado === 'ativo' ? 'default' : 'secondary'}>
                              {comercial.estado}
                            </Badge>
                            <Badge variant="outline">{comercial.role}</Badge>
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
                      <Badge variant="outline">{selectedComercialDetails.role}</Badge>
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
                  Comercial/KAM de Destino
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="toComercial">Selecione o comercial/KAM ativo *</Label>
                  <Select value={toComercial} onValueChange={setToComercial}>
                    <SelectTrigger>
                      <SelectValue placeholder="Escolha o comercial/KAM de destino..." />
                    </SelectTrigger>
                    <SelectContent>
                      {activeComerciais.filter(comercial => comercial.id !== fromComercial).map((comercial) => (
                        <SelectItem key={comercial.id} value={comercial.id}>
                          <div className="flex items-center gap-2">
                            {comercial.nome} ({comercial.email})
                            <Badge variant="outline">{comercial.role}</Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="motivo">Motivo da Transferência (Opcional)</Label>
                  <Textarea
                    id="motivo"
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    placeholder="Ex: Saída da empresa, redistribuição, mudança de carteira..."
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* MGM Contacts List - Only for selective mode */}
          {transferMode === 'seletiva' && fromComercial && mgmContacts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Network className="h-5 w-5 text-purple-500" />
                    Contactos MGM Disponíveis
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
                      className="flex items-center space-x-3 p-3 border rounded hover:bg-muted transition-colors"
                    >
                      <Checkbox
                        checked={selectedContacts.includes(contact.id)}
                        onCheckedChange={() => toggleContactSelection(contact.id)}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{contact.nome}</span>
                          <Badge variant="outline">{contact.estado}</Badge>
                          <Badge variant="secondary">Nível {contact.nivel_hierarquia}</Badge>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-1">
                          <div className="flex items-center gap-2">
                            <Phone className="w-3 h-3" />
                            <span>{contact.telefone}</span>
                            {contact.email && (
                              <>
                                <Mail className="w-3 h-3 ml-2" />
                                <span>{contact.email}</span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3 h-3" />
                            <span>Criado em {new Date(contact.created_at).toLocaleDateString('pt-PT')}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 bg-muted rounded">
                  <p className="text-sm font-medium">
                    {selectedContacts.length} de {mgmContacts.length} contactos selecionados
                  </p>
                  {transferMode === 'seletiva' && selectedContacts.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      ⚠️ As sub-pirâmides dos contactos selecionados também serão transferidas automaticamente
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Confirmation and Transfer Button */}
          <Alert className="border-yellow-500 bg-yellow-50">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Confirmação obrigatória:</strong> Esta ação é irreversível. 
              {transferMode === 'completa' 
                ? ' Todos os contactos MGM e suas sub-pirâmides serão transferidos.'
                : ' Os contactos selecionados e suas sub-pirâmides serão transferidos.'
              }
            </AlertDescription>
          </Alert>

          <div className="flex justify-center">
            <Button 
              onClick={handleTransfer}
              disabled={!fromComercial || !toComercial || isLoading || (transferMode === 'seletiva' && selectedContacts.length === 0)}
              size="lg"
              className="px-8"
            >
              {isLoading ? (
                "Transferindo..."
              ) : (
                <>
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Confirmar Transferência {transferMode === 'completa' ? 'Completa' : 'Seletiva'}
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
                  Transferência {transferResult.tipo} Concluída com Sucesso!
                </h3>
                <div className="space-y-1 text-sm text-green-600">
                  <p>📱 {transferResult.affected_contacts} contactos transferidos</p>
                  <p>📋 {transferResult.affected_tasks} tarefas reatribuídas</p>
                  <p className="text-xs text-green-500 mt-2">Log ID: {transferResult.transfer_log_id}</p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Histórico de Transferências MGM
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingLogs ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Carregando histórico...</p>
                </div>
              ) : transferLogs.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Nenhuma transferência registada ainda.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {transferLogs.map((log) => (
                    <div key={log.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant={log.tipo === 'completa' ? 'default' : 'secondary'}>
                              {log.tipo}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {new Date(log.created_at).toLocaleString('pt-PT')}
                            </span>
                          </div>
                          <div className="text-sm">
                            <span className="font-medium">De:</span> {log.origem_profile?.nome || 'Desconhecido'}
                            <span className="mx-2">→</span>
                            <span className="font-medium">Para:</span> {log.destino_profile?.nome || 'Desconhecido'}
                          </div>
                        </div>
                        <div className="text-right text-sm">
                          <p>{log.contactos_transferidos} contactos</p>
                          <p>{log.tarefas_transferidas} tarefas</p>
                        </div>
                      </div>
                      {log.motivo && (
                        <div className="text-sm text-muted-foreground italic">
                          Motivo: {log.motivo}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}