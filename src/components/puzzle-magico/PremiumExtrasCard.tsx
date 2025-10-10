import { motion } from "framer-motion";
import { Trophy, Lock, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { usePremiumUserExtras } from "@/hooks/usePremiumUserExtras";
import { usePremiumExtrasManagement } from "@/hooks/usePremiumExtrasManagement";
import { Skeleton } from "@/components/ui/skeleton";

interface PremiumExtrasCardProps {
  isPremiumMember: boolean;
}

export function PremiumExtrasCard({ isPremiumMember }: PremiumExtrasCardProps) {
  const { achievedExtras } = usePremiumUserExtras();
  const { extras, isLoading } = usePremiumExtrasManagement();

  if (!isPremiumMember) return null;

  const activeExtras = extras?.filter(e => e.ativo) || [];
  
  const isExtraAchieved = (extraId: string) => {
    return achievedExtras.some(ae => ae.extra_id === extraId);
  };

  if (isLoading) {
    return (
      <Card className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20 border-purple-300 dark:border-purple-800">
        <CardHeader>
          <Skeleton className="h-6 w-48 bg-purple-200 dark:bg-purple-800" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-16 w-full bg-purple-200 dark:bg-purple-800" />
          <Skeleton className="h-16 w-full bg-purple-200 dark:bg-purple-800" />
          <Skeleton className="h-16 w-full bg-purple-200 dark:bg-purple-800" />
        </CardContent>
      </Card>
    );
  }

  if (activeExtras.length === 0) {
    return (
      <Card className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20 border-purple-300 dark:border-purple-800">
        <CardHeader>
          <CardTitle className="text-xl font-bold text-purple-900 dark:text-purple-100 flex items-center gap-2">
            <Trophy className="h-6 w-6 text-purple-700 dark:text-purple-300" />
            🎯 Objetivos Extra Premium
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-purple-700 dark:text-purple-300 text-center py-6">
            {achievedExtras.length === 0 
              ? "Ainda não há extras definidos pela Direção."
              : "Ainda não atingiste nenhum extra este mês."}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20 border-purple-300 dark:border-purple-800">
      <CardHeader>
        <CardTitle className="text-xl font-bold text-purple-900 dark:text-purple-100 flex items-center gap-2">
          <Trophy className="h-6 w-6 text-purple-700 dark:text-purple-300" />
          🎯 Objetivos Extra Premium
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {activeExtras.map((extra, index) => {
          const achieved = isExtraAchieved(extra.id);
          const achievedData = achievedExtras.find(ae => ae.extra_id === extra.id);
          
          return (
            <motion.div
              key={extra.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`p-4 rounded-lg border-2 ${
                achieved 
                  ? 'bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-500 dark:border-green-700' 
                  : 'bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950/20 dark:to-red-950/20 border-orange-400 dark:border-orange-700 animate-[pulse_3s_cubic-bezier(0.4,0,0.6,1)_infinite]'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {achieved ? (
                      <Check className="h-5 w-5 text-green-600 dark:text-green-400" />
                    ) : (
                      <Lock className="h-5 w-5 text-orange-500 dark:text-orange-400" />
                    )}
                    <h3 className={`text-lg font-bold ${achieved ? 'text-green-700 dark:text-green-400' : 'text-orange-700 dark:text-orange-400'}`}>
                      {extra.nome}
                    </h3>
                  </div>
                  
                  <p className="text-sm text-text-primary mb-2">
                    {extra.descricao || 'Sem descrição'}
                  </p>
                  
                  <div className="flex items-center gap-2 text-xs">
                    <Badge variant={achieved ? "default" : "secondary"} className={achieved ? "bg-green-600" : ""}>
                      {extra.tipo === 'individual' ? '👤 Individual' : 
                       extra.tipo === 'loja' ? '🏪 Loja' : '🌍 Global'}
                    </Badge>
                    <span className="text-text-primary font-semibold">
                      Meta: {extra.metrica} = {extra.valor_objetivo}
                    </span>
                  </div>
                  
                  {achieved && achievedData && (
                    <p className="text-xs text-green-600 dark:text-green-400 mt-2">
                      ✅ Atingido em {new Date(achievedData.data_alcance).toLocaleDateString('pt-PT')} 
                      com valor: {achievedData.valor_alcancado}
                    </p>
                  )}
                  
                  {!achieved && (
                    <p className="text-xs text-orange-700 dark:text-orange-400 mt-2 font-bold">
                      🔥 Desbloqueia este objetivo e aumenta a tua partilha!
                    </p>
                  )}
                </div>
                
                {achieved && (
                  <div className="ml-4 px-3 py-2 rounded-lg font-bold bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-lg">
                    ✅ Atingido
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </CardContent>
    </Card>
  );
}
