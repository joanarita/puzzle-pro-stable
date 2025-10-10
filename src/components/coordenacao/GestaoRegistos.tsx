import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, Edit, Clock, User, Calendar, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

export function GestaoRegistos() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedRegisto, setSelectedRegisto] = useState<any>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  // Fetch registos pendentes
  const { data: registos = [], isLoading } = useQuery({
    queryKey: ["registos-coordenacao"],
    queryFn: async () => {
      const { data: registosData, error } = await supabase
        .from("registos_diarios")
        .select("*")
        .order("data_registo", { ascending: false })
        .limit(50);

      if (error) throw error;

      // Fetch user profiles manually
      const userIds = [...new Set(registosData.map(r => r.user_id))];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, nome, email, role")
        .in("user_id", userIds);

      // Merge data
      return registosData.map(registo => ({
        ...registo,
        profiles: profilesData?.find(p => p.user_id === registo.user_id)
      }));
    },
  });

  // Approve registo
  const approveRegisto = useMutation({
    mutationFn: async (id: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("registos_diarios")
        .update({
          status: "aprovado",
          aprovado_por: user.id,
          data_aprovacao: new Date().toISOString(),
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["registos-coordenacao"] });
      toast({
        title: "✅ Registo aprovado",
        description: "O registo foi validado com sucesso.",
      });
    },
  });

  // Reject registo
  const rejectRegisto = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("registos_diarios")
        .update({
          status: "rejeitado",
          aprovado_por: user.id,
          data_aprovacao: new Date().toISOString(),
          observacoes: `REJEITADO: ${reason}`,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["registos-coordenacao"] });
      setRejectModalOpen(false);
      setRejectReason("");
      toast({
        title: "❌ Registo rejeitado",
        description: "O registo foi rejeitado.",
        variant: "destructive",
      });
    },
  });

  const pendentes = registos.filter(r => r.status === 'pendente');
  const aprovados = registos.filter(r => r.status === 'aprovado');
  const rejeitados = registos.filter(r => r.status === 'rejeitado');

  const getStatusBadge = (status: string) => {
    const configs = {
      pendente: { variant: "secondary" as const, icon: Clock, label: "Pendente", color: "text-amber-500" },
      aprovado: { variant: "default" as const, icon: CheckCircle, label: "Aprovado", color: "text-green-500" },
      rejeitado: { variant: "destructive" as const, icon: XCircle, label: "Rejeitado", color: "text-red-500" },
    };
    const config = configs[status as keyof typeof configs] || configs.pendente;
    const Icon = config.icon;
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const totalContratos = (r: any) => 
    (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-500" />
              Pendentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendentes.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              Aprovados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{aprovados.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-500" />
              Rejeitados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{rejeitados.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Registos List */}
      <Card>
        <CardHeader>
          <CardTitle>Registos Diários</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <p className="text-center text-muted-foreground">A carregar...</p>
          ) : registos.length === 0 ? (
            <p className="text-center text-muted-foreground">Sem registos para mostrar.</p>
          ) : (
            registos.map((registo) => (
              <Card key={registo.id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold">
                          {format(new Date(registo.data_registo), "dd/MM/yyyy")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="h-3 w-3" />
                        <span>{registo.profiles?.nome || "Desconhecido"}</span>
                        {registo.loja_nome && (
                          <Badge variant="outline" className="text-xs">
                            Loja: {registo.loja_nome}
                          </Badge>
                        )}
                      </div>
                    </div>
                    {getStatusBadge(registo.status)}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
                    <div className="text-center p-2 bg-blue-500/10 rounded">
                      <div className="text-lg font-bold">{registo.contratos_energia}</div>
                      <div className="text-xs text-muted-foreground">Energia</div>
                    </div>
                    <div className="text-center p-2 bg-orange-500/10 rounded">
                      <div className="text-lg font-bold">{registo.contratos_gas}</div>
                      <div className="text-xs text-muted-foreground">Gás</div>
                    </div>
                    <div className="text-center p-2 bg-purple-500/10 rounded">
                      <div className="text-lg font-bold">{registo.num_at}</div>
                      <div className="text-xs text-muted-foreground">AT</div>
                    </div>
                    <div className="text-center p-2 bg-yellow-500/10 rounded">
                      <div className="text-lg font-bold">{registo.contratos_solares}</div>
                      <div className="text-xs text-muted-foreground">Solares</div>
                    </div>
                    <div className="text-center p-2 bg-green-500/10 rounded">
                      <div className="text-lg font-bold">{registo.pessoas_atendidas}</div>
                      <div className="text-xs text-muted-foreground">Pessoas</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mb-4 text-sm">
                    <span className="text-muted-foreground">Origem:</span>
                    <Badge variant="outline">Direto: {registo.origem_direto}</Badge>
                    <Badge variant="outline">MGM: {registo.origem_mgm}</Badge>
                    <Badge variant="outline">Social: {registo.origem_parceiro_social}</Badge>
                    <Badge variant="outline">Contrato: {registo.origem_parceiro_contrato}</Badge>
                  </div>

                  {registo.observacoes && (
                    <div className="mb-4 p-3 bg-muted rounded text-sm">
                      <p className="text-muted-foreground">{registo.observacoes}</p>
                    </div>
                  )}

                  {registo.status === 'pendente' && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => approveRegisto.mutate(registo.id)}
                        disabled={approveRegisto.isPending}
                        className="flex-1"
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Aprovar
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setSelectedRegisto(registo);
                          setRejectModalOpen(true);
                        }}
                        disabled={rejectRegisto.isPending}
                        className="flex-1"
                      >
                        <XCircle className="mr-2 h-4 w-4" />
                        Rejeitar
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </CardContent>
      </Card>

      {/* Reject Modal */}
      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeitar Registo</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="reason">Motivo da Rejeição</Label>
              <Textarea
                id="reason"
                placeholder="Explica o motivo da rejeição..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!rejectReason.trim()) {
                  toast({
                    title: "⚠️ Motivo obrigatório",
                    description: "Tens de indicar o motivo da rejeição.",
                    variant: "destructive",
                  });
                  return;
                }
                rejectRegisto.mutate({ id: selectedRegisto.id, reason: rejectReason });
              }}
              disabled={rejectRegisto.isPending}
            >
              Confirmar Rejeição
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

