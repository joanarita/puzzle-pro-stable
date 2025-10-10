import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { usePremiumCoordinationDashboard } from "@/hooks/usePremiumCoordinationDashboard";
import { Trophy, TrendingUp, Users, DollarSign } from "lucide-react";
import confetti from "canvas-confetti";
import { useEffect } from "react";

export function PremiumClubDashboard() {
  const { members, stats, isLoading } = usePremiumCoordinationDashboard();

  // Celebrate when someone reaches 35%
  useEffect(() => {
    if (stats && stats.distribuicao.nivel_35 > 0) {
      const hasCelebrated = sessionStorage.getItem('premium_35_celebrated');
      if (!hasCelebrated) {
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.6 },
          colors: ["#FFD700", "#FFA500", "#FF8C00"],
        });
        sessionStorage.setItem('premium_35_celebrated', 'true');
      }
    }
  }, [stats]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!stats) return null;

  const statusIcon = (status: string) => {
    switch (status) {
      case 'atrasado': return '🔴';
      case 'ativo': return '🟡';
      case 'destaque': return '🟢';
      default: return '';
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-PT', {
      style: 'currency',
      currency: 'EUR',
    }).format(value);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Global Vision */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Total Membros Premium
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">{stats.total_membros}</div>
          </CardContent>
        </Card>

        <Card className="border-yellow-500/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-yellow-600" />
              Base (25%)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-600">{stats.distribuicao.nivel_25}</div>
            <p className="text-xs text-text-secondary mt-1">membros</p>
          </CardContent>
        </Card>

        <Card className="border-orange-500/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-orange-600" />
              Com Extra (30%)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">{stats.distribuicao.nivel_30}</div>
            <p className="text-xs text-text-secondary mt-1">membros</p>
          </CardContent>
        </Card>

        <Card className="border-green-500/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Trophy className="h-4 w-4 text-green-600" />
              Máximo (35%)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{stats.distribuicao.nivel_35}</div>
            <p className="text-xs text-text-secondary mt-1">membros</p>
          </CardContent>
        </Card>
      </div>

      {/* Projected Total Value */}
      <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Valor Total Projetado (Mês Atual)
          </CardTitle>
          <CardDescription>Total estimado a pagar em partilha Premium</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold text-primary">
            {formatCurrency(stats.valor_total_projetado)}
          </div>
        </CardContent>
      </Card>

      {/* Top 3 Highlight */}
      {stats.top3.length > 0 && (
        <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-600" />
              Top 3 Premium do Mês
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {stats.top3.map((member, idx) => (
                <div
                  key={member.user_id}
                  className="p-4 rounded-lg bg-background/50 border-2 border-yellow-500/30 relative overflow-hidden"
                  style={{
                    boxShadow: idx === 0 ? "0 0 20px rgba(234, 179, 8, 0.3)" : undefined,
                  }}
                >
                  {idx === 0 && member.percentagem_atual >= 0.35 && (
                    <div className="absolute top-2 right-2">
                      <Trophy className="h-6 w-6 text-yellow-600 animate-pulse" />
                    </div>
                  )}
                  <div className="text-2xl font-bold text-yellow-600">#{idx + 1}</div>
                  <div className="font-semibold mt-2">{member.nome}</div>
                  <div className="text-sm text-text-secondary">{member.loja_nome}</div>
                  <div className="mt-2 text-xl font-bold text-primary">
                    {formatCurrency(member.premium_liquido)}
                  </div>
                  <div className="text-xs text-text-secondary font-medium">
                    {member.contratos_mes} contratos • {Math.round(member.percentagem_atual * 100)}%
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Individual List */}
      <Card>
        <CardHeader>
          <CardTitle>Lista Completa de Membros Premium</CardTitle>
          <CardDescription>
            Acompanhamento detalhado de todos os colaboradores no Clube Premium
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Loja</TableHead>
                <TableHead className="text-right">Contratos</TableHead>
                <TableHead className="text-right">Premium Bruto</TableHead>
                <TableHead className="text-right">Premium Líquido</TableHead>
                <TableHead>Extras Ativos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.user_id} className="hover:bg-muted/50">
                  <TableCell className="text-2xl">{statusIcon(member.status)}</TableCell>
                  <TableCell className="font-medium">{member.nome}</TableCell>
                  <TableCell className="text-text-secondary">{member.loja_nome}</TableCell>
                  <TableCell className="text-right font-mono">{member.contratos_mes}</TableCell>
                  <TableCell className="text-right font-mono">
                    {formatCurrency(member.premium_bruto)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-bold text-primary">
                    {formatCurrency(member.premium_liquido)}
                  </TableCell>
                  <TableCell>
                    {member.extras_alcancados.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {member.extras_alcancados.map((extra, idx) => (
                          <Badge key={idx} variant="default" className="text-xs bg-green-600">
                            ✅ {extra} (+5%)
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-text-secondary text-xs">Nenhum extra ativo</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {members.length === 0 && (
            <div className="text-center py-12 text-text-secondary">
              Nenhum membro Premium encontrado.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Smart Suggestions */}
      <Card className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/30">
        <CardHeader>
          <CardTitle className="text-blue-900 dark:text-blue-100 flex items-center gap-2">
            💡 Sugestões Inteligentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {members
              .filter((m) => m.status === 'atrasado')
              .slice(0, 3)
              .map((member) => (
                <div
                  key={member.user_id}
                  className="p-3 rounded-lg bg-red-500/10 border border-red-500/30"
                >
                  <span className="font-semibold">{member.nome}</span> está a{" "}
                  <span className="font-bold text-red-600">{63 - member.contratos_mes} contratos</span> de
                  perder acesso Premium (abaixo de 63).
                </div>
              ))}

            {members
              .filter((m) => m.status === 'ativo' && m.contratos_mes >= 63)
              .slice(0, 2)
              .map((member) => {
                const needed = Math.ceil((member.contratos_mes * 0.1)); // Exemplo de cálculo
                return (
                  <div
                    key={member.user_id}
                    className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30"
                  >
                    <span className="font-semibold">{member.nome}</span> está perto de desbloquear +5% 
                    (subir de 25% → 30%). Continue a motivar!
                  </div>
                );
              })}

            {members.filter((m) => m.status === 'atrasado').length === 0 &&
              members.filter((m) => m.status === 'ativo').length === 0 && (
                <div className="text-center py-6 text-blue-800 dark:text-blue-200 font-medium">
                  ✅ Todos os membros Premium estão a performar bem!
                </div>
              )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
