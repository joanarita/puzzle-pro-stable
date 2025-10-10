import { ChangeEvent } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles, TrendingUp, Lock, Crown, Info } from "lucide-react";
import { usePartilhaSimulator } from "@/hooks/usePartilhaSimulator";
import { CoinAnimation } from "./CoinAnimation";
import { ExtrasProgressBar } from "./ExtrasProgressBar";
import { motion, AnimatePresence } from "framer-motion";

export function PartilhaSimulator() {
  const {
    isPremiumMember,
    isLoadingPremium,
    simulatedContracts,
    setSimulatedContracts,
    simulationResult,
    isCalculating,
  } = usePartilhaSimulator();

  if (isLoadingPremium) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-text-secondary font-medium">A carregar...</p>
        </CardContent>
      </Card>
    );
  }

  const handleSliderChange = (values: number[]) => {
    setSimulatedContracts(values[0]);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 0;
    setSimulatedContracts(Math.min(Math.max(value, 0), 200));
  };

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-background to-primary/5">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <CardTitle>Simulador de Partilha</CardTitle>
          {isPremiumMember && (
            <Badge className="bg-gradient-to-r from-yellow-500 to-amber-600 text-white border-none">
              <Crown className="h-3 w-3 mr-1" />
              Premium
            </Badge>
          )}
        </div>
        <CardDescription>
          {isPremiumMember
            ? "Simula o teu potencial de partilha no Clube Premium"
            : "Descobre quanto poderias ganhar no Clube Premium"}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Input Section */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="contratos-slider">
              Número de Contratos: <span className="font-bold text-primary">{simulatedContracts}</span>
            </Label>
            <Slider
              id="contratos-slider"
              min={0}
              max={200}
              step={1}
              value={[simulatedContracts]}
              onValueChange={handleSliderChange}
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contratos-input">Ou insere diretamente:</Label>
            <Input
              id="contratos-input"
              type="number"
              min={0}
              max={200}
              value={simulatedContracts}
              onChange={handleInputChange}
              placeholder="0"
            />
          </div>
        </div>

        {/* Results Section */}
        <AnimatePresence mode="wait">
          {simulatedContracts > 0 && simulationResult && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              {/* Current Commission */}
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground flex items-center gap-1">
                    <TrendingUp className="h-4 w-4" />
                    Comissão Atual
                  </span>
                  <span className="text-2xl font-bold">{simulationResult.comissaoAtual.toFixed(2)}€</span>
                </div>
              </div>

              {/* Premium Comparison */}
              {isPremiumMember ? (
                <div className="space-y-3">
                  {/* Extras Progress Bar */}
                  <ExtrasProgressBar isPremiumMember={isPremiumMember} />

                  {/* Base 25% */}
                  <div className="p-4 rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Crown className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium">Partilha Base</span>
                      </div>
                      <span className="text-2xl font-bold text-primary">
                        {simulationResult.clubePremiumBase.toFixed(2)}€
                      </span>
                    </div>
                  </div>

                  {/* Max 35% */}
                  <div className="relative p-4 rounded-lg bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-950/20 dark:to-amber-950/20 border border-yellow-500/30 overflow-visible">
                    {simulationResult.isPremiumBetter && (
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 rounded-lg blur opacity-30 animate-pulse" />
                    )}
                    
                    <div className="relative">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                          <span className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                            Potencial Máximo
                          </span>
                        </div>
                        <motion.span
                          animate={simulationResult.isPremiumBetter ? { scale: [1, 1.05, 1] } : {}}
                          transition={{ duration: 0.5, repeat: simulationResult.isPremiumBetter ? Infinity : 0, repeatDelay: 2 }}
                          className="text-2xl font-bold text-yellow-600 dark:text-yellow-400"
                        >
                          {simulationResult.clubePremiumMax.toFixed(2)}€
                        </motion.span>
                      </div>

                      {/* Coin Animation */}
                      {simulationResult.isPremiumBetter && (
                        <div className="relative h-20 mt-2">
                          <CoinAnimation
                            amount={simulationResult.diferenca}
                            show={simulationResult.isPremiumBetter}
                          />
                        </div>
                      )}

                      {/* Difference Badge */}
                      {simulationResult.isPremiumBetter && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-3"
                        >
                          <Badge className="bg-gradient-to-r from-yellow-500 to-amber-600 text-white border-none w-full justify-center">
                            +{simulationResult.diferenca.toFixed(2)}€ vs Comissão Atual
                          </Badge>
                        </motion.div>
                      )}
                    </div>
                  </div>

                  {/* Progress Message */}
                  <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <p className="text-sm text-center">
                      <strong className="text-primary">Continua!</strong> Desbloqueia mais extras para maximizar a tua partilha.
                    </p>
                  </div>
                </div>
              ) : (
                // Non-Premium User: Motivational Comparison Only
                <div className="relative p-6 rounded-lg bg-gradient-to-br from-yellow-50/50 to-amber-50/50 dark:from-yellow-950/10 dark:to-amber-950/10 border-2 border-yellow-500/30 overflow-hidden">
                  <div className="absolute top-4 right-4">
                    <Lock className="h-8 w-8 text-yellow-500/30" />
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Crown className="h-5 w-5 text-yellow-600" />
                      <span className="font-bold text-lg">Clube Premium</span>
                      <Badge variant="outline" className="border-yellow-500 text-yellow-600">
                        Exclusivo
                      </Badge>
                    </div>

                    <div className="text-center py-4">
                      <p className="text-sm text-muted-foreground mb-2">
                        Se estivesses no Clube Premium, poderias ganhar até:
                      </p>
                      <motion.p
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ duration: 1, repeat: Infinity, repeatDelay: 3 }}
                        className="text-4xl font-bold text-yellow-600 dark:text-yellow-400"
                      >
                        {simulationResult.clubePremiumMax.toFixed(2)}€
                      </motion.p>
                    </div>

                    {simulationResult.isPremiumBetter && (
                      <Badge className="bg-yellow-500/20 text-yellow-800 dark:text-yellow-200 border-yellow-500/30 w-full justify-center py-2">
                        <TrendingUp className="h-4 w-4 mr-2" />
                        +{simulationResult.diferenca.toFixed(2)}€ a mais que a comissão atual
                      </Badge>
                    )}

                    <div className="p-4 rounded-lg bg-muted/50 border border-muted">
                      <div className="flex items-start gap-2">
                        <Info className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <div className="text-sm space-y-1">
                          <p className="font-medium">O Clube Premium é exclusivo e reservado aos melhores.</p>
                          <p className="text-muted-foreground">
                            A Coordenação decide quem merece entrar com base no desempenho e consistência.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty State */}
        {simulatedContracts === 0 && (
          <div className="text-center py-8 text-text-secondary">
            <Sparkles className="h-12 w-12 mx-auto mb-3 text-text-tertiary" />
            <p>Ajusta o slider para começar a simulação</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
