import { motion } from "framer-motion";
import { DollarSign, TrendingUp, Sparkles, Star } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ContratoMensal } from "@/hooks/usePuzzleMagicoModule";
import { PartilhaSimulator } from "./PartilhaSimulator";
import { CoinAnimation } from "./CoinAnimation";
import { PremiumExtrasCard } from "./PremiumExtrasCard";
import { ExtrasProgressBar } from "./ExtrasProgressBar";
import { useAuth } from "@/hooks/useAuth";

interface ComissoesTabProps {
  contratosMes: ContratoMensal | undefined;
  mensagemMotivacional: string;
  isKAM: boolean;
}

export function ComissoesTab({
  contratosMes,
  mensagemMotivacional,
  isKAM,
}: ComissoesTabProps) {
  const { profile } = useAuth();
  const isPremiumMember = profile?.clube_premium === true;

  if (!contratosMes) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-text-secondary font-medium">A carregar dados...</p>
      </div>
    );
  }

  const { total_contratos, comissao, clube_premium_liquido } = contratosMes;
  const isPremiumBetter = clube_premium_liquido > comissao;
  const limiarMinimo = isKAM ? 50 : 55;
  const atingiuLimiar = total_contratos >= limiarMinimo;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-6">
        <DollarSign className="h-5 w-5 text-primary" />
        <h2 className="text-2xl font-bold">Comissões do Mês</h2>
      </div>

      {/* Card Principal - Contratos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Contratos do Mês
          </CardTitle>
          <CardDescription>
            Limiar mínimo: {limiarMinimo} contratos
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center">
            <p className="text-6xl font-bold text-primary mb-2">
              {total_contratos}
            </p>
            <p className="text-text-secondary font-medium">contratos registados</p>
          </div>
        </CardContent>
      </Card>

      {/* Grid de Comissões */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Comissão Atual */}
        <Card className={!atingiuLimiar ? "bg-surface-2/50" : ""}>
          <CardHeader>
            <CardTitle className="text-lg">Comissão Atual</CardTitle>
            <CardDescription>
              {atingiuLimiar
                ? "Baseado nos teus contratos"
                : `Atingir ${limiarMinimo} contratos para desbloquear`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-bold">
              {comissao.toFixed(2)}€
            </p>
          </CardContent>
        </Card>

        {/* Clube Premium */}
        <Card
          className="relative overflow-visible shadow-md rounded-xl"
          style={{
            backgroundColor: 'hsl(0, 0%, 98%)'
          }}
        >
          {/* Glow effect for premium when better */}
          {isPremiumBetter && atingiuLimiar && (
            <div className="absolute -inset-0.5 bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 rounded-xl blur opacity-30 animate-pulse" />
          )}
          
          <div className="relative">
            <CardHeader>
              <CardTitle 
                className="text-xl flex items-center gap-2 font-bold"
                style={{ color: 'hsl(51, 100%, 50%)' }}
              >
                <Star className="h-6 w-6" style={{ color: 'hsl(51, 100%, 50%)' }} />
                Clube Premium Exclusivo
              </CardTitle>
              <CardDescription style={{ color: 'hsl(0, 0%, 20%)' }}>
                {!atingiuLimiar 
                  ? `Ainda não atingiste os ${limiarMinimo} contratos para ver o comparativo Premium.`
                  : "Se estivesses no Clube Premium, poderias ganhar até:"
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!atingiuLimiar ? (
                <p 
                  className="text-4xl font-bold text-text-tertiary"
                  style={{ color: 'hsl(0, 0%, 60%)' }}
                >
                  0,00€
                </p>
              ) : (
                <div className="space-y-4">
                  {/* Valor Premium */}
                  <motion.p
                    initial={{ scale: 0.9 }}
                    animate={{ scale: isPremiumBetter ? [1, 1.05, 1] : 1 }}
                    transition={{ duration: 0.5, repeat: isPremiumBetter ? Infinity : 0, repeatDelay: 2 }}
                    className="text-5xl font-bold"
                    style={{ color: 'hsl(51, 100%, 50%)' }}
                  >
                    {clube_premium_liquido.toFixed(2)}€
                  </motion.p>
                  
                  {/* Diferença vs Comissão Atual */}
                  {isPremiumBetter && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-2"
                    >
                      <p 
                        className="text-lg font-semibold flex items-center gap-2"
                        style={{ color: 'hsl(134, 61%, 41%)' }}
                      >
                        <TrendingUp className="h-5 w-5" />
                        +{(clube_premium_liquido - comissao).toFixed(2)}€ a mais que a comissão atual
                      </p>
                      
                      {/* Coin animation */}
                      <div className="relative h-20">
                        <CoinAnimation 
                          amount={clube_premium_liquido - comissao}
                          show={isPremiumBetter}
                        />
                      </div>
                    </motion.div>
                  )}
                  
                  {/* Mensagem Motivacional */}
                  <div 
                    className="mt-4 p-4 rounded-lg"
                    style={{ backgroundColor: 'hsl(214, 32%, 95%)' }}
                  >
                    <p 
                      className="text-sm leading-relaxed"
                      style={{ color: 'hsl(0, 0%, 20%)' }}
                    >
                      💡 <strong>O Clube Premium é exclusivo e reservado aos melhores.</strong>
                      <br />
                      A Coordenação decide quem merece entrar com base no desempenho e consistência.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </div>
        </Card>
      </div>

      {/* Mensagem Motivacional */}
      {mensagemMotivacional && (
        <Card className="border-primary/50 bg-primary/5 animate-fade-in">
          <CardContent className="pt-6">
            <p className="text-center text-lg font-medium">
              {mensagemMotivacional}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Mensagem quando Premium não é melhor */}
      {!isPremiumBetter && atingiuLimiar && (
        <Card className="border-primary/50 bg-gradient-to-r from-primary/5 to-primary/10 animate-fade-in">
          <CardContent className="pt-6">
            <div className="text-center space-y-2">
              <Sparkles className="h-8 w-8 mx-auto text-primary animate-pulse" />
              <p className="text-lg font-medium">
                ⚡ Estás entre os melhores! O Clube Premium é reservado a quem a Coordenação reconhecer.
              </p>
              <p className="text-sm text-muted-foreground">
                Continua a dar o teu melhor e poderás ser convidado para o clube de elite.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Premium Extras Card */}
      <PremiumExtrasCard isPremiumMember={isPremiumMember} />

      {/* Extras Progress Bar */}
      <ExtrasProgressBar isPremiumMember={isPremiumMember} />

      {/* Simulador de Partilha */}
      <PartilhaSimulator />

      {/* Nota sobre adesão */}
      {atingiuLimiar && (
        <Card className="border-muted">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground text-center">
              <strong>Nota:</strong> O Clube Premium é uma modalidade exclusiva de partilha de resultados.
              O valor apresentado já inclui todos os benefícios aplicáveis.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
