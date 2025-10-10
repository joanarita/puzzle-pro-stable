import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { UserCheck, UserX, Users, Store, Calendar } from "lucide-react";
import { format } from "date-fns";

export function GestaoSubstituicoes() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch KAMs and their current substitution status
  const { data: kams = [], isLoading } = useQuery({
    queryKey: ["kams-substituicoes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("role", "kam")
        .eq("estado", "ativo")
        .order("nome");

      if (error) throw error;
      return data;
    },
  });

  // Fetch current registos with substitution active
  const { data: registosSubstituicao = [] } = useQuery({
    queryKey: ["registos-substituicao"],
    queryFn: async () => {
      const { data: registosData, error } = await supabase
        .from("registos_diarios")
        .select("*")
        .eq("substituicao_ativa", true)
        .order("data_registo", { ascending: false })
        .limit(20);

      if (error) throw error;

      // Fetch user profiles manually
      const userIds = [...new Set(registosData.map(r => r.user_id))];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, nome, email")
        .in("user_id", userIds);

      // Merge data
      return registosData.map(registo => ({
        ...registo,
        profiles: profilesData?.find(p => p.user_id === registo.user_id)
      }));
    },
  });

  const kamsEmSubstituicao = registosSubstituicao
    .filter(r => r.substituicao_ativa)
    .reduce((acc, r) => {
      if (!acc.some(k => k.user_id === r.user_id)) {
        acc.push({
          user_id: r.user_id,
          nome: r.profiles?.nome,
          loja_nome: r.loja_nome,
          data_ultimo_registo: r.data_registo,
        });
      }
      return acc;
    }, [] as any[]);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-500" />
              Total KAMs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kams.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-green-500" />
              Em Substituição
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kamsEmSubstituicao.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Store className="h-4 w-4 text-purple-500" />
              Lojas Cobertas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(kamsEmSubstituicao.map(k => k.loja_nome)).size}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* KAMs em Substituição */}
      <Card>
        <CardHeader>
          <CardTitle>KAMs em Substituição Ativa</CardTitle>
        </CardHeader>
        <CardContent>
          {kamsEmSubstituicao.length === 0 ? (
            <div className="text-center py-8">
              <UserX className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Nenhum KAM em substituição no momento.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {kamsEmSubstituicao.map((kam) => (
                <Card key={kam.user_id} className="hover:shadow-md transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <UserCheck className="h-4 w-4 text-green-500" />
                          <span className="font-semibold">{kam.nome}</span>
                          <Badge variant="default">Ativo</Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Store className="h-3 w-3" />
                            <span>Loja: {kam.loja_nome}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>Último registo: {format(new Date(kam.data_ultimo_registo), "dd/MM/yyyy")}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Registos de Substituição */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Registos em Substituição</CardTitle>
        </CardHeader>
        <CardContent>
          {registosSubstituicao.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">Sem registos de substituição.</p>
          ) : (
            <div className="space-y-3">
              {registosSubstituicao.map((registo) => (
                <div
                  key={registo.id}
                  className="flex items-center justify-between p-3 bg-muted rounded-lg"
                >
                  <div className="flex items-center gap-4">
                    <div>
                      <div className="font-medium">{registo.profiles?.nome}</div>
                      <div className="text-sm text-muted-foreground">
                        {format(new Date(registo.data_registo), "dd/MM/yyyy")} - Loja: {registo.loja_nome}
                      </div>
                    </div>
                  </div>
                  <Badge variant={registo.status === 'aprovado' ? 'default' : 'secondary'}>
                    {registo.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
