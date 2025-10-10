import { motion } from "framer-motion";
import { Crown, TrendingUp, Target, Award, Sparkles, Trophy, Lock, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAdvancedPremiumClubStats, UserPremiumStats } from "@/hooks/useAdvancedPremiumClubStats";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";

export function AdvancedPremiumClubCard() {
  const { premiumStats, distribution, adoptionStats, isLoading } = useAdvancedPremiumClubStats();
  const [selectedUser, setSelectedUser] = useState<UserPremiumStats | null>(null);

  if (isLoading) {
    return (
      <Card className="bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-950/20 dark:to-amber-950/20">
        <CardHeader>
          <Skeleton className="h-8 w-64" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  const topPremiums = [...premiumStats]
    .sort((a, b) => b.percentagem_atual - a.percentagem_atual || b.valor_liquido_com_extras - a.valor_liquido_com_extras)
    .slice(0, 5);

  return (
    <Card className="bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-950/20 dark:to-amber-950/20 border-yellow-400 dark:border-yellow-700">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-yellow-500 to-amber-600">
              <Crown className="h-6 w-6 text-white" />
            </div>
            <div>
              <CardTitle className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">🏆 Clube Premium - Visão Avançada</CardTitle>
              <p className="text-sm text-yellow-800 dark:text-yellow-200 font-medium mt-1">
                Gestão completa dos membros Premium e seus extras
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="bg-yellow-100 dark:bg-yellow-900/20 border-yellow-400">
              {distribution.total_premium_members} Membros
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="members">Membros</TabsTrigger>
            <TabsTrigger value="extras">Extras</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            {/* Distribution Stats */}
            <div className="grid grid-cols-3 gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-lg bg-gradient-to-br from-yellow-100 to-yellow-200 dark:from-yellow-900/30 dark:to-yellow-800/30 border-2 border-yellow-400"
              >
                <div className="text-sm text-yellow-800 dark:text-yellow-200 mb-1">
                  Patamar 25% (Base)
                </div>
                <div className="text-3xl font-bold text-yellow-900 dark:text-yellow-100">
                  {distribution.patamar_25}
                </div>
                <div className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                  {distribution.total_premium_members > 0
                    ? ((distribution.patamar_25 / distribution.total_premium_members) * 100).toFixed(0)
                    : 0}% do total
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="p-4 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900/30 dark:to-blue-800/30 border-2 border-blue-400"
              >
                <div className="text-sm text-blue-800 dark:text-blue-200 mb-1">
                  Patamar 30% (+1 Extra)
                </div>
                <div className="text-3xl font-bold text-blue-900 dark:text-blue-100">
                  {distribution.patamar_30}
                </div>
                <div className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                  {distribution.total_premium_members > 0
                    ? ((distribution.patamar_30 / distribution.total_premium_members) * 100).toFixed(0)
                    : 0}% do total
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="p-4 rounded-lg bg-gradient-to-br from-green-100 to-emerald-200 dark:from-green-900/30 dark:to-emerald-800/30 border-2 border-green-400 relative overflow-hidden"
              >
                {distribution.patamar_35 > 0 && (
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse" />
                )}
                <div className="text-sm text-green-800 dark:text-green-200 mb-1">
                  Patamar 35% (Máximo)
                </div>
                <div className="text-3xl font-bold text-green-900 dark:text-green-100 flex items-center gap-2">
                  {distribution.patamar_35}
                  {distribution.patamar_35 > 0 && <Trophy className="h-6 w-6 text-yellow-500" />}
                </div>
                <div className="text-xs text-green-700 dark:text-green-300 mt-1">
                  {distribution.total_premium_members > 0
                    ? ((distribution.patamar_35 / distribution.total_premium_members) * 100).toFixed(0)
                    : 0}% do total
                </div>
              </motion.div>
            </div>

            {/* Top Premiums */}
            <div className="space-y-3">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-yellow-600" />
                Top 5 Membros Premium
              </h3>
              {topPremiums.map((user, index) => (
                <motion.div
                  key={user.user_id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    user.percentagem_atual === 35
                      ? 'bg-gradient-to-r from-yellow-100 via-amber-100 to-yellow-100 dark:from-yellow-900/20 dark:via-amber-900/20 dark:to-yellow-900/20 border-yellow-500 shadow-lg'
                      : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 hover:border-yellow-400'
                  }`}
                  onClick={() => setSelectedUser(user)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                        index === 0 ? 'bg-yellow-500 text-white' :
                        index === 1 ? 'bg-gray-400 text-white' :
                        index === 2 ? 'bg-amber-700 text-white' :
                        'bg-gray-200 text-gray-700'
                      }`}>
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-bold flex items-center gap-2">
                          {user.user_name}
                          {user.percentagem_atual === 35 && <Trophy className="h-4 w-4 text-yellow-600" />}
                        </div>
                        <div className="text-xs text-text-secondary font-medium">
                          {user.extras_atingidos.length} extras atingidos
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {user.valor_liquido_com_extras.toFixed(2)}€
                      </div>
                      <Badge variant="outline" className="bg-yellow-100 dark:bg-yellow-900/20 border-yellow-500">
                        {user.percentagem_atual.toFixed(0)}% partilha
                      </Badge>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3">
                    <PremiumProgressBar percentagem={user.percentagem_atual} />
                  </div>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* Members Tab */}
          <TabsContent value="members" className="space-y-4">
            {premiumStats.map((user) => (
              <MemberDetailCard key={user.user_id} user={user} />
            ))}
          </TabsContent>

          {/* Extras Tab */}
          <TabsContent value="extras" className="space-y-4">
            <div className="space-y-3">
              <h3 className="text-lg font-bold">Estatísticas de Adesão aos Extras</h3>
              {adoptionStats.map((stat) => (
                <div
                  key={stat.extra_id}
                  className="p-4 rounded-lg bg-surface-1 border-2 border-border-muted"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h4 className="font-bold text-text-primary">{stat.nome}</h4>
                      <p className="text-sm text-text-secondary font-medium">
                        {stat.usuarios_atingiram} de {stat.total_usuarios} membros atingiram
                      </p>
                    </div>
                    <Badge variant="outline" className="text-lg px-3 py-1">
                      {stat.percentagem_adesao.toFixed(0)}%
                    </Badge>
                  </div>

                  <Progress value={stat.percentagem_adesao} className="h-2 mb-2" />

                  <div className="flex items-center justify-between text-xs text-text-secondary font-medium">
                    <span>Impacto no custo: ~{stat.impacto_custo.toFixed(0)}€/mês</span>
                    <span>{stat.usuarios_atingiram} membros</span>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* Selected User Details Modal */}
        {selectedUser && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setSelectedUser(null)}
          >
            <div
              className="bg-surface-1 rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <MemberDetailCard user={selectedUser} expanded />
            </div>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}

function PremiumProgressBar({ percentagem }: { percentagem: number }) {
  const progress = ((percentagem - 25) / 10) * 100;

  return (
    <div className="space-y-1">
      <div className="h-4 bg-surface-2 rounded-full overflow-hidden relative">
        {/* Base 25% */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: "33.33%" }}
          transition={{ duration: 0.5 }}
          className="absolute h-full bg-gradient-to-r from-yellow-400 to-yellow-500"
        />

        {/* 30% (+5%) */}
        {percentagem >= 30 && (
          <motion.div
            initial={{ width: "33.33%" }}
            animate={{ width: "66.66%" }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="absolute h-full bg-gradient-to-r from-yellow-500 to-blue-500"
          />
        )}

        {/* 35% (+10%) */}
        {percentagem >= 35 && (
          <motion.div
            initial={{ width: "66.66%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="absolute h-full bg-gradient-to-r from-blue-500 to-green-500"
          />
        )}
      </div>

      <div className="flex justify-between text-xs text-text-secondary font-medium">
        <span className={percentagem >= 25 ? "text-yellow-700 dark:text-yellow-300 font-bold" : ""}>
          25%
        </span>
        <span className={percentagem >= 30 ? "text-blue-700 dark:text-blue-300 font-bold" : ""}>
          30%
        </span>
        <span className={percentagem >= 35 ? "text-green-700 dark:text-green-300 font-bold" : ""}>
          35%
        </span>
      </div>
    </div>
  );
}

function MemberDetailCard({ user, expanded = false }: { user: UserPremiumStats; expanded?: boolean }) {
  return (
    <div className={`p-4 rounded-lg border-2 ${
      user.percentagem_atual === 35
        ? 'bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-950/20 dark:to-amber-950/20 border-yellow-500'
        : 'bg-surface-1 border-border-muted'
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-xl font-bold flex items-center gap-2 text-text-primary">
            {user.user_name}
            {user.percentagem_atual === 35 && (
              <motion.div
                animate={{ rotate: [0, 15, -15, 0] }}
                transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
              >
                <Trophy className="h-6 w-6 text-yellow-600" />
              </motion.div>
            )}
          </h3>
          <p className="text-sm text-text-secondary font-medium">
            {user.contratos_mes} contratos este mês ({user.contratos_validos} válidos para partilha)
          </p>
        </div>
        <Badge
          variant="outline"
          className={`text-lg px-4 py-2 ${
            user.percentagem_atual === 35
              ? 'bg-gradient-to-r from-yellow-500 to-amber-600 text-white border-none'
              : 'bg-yellow-100 dark:bg-yellow-900/20 border-yellow-500'
          }`}
        >
          {user.percentagem_atual.toFixed(0)}%
        </Badge>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-3 rounded-lg bg-surface-2">
          <div className="text-xs text-text-secondary mb-1 font-medium">Valor Bruto Premium</div>
          <div className="text-lg font-bold text-text-primary">{user.valor_bruto_premium.toFixed(2)}€</div>
        </div>
        <div className="p-3 rounded-lg bg-surface-2">
          <div className="text-xs text-text-secondary mb-1 font-medium">Líquido Base (25%)</div>
          <div className="text-lg font-bold text-text-primary">{user.valor_liquido_base.toFixed(2)}€</div>
        </div>
        <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-300 dark:border-green-700">
          <div className="text-xs text-green-700 dark:text-green-300 mb-1">
            Líquido com Extras ({user.percentagem_atual.toFixed(0)}%)
          </div>
          <div className="text-lg font-bold text-green-600 dark:text-green-400">
            {user.valor_liquido_com_extras.toFixed(2)}€
          </div>
        </div>
        <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-300 dark:border-blue-700">
          <div className="text-xs text-blue-700 dark:text-blue-300 mb-1">Comissão Atual</div>
          <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
            {user.comissao_atual.toFixed(2)}€
          </div>
        </div>
      </div>

      {/* Comparison */}
      <div className="p-4 rounded-lg bg-gradient-to-r from-yellow-100 to-amber-100 dark:from-yellow-900/20 dark:to-amber-900/20 border-2 border-yellow-400 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-yellow-800 dark:text-yellow-200 mb-1">
              Ganho vs Comissão Atual
            </div>
            <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">
              +{user.diferenca_absoluta.toFixed(2)}€
            </div>
          </div>
          <div className="text-right">
            <Badge variant="outline" className="bg-yellow-200 dark:bg-yellow-800 border-yellow-500 text-lg px-3 py-1">
              +{user.percentagem_ganho.toFixed(1)}%
            </Badge>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <PremiumProgressBar percentagem={user.percentagem_atual} />
      </div>

      {/* Extras Achieved */}
      {user.extras_atingidos.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-bold mb-2 flex items-center gap-2">
            <Check className="h-4 w-4 text-green-600" />
            Extras Atingidos
          </h4>
          <div className="space-y-2">
            {user.extras_atingidos.map((extra) => (
              <div
                key={extra.extra_id}
                className="p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-300 dark:border-green-700"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" />
                    <span className="font-semibold text-green-700 dark:text-green-300">
                      {extra.nome}
                    </span>
                  </div>
                  <Badge variant="outline" className="bg-green-600 text-white border-none">
                    +{(extra.percentagem * 100).toFixed(0)}%
                  </Badge>
                </div>
                <p className="text-xs text-green-600 dark:text-green-400 mt-1 ml-6">
                  Atingido em {new Date(extra.data_alcance).toLocaleDateString('pt-PT')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Extras Not Achieved */}
      {user.extras_nao_atingidos.length > 0 && expanded && (
        <div>
          <h4 className="text-sm font-bold mb-2 flex items-center gap-2">
            <Lock className="h-4 w-4 text-orange-600" />
            Extras Disponíveis
          </h4>
          <div className="space-y-2">
            {user.extras_nao_atingidos.map((extra) => (
              <Tooltip key={extra.extra_id}>
                <TooltipTrigger asChild>
                  <div className="p-3 rounded-lg bg-orange-50 dark:bg-orange-950/20 border border-orange-300 dark:border-orange-700 cursor-help">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-orange-600" />
                        <span className="font-semibold text-orange-700 dark:text-orange-300">
                          {extra.nome}
                        </span>
                      </div>
                      <Badge variant="outline" className="bg-orange-100 dark:bg-orange-900/20 border-orange-500">
                        +{(extra.percentagem * 100).toFixed(0)}%
                      </Badge>
                    </div>
                    <p className="text-xs text-orange-600 dark:text-orange-400 ml-6">
                      Faltam {extra.faltam} para desbloquear
                    </p>
                    <Progress
                      value={(extra.progresso_atual / extra.valor_objetivo) * 100}
                      className="h-1 mt-2"
                    />
                  </div>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="font-bold">{extra.nome}</p>
                  <p className="text-sm">{extra.descricao}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Tipo: {extra.tipo} | Meta: {extra.metrica} ≥ {extra.valor_objetivo}
                  </p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
