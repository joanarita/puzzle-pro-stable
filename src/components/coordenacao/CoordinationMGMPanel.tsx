import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw, TrendingUp, TrendingDown, Users, Target, AlertTriangle } from "lucide-react";
import { useCoordinationMGMInsights } from "@/hooks/useCoordinationMGMInsights";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";

interface CoordinationMGMPanelProps {
  selectedStoreId?: string;
}

export const CoordinationMGMPanel = ({ selectedStoreId }: CoordinationMGMPanelProps) => {
  const { data: insights, isLoading, refetch, isRefetching } = useCoordinationMGMInsights();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!insights) return null;

  return (
    <div className="space-y-6">
      {/* Refresh Button */}
      <div className="flex justify-end">
        <Button
          onClick={() => refetch()}
          disabled={isRefetching}
          variant="outline"
          size="sm"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isRefetching ? 'animate-spin' : ''}`} />
          Refresh IA
        </Button>
      </div>

      {/* 1. PAINEL DE DISCIPLINA (HOJE) */}
      <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5" />
            Disciplina Diária (Hoje)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-foreground/90">Comerciais ≥5 Contactos</span>
                <Badge variant={insights.disciplina.pct_comerciais_contactos >= 80 ? "default" : "destructive"}>
                  {insights.disciplina.pct_comerciais_contactos}%
                </Badge>
              </div>
              <Progress value={insights.disciplina.pct_comerciais_contactos} className="h-2" />
              <p className="text-xs text-foreground/70">
                {insights.disciplina.comerciais_ok_contactos} de {insights.disciplina.total_comerciais} comerciais
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-foreground/90">Comerciais ≥3 Fechos</span>
                <Badge variant={insights.disciplina.pct_comerciais_fechos >= 80 ? "default" : "destructive"}>
                  {insights.disciplina.pct_comerciais_fechos}%
                </Badge>
              </div>
              <Progress value={insights.disciplina.pct_comerciais_fechos} className="h-2" />
              <p className="text-xs text-foreground/70">
                {insights.disciplina.comerciais_ok_fechos} de {insights.disciplina.total_comerciais} comerciais
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-foreground/90">KAMs ≥2 Fechos</span>
                <Badge variant={insights.disciplina.pct_kams_fechos >= 80 ? "default" : "destructive"}>
                  {insights.disciplina.pct_kams_fechos}%
                </Badge>
              </div>
              <Progress value={insights.disciplina.pct_kams_fechos} className="h-2" />
              <p className="text-xs text-foreground/70">
                {insights.disciplina.kams_ok_fechos} de {insights.disciplina.total_kams} KAMs
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. ALERTAS DE AÇÃO IMEDIATA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--destructive))', borderWidth: '2px' }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              Sem Contactos Hoje
            </CardTitle>
          </CardHeader>
          <CardContent>
            {insights.alertas.users_sem_contactos.length === 0 ? (
              <p className="text-sm text-foreground/80">✅ Todos registaram contactos</p>
            ) : (
              <div className="space-y-2">
                {insights.alertas.users_sem_contactos.slice(0, 5).map(u => (
                  <div key={u.user_id} className="flex items-center justify-between text-sm">
                    <span className="text-foreground">{u.nome}</span>
                    <Badge variant="outline">{u.role}</Badge>
                  </div>
                ))}
                {insights.alertas.users_sem_contactos.length > 5 && (
                  <p className="text-xs text-foreground/70">
                    +{insights.alertas.users_sem_contactos.length - 5} mais
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--destructive))', borderWidth: '2px' }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              Abaixo da Meta Hoje
            </CardTitle>
          </CardHeader>
          <CardContent>
            {insights.alertas.users_sem_fechos.length === 0 ? (
              <p className="text-sm text-foreground/80">✅ Todos atingiram a meta</p>
            ) : (
              <div className="space-y-2">
                {insights.alertas.users_sem_fechos.slice(0, 5).map(u => (
                  <div key={u.user_id} className="flex items-center justify-between text-sm">
                    <span className="text-foreground">{u.nome}</span>
                    <Badge variant="destructive">Meta: {u.meta}</Badge>
                  </div>
                ))}
                {insights.alertas.users_sem_fechos.length > 5 && (
                  <p className="text-xs text-foreground/70">
                    +{insights.alertas.users_sem_fechos.length - 5} mais
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-orange-600" />
              Sem Follow-up &gt;5 dias
            </CardTitle>
          </CardHeader>
          <CardContent>
            {insights.alertas.contactos_sem_followup.length === 0 ? (
              <p className="text-sm text-foreground/80">✅ Sem pendentes críticos</p>
            ) : (
              <div className="space-y-2">
                {insights.alertas.contactos_sem_followup.slice(0, 5).map(u => (
                  <div key={u.user_id} className="flex items-center justify-between text-sm">
                    <span className="text-foreground">{u.nome}</span>
                    <Badge variant="outline">{u.pendentes} pendentes</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-gray-600" />
              Redes Mortas &gt;30 dias
            </CardTitle>
          </CardHeader>
          <CardContent>
            {insights.alertas.redes_mortas.length === 0 ? (
              <p className="text-sm text-foreground/80">✅ Sem redes abandonadas</p>
            ) : (
              <div className="space-y-2">
                {insights.alertas.redes_mortas.slice(0, 5).map(u => (
                  <div key={u.user_id} className="flex items-center justify-between text-sm">
                    <span className="text-foreground">{u.nome}</span>
                    <Badge variant="outline">{u.redes} redes</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 3. CONVERSÃO & RITMO POR LOJA */}
      <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Conversão & Ritmo por Loja
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2 text-foreground/90">Loja</th>
                  <th className="text-right p-2 text-foreground/90">Contactos</th>
                  <th className="text-right p-2 text-foreground/90">Contratos</th>
                  <th className="text-right p-2 text-foreground/90">Conversão</th>
                  <th className="text-right p-2 text-foreground/90">Gap Positivo (63)</th>
                  <th className="text-right p-2 text-foreground/90">Gap Excelente (102)</th>
                </tr>
              </thead>
              <tbody>
                {insights.conversao.por_loja.map(loja => (
                  <tr key={loja.loja_id} className="border-b hover:bg-muted/50">
                    <td className="p-2 font-medium text-foreground">{loja.loja_nome}</td>
                    <td className="text-right p-2 text-foreground/90">{loja.contactos_mes}</td>
                    <td className="text-right p-2 font-bold text-foreground">{loja.contratos_mes}</td>
                    <td className="text-right p-2">
                      <Badge variant={loja.taxa_conversao >= 20 ? "default" : "secondary"}>
                        {loja.taxa_conversao}%
                      </Badge>
                    </td>
                    <td className="text-right p-2">
                      {loja.gap_positivo > 0 ? (
                        <span className="text-red-600">-{loja.gap_positivo}</span>
                      ) : (
                        <span className="text-green-600">✓</span>
                      )}
                    </td>
                    <td className="text-right p-2">
                      {loja.gap_excelente > 0 ? (
                        <span className="text-orange-600">-{loja.gap_excelente}</span>
                      ) : (
                        <span className="text-green-600">✓</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* 4. PRIORIDADES DA SEMANA (IA) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--primary))', borderWidth: '2px' }}>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Users className="w-4 h-4" />
              Top 5 Pessoas para Intervir
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {insights.prioridades.pessoas_intervir.map((p, idx) => (
                <div key={p.user_id} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">
                      #{idx + 1} {p.nome}
                    </span>
                    <Badge variant="outline">{p.conversao}% conversão</Badge>
                  </div>
                  <p className="text-xs text-foreground/70">
                    {p.pendentes} contactos sem follow-up
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--primary))', borderWidth: '2px' }}>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Top 5 Lojas em Risco
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {insights.prioridades.lojas_risco.length === 0 ? (
                <p className="text-sm text-foreground/80">✅ Todas as lojas em bom ritmo</p>
              ) : (
                insights.prioridades.lojas_risco.map((l, idx) => (
                  <div key={l.loja_id} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">
                        #{idx + 1} {l.loja_nome}
                      </span>
                      <Badge variant="destructive">{l.contratos} contratos</Badge>
                    </div>
                    <p className="text-xs text-foreground/70">
                      Faltam {l.gap} para atingir positivo (63)
                    </p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 5. RANKINGS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <CardHeader>
            <CardTitle className="text-sm">Ranking Lojas (Contratos MGM)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {insights.rankings.lojas.slice(0, 10).map(l => (
                <div key={l.loja_id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant={l.posicao <= 3 ? "default" : "outline"}>
                      #{l.posicao}
                    </Badge>
                    <span className="text-foreground">{l.loja_nome}</span>
                  </div>
                  <span className="font-bold text-foreground">{l.contratos}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}>
          <CardHeader>
            <CardTitle className="text-sm">Ranking Global (Pessoas)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {insights.rankings.pessoas.slice(0, 10).map(p => (
                <div key={p.user_id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant={p.posicao <= 3 ? "default" : "outline"}>
                      #{p.posicao}
                    </Badge>
                    <span className="text-foreground">{p.nome}</span>
                    <Badge variant="secondary" className="text-xs">{p.role}</Badge>
                  </div>
                  <span className="font-bold text-foreground">{p.contratos}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
