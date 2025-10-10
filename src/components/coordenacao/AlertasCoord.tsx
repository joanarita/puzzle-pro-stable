import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AlertTriangle, UserX, FileX, Store } from "lucide-react";
import { format, subDays } from "date-fns";

export function AlertasCoord() {
  // Fetch comerciais without recent registos
  const { data: comerciaisSemRegistos = [] } = useQuery({
    queryKey: ["comerciais-sem-registos"],
    queryFn: async () => {
      const threeDaysAgo = subDays(new Date(), 3).toISOString().split('T')[0];

      // Get all active comerciais/KAMs
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, nome, email, role")
        .in("role", ["comercial", "kam"])
        .eq("estado", "ativo");

      if (!profiles) return [];

      // Check who has registos in last 3 days
      const { data: recentRegistos } = await supabase
        .from("registos_diarios")
        .select("user_id")
        .gte("data_registo", threeDaysAgo);

      const usersWithRegistos = new Set(recentRegistos?.map(r => r.user_id) || []);

      return profiles.filter(p => !usersWithRegistos.has(p.user_id));
    },
  });

  // Fetch contratos sem origem definida
  const { data: contratosSemOrigem = [] } = useQuery({
    queryKey: ["contratos-sem-origem"],
    queryFn: async () => {
      const { data: registosData } = await supabase
        .from("registos_diarios")
        .select("*")
        .eq("status", "pendente");

      if (!registosData) return [];

      // Filter registos where all origem fields are 0
      return registosData.filter(r =>
        (r.origem_direto || 0) === 0 &&
        (r.origem_mgm || 0) === 0 &&
        (r.origem_parceiro_social || 0) === 0 &&
        (r.origem_parceiro_contrato || 0) === 0 &&
        ((r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0)) > 0
      );
    },
  });

  // Fetch lojas sem substituição (KAMs with loja but no recent registo)
  const { data: lojasSemSubstituicao = [] } = useQuery({
    queryKey: ["lojas-sem-substituicao"],
    queryFn: async () => {
      const { data: registos } = await supabase
        .from("registos_diarios")
        .select("loja_nome")
        .eq("substituicao_ativa", false)
        .not("loja_nome", "is", null);

      if (!registos) return [];

      const lojasComAtividade = new Set(registos.map(r => r.loja_nome));

      // This is a placeholder - in real scenario, you'd have a stores table
      return [];
    },
  });

  const totalAlertas = comerciaisSemRegistos.length + contratosSemOrigem.length + lojasSemSubstituicao.length;

  return (
    <div className="space-y-6">
      {/* Summary Card */}
      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Alertas Ativos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold">{totalAlertas}</div>
          <p className="text-sm text-muted-foreground mt-1">
            Situações que requerem atenção
          </p>
        </CardContent>
      </Card>

      {/* Comerciais Sem Registos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserX className="h-5 w-5 text-red-500" />
            Comerciais/KAMs Sem Registos Recentes
            <Badge variant="destructive" className="ml-2">
              {comerciaisSemRegistos.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {comerciaisSemRegistos.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              ✅ Todos os comerciais e KAMs têm registos recentes!
            </p>
          ) : (
            <div className="space-y-3">
              {comerciaisSemRegistos.map((comercial) => (
                <div
                  key={comercial.user_id}
                  className="flex items-center justify-between p-3 bg-red-500/10 border border-red-500/20 rounded-lg"
                >
                  <div>
                    <div className="font-medium">{comercial.nome}</div>
                    <div className="text-sm text-muted-foreground">{comercial.email}</div>
                  </div>
                  <Badge variant="destructive">Sem registos há 3+ dias</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contratos Sem Origem */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileX className="h-5 w-5 text-amber-500" />
            Contratos Sem Origem Definida
            <Badge variant="secondary" className="ml-2 bg-amber-500/20 text-amber-700">
              {contratosSemOrigem.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {contratosSemOrigem.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              ✅ Todos os contratos têm origem definida!
            </p>
          ) : (
            <div className="space-y-3">
              {contratosSemOrigem.map((registo) => (
                <div
                  key={registo.id}
                  className="flex items-center justify-between p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg"
                >
                  <div>
                    <div className="font-medium">
                      Registo de {format(new Date(registo.data_registo), "dd/MM/yyyy")}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {(registo.contratos_energia || 0) + (registo.contratos_gas || 0) + (registo.contratos_solares || 0)} contratos sem origem
                    </div>
                  </div>
                  <Badge variant="secondary" className="bg-amber-500/20 text-amber-700">
                    Requer atenção
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lojas Sem Substituição */}
      {lojasSemSubstituicao.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="h-5 w-5 text-blue-500" />
              Lojas Sem Substituição Definida
              <Badge className="ml-2 bg-blue-500/20 text-blue-700">
                {lojasSemSubstituicao.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {lojasSemSubstituicao.map((loja: any) => (
                <div
                  key={loja.id}
                  className="flex items-center justify-between p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg"
                >
                  <div>
                    <div className="font-medium">{loja.nome}</div>
                    <div className="text-sm text-muted-foreground">Sem KAM atribuído</div>
                  </div>
                  <Badge className="bg-blue-500/20 text-blue-700">
                    Requer cobertura
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
