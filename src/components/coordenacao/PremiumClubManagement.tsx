import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Crown, TrendingUp, MapPin, Sparkles } from "lucide-react";
import { usePremiumClubManagement } from "@/hooks/usePremiumClubManagement";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

export function PremiumClubManagement() {
  const { teamMembers, isLoading, togglePremium, isToggling } = usePremiumClubManagement();

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  const premiumMembers = teamMembers?.filter((m) => m.clube_premium) || [];
  const regularMembers = teamMembers?.filter((m) => !m.clube_premium) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-yellow-500/30 bg-gradient-to-br from-yellow-50/50 to-amber-50/50 dark:from-yellow-950/20 dark:to-amber-950/20">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-yellow-500 to-amber-600 rounded-xl">
              <Crown className="h-6 w-6 text-white" />
            </div>
            <div>
              <CardTitle className="text-2xl text-yellow-900 dark:text-yellow-100">Gestão do Clube Premium</CardTitle>
              <CardDescription className="text-yellow-800 dark:text-yellow-200 font-medium">
                Controla quem tem acesso ao modelo de partilha exclusivo
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-yellow-600" />
              <span className="text-sm font-medium">
                {premiumMembers.length} membros Premium ativos
              </span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-yellow-700 dark:text-yellow-300" />
              <span className="text-sm text-yellow-800 dark:text-yellow-200 font-medium">
                {regularMembers.length} no modelo tradicional
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Premium Members Section */}
      {premiumMembers.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Crown className="h-5 w-5 text-yellow-600" />
            Membros Premium ({premiumMembers.length})
          </h3>
          {premiumMembers.map((member) => (
            <MemberCard
              key={member.user_id}
              member={member}
              onToggle={togglePremium}
              isToggling={isToggling}
            />
          ))}
        </div>
      )}

      {/* Regular Members Section */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          Equipa Geral ({regularMembers.length})
        </h3>
        {regularMembers.map((member) => (
          <MemberCard
            key={member.user_id}
            member={member}
            onToggle={togglePremium}
            isToggling={isToggling}
          />
        ))}
      </div>

      {/* Empty State */}
      {!teamMembers || teamMembers.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <Crown className="h-12 w-12 mx-auto mb-4 text-text-tertiary" />
            <p className="text-text-secondary">Nenhum membro da equipa encontrado</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

interface MemberCardProps {
  member: any;
  onToggle: (userId: string, currentStatus: boolean, userName: string) => void;
  isToggling: boolean;
}

function MemberCard({ member, onToggle, isToggling }: MemberCardProps) {
  const isPremium = member.clube_premium;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <Card
        className={`transition-all duration-300 ${
          isPremium
            ? "border-yellow-500/50 bg-gradient-to-br from-yellow-50/30 to-amber-50/30 dark:from-yellow-950/10 dark:to-amber-950/10 shadow-lg shadow-yellow-500/10"
            : "border-border"
        }`}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-4">
            {/* Member Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-semibold text-base truncate">
                  {member.nome}
                  {isPremium && (
                    <span className="ml-2 text-yellow-600 animate-pulse">⭐</span>
                  )}
                </h4>
                <Badge variant="outline" className="text-xs">
                  {member.role === "kam" ? "KAM" : "Comercial"}
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-text-secondary">
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  <span className="truncate">{member.loja_nome}</span>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="flex items-center gap-6">
              <div className="text-center min-w-[80px]">
                <p className="text-xs text-text-secondary mb-1">Contratos/Mês</p>
                <p className="text-lg font-bold">{member.contratos_mes}</p>
              </div>
              <div className="text-center min-w-[100px]">
                <p className="text-xs text-text-secondary mb-1">Comissão Atual</p>
                <p className="text-lg font-bold text-primary">
                  {member.comissao_atual.toFixed(2)}€
                </p>
              </div>

              {/* Premium Toggle */}
              <div className="flex flex-col items-center gap-2 min-w-[120px]">
                <span className="text-xs font-medium text-text-secondary">
                  Acesso Premium
                </span>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={isPremium}
                    onCheckedChange={() =>
                      onToggle(member.user_id, isPremium, member.nome)
                    }
                    disabled={isToggling}
                    className={
                      isPremium
                        ? "data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-yellow-500 data-[state=checked]:to-amber-600"
                        : ""
                    }
                  />
                  {isPremium && <Crown className="h-4 w-4 text-yellow-600" />}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
